#!/usr/bin/env python3
"""Unit tests for the VegRate Excel-to-JSON conversion and validation pipeline."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

import openpyxl

sys.path.insert(0, str(Path(__file__).resolve().parent))
import convert_prices  # noqa: E402


def write_test_workbook(
    path: Path,
    headers: list[str],
    rows: list[list[object]],
    sheet_name: str = "Prices",
) -> None:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = sheet_name
    ws.append(headers)
    for row in rows:
        ws.append(row)
    wb.save(path)


BASE_HEADERS = [
    "product_id",
    "product_name",
    "category",
    "price",
    "unit",
    "updated_at",
    "availability",
    "min_price",
    "max_price",
    "notes",
]


class ConvertPricesTests(unittest.TestCase):
    def test_valid_workbook_with_optional_omitted(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            xlsx = tmp_path / "valid.xlsx"
            write_test_workbook(
                xlsx,
                ["product_id", "product_name", "category", "price", "unit", "updated_at", "availability"],
                [
                    ["VR-101", "Tomato", "Daily Vegetables", 32.5, "kg", datetime(2026, 12, 9, 6, 0), "available"],
                ],
            )
            payload = convert_prices.load_and_validate(xlsx)
            self.assertEqual(payload["totalProducts"], 1)
            self.assertEqual(payload["availableCount"], 1)
            self.assertEqual(payload["products"][0]["availability"], "Available")
            self.assertNotIn("market", payload["products"][0])
            self.assertIsNone(payload["products"][0]["minPrice"])
            self.assertEqual(payload["products"][0]["updatedAt"], "2026-12-09T06:00:00+05:30")

    def test_rejects_missing_sheet(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            xlsx = Path(tmp) / "wrong_sheet.xlsx"
            write_test_workbook(xlsx, BASE_HEADERS, [], sheet_name="Sheet1")
            with self.assertRaises(convert_prices.ValidationError) as ctx:
                convert_prices.load_and_validate(xlsx)
            self.assertIn("Prices", str(ctx.exception))

    def test_rejects_missing_required_column(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            xlsx = Path(tmp) / "missing_col.xlsx"
            write_test_workbook(
                xlsx,
                ["product_id", "product_name", "category", "unit", "updated_at", "availability"],
                [["VR-1", "Onion", "Daily Vegetables", "kg", "2026-12-09", "Available"]],
            )
            with self.assertRaises(convert_prices.ValidationError) as ctx:
                convert_prices.load_and_validate(xlsx)
            self.assertIn("price", str(ctx.exception))

    def test_rejects_negative_or_zero_price(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            xlsx = Path(tmp) / "neg_price.xlsx"
            write_test_workbook(
                xlsx,
                BASE_HEADERS,
                [
                    ["VR-1", "Onion", "Daily Vegetables", -15, "kg", "2026-12-09", "Available", None, None, None],
                ],
            )
            with self.assertRaises(convert_prices.ValidationError) as ctx:
                convert_prices.load_and_validate(xlsx)
            self.assertIn("greater than 0", str(ctx.exception))

    def test_rejects_duplicate_product_ids(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            xlsx = Path(tmp) / "dup.xlsx"
            write_test_workbook(
                xlsx,
                BASE_HEADERS,
                [
                    ["VR-1", "Onion", "Daily Vegetables", 30, "kg", "2026-12-09", "Available", None, None, None],
                    ["VR-1", "Potato", "Root Vegetables", 28, "kg", "2026-12-09", "Available", None, None, None],
                ],
            )
            with self.assertRaises(convert_prices.ValidationError) as ctx:
                convert_prices.load_and_validate(xlsx)
            self.assertIn("Duplicate product_id", str(ctx.exception))

    def test_rejects_invalid_range_and_availability_and_date(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            xlsx = Path(tmp) / "invalid_row.xlsx"
            write_test_workbook(
                xlsx,
                BASE_HEADERS,
                [
                    ["VR-1", "Onion", "Daily Vegetables", 30, "kg", "not-a-date", "InStock", 40, 20, None],
                ],
            )
            with self.assertRaises(convert_prices.ValidationError) as ctx:
                convert_prices.load_and_validate(xlsx)
            msg = str(ctx.exception)
            self.assertIn("min_price", msg)
            self.assertIn("availability", msg)
            self.assertIn("updated_at", msg)

    def test_failed_conversion_preserves_existing_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            out_json = tmp_path / "generated-prices.json"
            original = {"schemaVersion": 1, "products": [{"id": "KEEP"}]}
            out_json.write_text(json.dumps(original), encoding="utf-8")

            bad_xlsx = tmp_path / "bad.xlsx"
            write_test_workbook(
                bad_xlsx,
                BASE_HEADERS,
                [["VR-1", "Onion", "Daily Vegetables", -5, "kg", "2026-12-09", "Available", None, None, None]],
            )

            argv_backup = sys.argv
            try:
                sys.argv = [
                    "convert_prices.py",
                    "--input",
                    str(bad_xlsx),
                    "--output",
                    str(out_json),
                ]
                exit_code = convert_prices.main()
            finally:
                sys.argv = argv_backup

            self.assertEqual(exit_code, 1)
            self.assertEqual(json.loads(out_json.read_text(encoding="utf-8")), original)


if __name__ == "__main__":
    unittest.main()

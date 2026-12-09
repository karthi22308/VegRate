#!/usr/bin/env python3
"""Validate and convert the VegRate Excel workbook into clean JSON for Next.js.

Reads `data/prices.xlsx` (worksheet "Prices"), validates all required columns,
data types, price ranges, uniqueness, and timestamps, and atomically writes
`src/data/generated-prices.json` only when all checks pass.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
import tempfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import openpyxl
import pandas as pd

IST = timezone(timedelta(hours=5, minutes=30))

REQUIRED_COLUMNS = (
    "product_id",
    "product_name",
    "category",
    "price",
    "unit",
    "updated_at",
    "availability",
)

OPTIONAL_COLUMNS = (
    "min_price",
    "max_price",
    "notes",
)

ALLOWED_AVAILABILITY = {
    "available": "Available",
    "unavailable": "Unavailable",
}


class ValidationError(Exception):
    """Raised when the Excel workbook fails schema or data validation."""


def is_blank(value: Any) -> bool:
    """Return True if an Excel cell value is effectively empty or NaN."""
    if value is None:
        return True
    if isinstance(value, float) and math.isnan(value):
        return True
    if pd.isna(value):
        return True
    if isinstance(value, str) and value.strip() == "":
        return True
    return False


def clean_string(value: Any) -> str | None:
    """Normalize a cell value to a trimmed string or None when blank."""
    if is_blank(value):
        return None
    text = str(value).strip()
    return text if text else None


def parse_positive_number(
    value: Any,
    field_name: str,
    excel_row: int,
    required: bool = True,
) -> float | None:
    """Parse a finite positive numeric price value from an Excel cell."""
    if is_blank(value):
        if required:
            raise ValidationError(
                f"Row {excel_row}: '{field_name}' is required and cannot be empty."
            )
        return None

    if isinstance(value, bool):
        raise ValidationError(
            f"Row {excel_row}: '{field_name}' must be a valid number, got boolean."
        )

    if isinstance(value, str):
        cleaned = value.strip().replace(",", "").lstrip("₹").strip()
        try:
            num = float(cleaned)
        except ValueError as exc:
            raise ValidationError(
                f"Row {excel_row}: '{field_name}' value '{value}' is not a valid number."
            ) from exc
    else:
        try:
            num = float(value)
        except (TypeError, ValueError) as exc:
            raise ValidationError(
                f"Row {excel_row}: '{field_name}' value '{value}' is not a valid number."
            ) from exc

    if not math.isfinite(num):
        raise ValidationError(
            f"Row {excel_row}: '{field_name}' must be a finite number."
        )

    if num <= 0:
        raise ValidationError(
            f"Row {excel_row}: '{field_name}' must be greater than 0 (got {num})."
        )

    rounded = round(num, 2)
    return int(rounded) if rounded.is_integer() else rounded


def parse_iso_datetime(value: Any, excel_row: int) -> str:
    """Convert an Excel date/datetime/string cell into an ISO 8601 string in IST."""
    if is_blank(value):
        raise ValidationError(
            f"Row {excel_row}: 'updated_at' is required and cannot be empty."
        )

    dt: datetime | None = None

    if isinstance(value, pd.Timestamp):
        dt = value.to_pydatetime()
    elif isinstance(value, datetime):
        dt = value
    elif isinstance(value, date):
        dt = datetime(value.year, value.month, value.day, 0, 0, 0)
    elif isinstance(value, str):
        raw = value.strip()
        try:
            parsed = pd.to_datetime(raw, format="ISO8601", errors="raise")
            dt = parsed.to_pydatetime()
        except Exception:
            try:
                parsed = pd.to_datetime(raw, dayfirst=True, errors="raise")
                dt = parsed.to_pydatetime()
            except Exception as exc:
                raise ValidationError(
                    f"Row {excel_row}: 'updated_at' value '{raw}' is not a valid date/time."
                ) from exc
    else:
        raise ValidationError(
            f"Row {excel_row}: 'updated_at' has unsupported type {type(value).__name__}."
        )

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=IST)
    else:
        dt = dt.astimezone(IST)

    return dt.isoformat(timespec="seconds")


def load_and_validate(workbook_path: Path, sheet_name: str = "Prices") -> dict[str, Any]:
    """Read, validate, and transform the Excel workbook into the JSON payload."""
    if not workbook_path.exists():
        raise ValidationError(f"Excel workbook not found at: {workbook_path}")

    if not workbook_path.is_file():
        raise ValidationError(f"Excel path is not a file: {workbook_path}")

    try:
        wb = openpyxl.load_workbook(workbook_path, read_only=True, data_only=True)
    except Exception as exc:
        raise ValidationError(
            f"Failed to open Excel workbook '{workbook_path}': {exc}"
        ) from exc

    try:
        if sheet_name not in wb.sheetnames:
            available = ", ".join(wb.sheetnames) if wb.sheetnames else "(none)"
            raise ValidationError(
                f"Worksheet '{sheet_name}' was not found in '{workbook_path}'. "
                f"Available sheets: {available}"
            )
    finally:
        wb.close()

    try:
        df = pd.read_excel(
            workbook_path,
            sheet_name=sheet_name,
            engine="openpyxl",
            dtype=object,
        )
    except Exception as exc:
        raise ValidationError(
            f"Failed to read worksheet '{sheet_name}' with pandas/openpyxl: {exc}"
        ) from exc

    # Normalize column headers (lowercase, trimmed, spaces -> underscores).
    normalized_columns: dict[str, str] = {}
    for col in df.columns:
        col_str = str(col).strip().lower().replace(" ", "_")
        if col_str in normalized_columns.values():
            raise ValidationError(
                f"Duplicate column header detected after normalization: '{col_str}'."
            )
        normalized_columns[col] = col_str

    df = df.rename(columns=normalized_columns)

    missing_required = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing_required:
        raise ValidationError(
            "Missing required column(s) in 'Prices' worksheet: "
            + ", ".join(missing_required)
        )

    # Drop completely empty rows while preserving original Excel row numbers.
    df = df.dropna(how="all")
    if df.empty:
        raise ValidationError(
            "Worksheet 'Prices' contains no product rows. At least one valid row is required."
        )

    errors: list[str] = []
    seen_ids: dict[str, int] = {}
    products: list[dict[str, Any]] = []
    parsed_timestamps: list[datetime] = []

    for idx, row in df.iterrows():
        excel_row = int(idx) + 2  # Header is row 1, 0-based index -> +2
        row_errors_before = len(errors)

        product_id = clean_string(row.get("product_id"))
        if not product_id:
            errors.append(f"Row {excel_row}: 'product_id' is required.")
        elif product_id in seen_ids:
            errors.append(
                f"Row {excel_row}: Duplicate product_id '{product_id}' "
                f"(first seen on row {seen_ids[product_id]})."
            )
        else:
            seen_ids[product_id] = excel_row

        product_name = clean_string(row.get("product_name"))
        if not product_name:
            errors.append(f"Row {excel_row}: 'product_name' is required.")

        category = clean_string(row.get("category"))
        if not category:
            errors.append(f"Row {excel_row}: 'category' is required.")

        unit = clean_string(row.get("unit"))
        if not unit:
            errors.append(f"Row {excel_row}: 'unit' is required.")

        price: float | None = None
        try:
            price = parse_positive_number(row.get("price"), "price", excel_row, required=True)
        except ValidationError as exc:
            errors.append(str(exc))

        min_price: float | None = None
        if "min_price" in df.columns:
            try:
                min_price = parse_positive_number(
                    row.get("min_price"), "min_price", excel_row, required=False
                )
            except ValidationError as exc:
                errors.append(str(exc))

        max_price: float | None = None
        if "max_price" in df.columns:
            try:
                max_price = parse_positive_number(
                    row.get("max_price"), "max_price", excel_row, required=False
                )
            except ValidationError as exc:
                errors.append(str(exc))

        if min_price is not None and max_price is not None and min_price > max_price:
            errors.append(
                f"Row {excel_row}: 'min_price' ({min_price}) cannot exceed 'max_price' ({max_price})."
            )
        if price is not None and min_price is not None and min_price > price:
            errors.append(
                f"Row {excel_row}: 'min_price' ({min_price}) cannot exceed 'price' ({price})."
            )
        if price is not None and max_price is not None and max_price < price:
            errors.append(
                f"Row {excel_row}: 'max_price' ({max_price}) cannot be less than 'price' ({price})."
            )

        raw_availability = clean_string(row.get("availability"))
        availability: str | None = None
        if not raw_availability:
            errors.append(
                f"Row {excel_row}: 'availability' is required (Available or Unavailable)."
            )
        else:
            normalized_avail = ALLOWED_AVAILABILITY.get(raw_availability.lower())
            if not normalized_avail:
                errors.append(
                    f"Row {excel_row}: 'availability' must be 'Available' or 'Unavailable' "
                    f"(got '{raw_availability}')."
                )
            else:
                availability = normalized_avail

        updated_at: str | None = None
        try:
            updated_at = parse_iso_datetime(row.get("updated_at"), excel_row)
            parsed_timestamps.append(datetime.fromisoformat(updated_at))
        except ValidationError as exc:
            errors.append(str(exc))

        notes = clean_string(row.get("notes")) if "notes" in df.columns else None

        if len(errors) == row_errors_before:
            products.append(
                {
                    "id": product_id,
                    "name": product_name,
                    "category": category,
                    "price": price,
                    "unit": unit,
                    "updatedAt": updated_at,
                    "availability": availability,
                    "minPrice": min_price,
                    "maxPrice": max_price,
                    "notes": notes,
                }
            )

    if errors:
        formatted = "\n  - ".join(errors)
        raise ValidationError(
            f"Validation failed with {len(errors)} error(s):\n  - {formatted}"
        )

    last_updated = max(parsed_timestamps).isoformat(timespec="seconds")
    categories = list(dict.fromkeys(p["category"] for p in products))
    available_count = sum(1 for p in products if p["availability"] == "Available")

    demo_markers = ("demo", "sample", "demonstration")
    sample_notes_count = sum(
        1
        for p in products
        if p["notes"] and any(marker in p["notes"].lower() for marker in demo_markers)
    )
    is_sample_data = sample_notes_count > 0 and sample_notes_count >= len(products) / 2

    return {
        "schemaVersion": 1,
        "source": "excel-workbook",
        "lastUpdated": last_updated,
        "totalProducts": len(products),
        "availableCount": available_count,
        "categories": categories,
        "isSampleData": is_sample_data,
        "products": products,
    }


def write_json_atomic(payload: dict[str, Any], output_path: Path) -> None:
    """Atomically write formatted JSON so invalid runs never corrupt existing data."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        prefix=".generated-prices-",
        suffix=".tmp",
        dir=str(output_path.parent),
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(payload, handle, indent=2, ensure_ascii=False)
            handle.write("\n")
        os.replace(tmp_name, output_path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def build_arg_parser() -> argparse.ArgumentParser:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Validate VegRate Excel price sheet and generate JSON for Next.js."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=repo_root / "data" / "prices.xlsx",
        help="Path to the source Excel workbook (default: data/prices.xlsx).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=repo_root / "src" / "data" / "generated-prices.json",
        help="Path to write the generated JSON (default: src/data/generated-prices.json).",
    )
    parser.add_argument(
        "--sheet",
        default="Prices",
        help="Worksheet name inside the Excel workbook (default: Prices).",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate the Excel workbook without writing the JSON file.",
    )
    return parser


def main() -> int:
    parser = build_arg_parser()
    args = parser.parse_args()

    try:
        payload = load_and_validate(args.input, sheet_name=args.sheet)
    except ValidationError as exc:
        print(f"[VegRate ERROR] {exc}", file=sys.stderr)
        return 1
    except Exception as exc:
        print(f"[VegRate UNEXPECTED ERROR] {exc}", file=sys.stderr)
        return 1

    if args.check:
        print(
            f"[VegRate OK] Validated {payload['totalProducts']} products "
            f"across {len(payload['categories'])} categories "
            f"(lastUpdated: {payload['lastUpdated']})."
        )
        return 0

    write_json_atomic(payload, args.output)
    repo_root = Path(__file__).resolve().parent.parent
    default_output = (repo_root / "src" / "data" / "generated-prices.json").resolve()
    if args.output.resolve() == default_output:
        api_data_output = repo_root / "api" / "data" / "generated-prices.json"
        write_json_atomic(payload, api_data_output)

    print(
        f"[VegRate OK] Converted {payload['totalProducts']} products "
        f"({payload['availableCount']} available) -> {args.output}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

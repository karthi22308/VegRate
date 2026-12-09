#!/usr/bin/env python3
"""Unit tests for the VegRate Python order export, verification, and safe archival."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import openpyxl

sys.path.insert(0, str(Path(__file__).resolve().parent))
import export_orders  # noqa: E402


def sample_orders_doc() -> dict:
    return {
        "schemaVersion": 1,
        "updated_at": "2026-12-09T10:30:00+05:30",
        "orders": [
            {
                "order_id": "VR-20261209-0001-1030AA11",
                "idempotency_key": "key-1",
                "created_at": "2026-12-09T10:30:00+05:30",
                "status": "Pending Confirmation",
                "customer": {
                    "name": "Ramesh Kumar",
                    "business_name": "Hotel Saravana",
                    "phone": "9876543210",
                    "email": "ramesh@saravana.in",
                    "address": "15 Gandhi Road",
                    "city": "Coimbatore",
                    "district": "Coimbatore",
                    "pincode": "641001",
                    "gst_number": None,
                    "preferred_delivery_date": "2026-12-10",
                    "additional_instructions": "Deliver by 6 AM",
                },
                "items": [
                    {
                        "product_id": "VR-001",
                        "product_name": "Country Tomato (Nattu Thakkali)",
                        "category": "Daily Vegetables",
                        "quantity": 60,
                        "unit": "kg",
                        "unit_price": 26,
                        "line_total": 1560,
                    },
                    {
                        "product_id": "VR-002",
                        "product_name": "Bellary Onion",
                        "category": "Daily Vegetables",
                        "quantity": 40,
                        "unit": "kg",
                        "unit_price": 38,
                        "line_total": 1520,
                    },
                ],
                "total_quantity_kg": 100,
                "total_other_units": 0,
                "estimated_total": 3080,
                "currency": "INR",
                "minimum_order_kg": 100,
            },
            {
                "order_id": "VR-20261209-0002-1100BB22",
                "idempotency_key": "key-2",
                "created_at": "2026-12-09T11:00:00+05:30",
                "status": "Pending Confirmation",
                "customer": {
                    "name": "Meenakshi Sundaram",
                    "business_name": "Madurai Caterers",
                    "phone": "9842211223",
                    "email": "orders@maduraicaterers.in",
                    "address": "42 Anna Nagar",
                    "city": "Madurai",
                    "district": "Madurai",
                    "pincode": "625020",
                    "gst_number": "33AABCU9603R1ZM",
                    "preferred_delivery_date": None,
                    "additional_instructions": None,
                },
                "items": [
                    {
                        "product_id": "VR-001",
                        "product_name": "Country Tomato (Nattu Thakkali)",
                        "category": "Daily Vegetables",
                        "quantity": 100,
                        "unit": "kg",
                        "unit_price": 26,
                        "line_total": 2600,
                    }
                ],
                "total_quantity_kg": 100,
                "total_other_units": 0,
                "estimated_total": 2600,
                "currency": "INR",
                "minimum_order_kg": 100,
            },
        ],
    }


class ExportOrdersTests(unittest.TestCase):
    def test_export_generates_excel_archives_and_clears_active_orders(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            local_store = tmp_path / "store"
            exports_dir = tmp_path / "exports"
            active_file = local_store / "orders" / "active-orders.json"
            active_file.parent.mkdir(parents=True, exist_ok=True)
            active_file.write_text(json.dumps(sample_orders_doc()), encoding="utf-8")

            backend = export_orders.LocalDirectoryOrderBackend(local_store)
            result = export_orders.run_export(backend, exports_dir)

            self.assertTrue(result["exported"])
            self.assertEqual(result["order_count"], 2)
            self.assertEqual(result["unique_customers"], 2)
            self.assertEqual(result["total_quantity_kg"], 200)
            self.assertEqual(result["estimated_total"], 5680)

            excel_path = Path(result["output_path"])
            self.assertTrue(excel_path.exists())
            self.assertTrue(excel_path.name.startswith("VegRate_Orders_"))

            wb = openpyxl.load_workbook(excel_path, data_only=True)
            self.assertEqual(wb.sheetnames, ["Order Summary", "Order Items", "Daily Summary"])
            self.assertEqual(wb["Order Summary"].max_row, 3)  # header + 2 orders
            self.assertEqual(wb["Order Items"].max_row, 4)  # header + 3 items
            wb.close()

            archive_path = local_store / result["archive_blob_name"]
            self.assertTrue(archive_path.exists())
            archived = json.loads(archive_path.read_text(encoding="utf-8"))
            self.assertEqual(len(archived["orders"]), 2)

            cleared = json.loads(active_file.read_text(encoding="utf-8"))
            self.assertEqual(cleared["orders"], [])

    def test_failed_excel_verification_does_not_clear_active_orders(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            local_store = tmp_path / "store"
            exports_dir = tmp_path / "exports"
            active_file = local_store / "orders" / "active-orders.json"
            active_file.parent.mkdir(parents=True, exist_ok=True)
            active_file.write_text(json.dumps(sample_orders_doc()), encoding="utf-8")

            backend = export_orders.LocalDirectoryOrderBackend(local_store)
            with mock.patch.object(
                export_orders,
                "verify_excel_workbook",
                side_effect=export_orders.ExportError("Simulated verification failure"),
            ):
                with self.assertRaises(export_orders.ExportError):
                    export_orders.run_export(backend, exports_dir)

            still_active = json.loads(active_file.read_text(encoding="utf-8"))
            self.assertEqual(len(still_active["orders"]), 2)
            archive_dir = local_store / "orders" / "archive"
            self.assertFalse(archive_dir.exists())

    def test_concurrent_order_submitted_during_export_remains_active(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            local_store = tmp_path / "store"
            exports_dir = tmp_path / "exports"
            active_file = local_store / "orders" / "active-orders.json"
            active_file.parent.mkdir(parents=True, exist_ok=True)
            doc = sample_orders_doc()
            active_file.write_text(json.dumps(doc), encoding="utf-8")

            backend = export_orders.LocalDirectoryOrderBackend(local_store)
            original_write_archive = backend.write_archive_batch

            def simulate_concurrent_order(archive_blob_name: str, payload: dict) -> None:
                original_write_archive(archive_blob_name, payload)
                # Simulate Order #3 arriving while export is running before clear!
                live = json.loads(active_file.read_text(encoding="utf-8"))
                order3 = dict(doc["orders"][0])
                order3["order_id"] = "VR-20261209-0003-NEW999"
                live["orders"].append(order3)
                active_file.write_text(json.dumps(live), encoding="utf-8")

            with mock.patch.object(backend, "write_archive_batch", side_effect=simulate_concurrent_order):
                result = export_orders.run_export(backend, exports_dir)

            self.assertEqual(result["remaining_active_orders"], 1)
            remaining_doc = json.loads(active_file.read_text(encoding="utf-8"))
            self.assertEqual(len(remaining_doc["orders"]), 1)
            self.assertEqual(remaining_doc["orders"][0]["order_id"], "VR-20261209-0003-NEW999")


if __name__ == "__main__":
    unittest.main()

#!/usr/bin/env python3
"""Export pending VegRate wholesale orders to Excel, archive, and clear active store.

Connects to private Azure Blob Storage (or a local directory for offline testing),
validates `orders/active-orders.json`, generates a formatted multi-sheet Excel
workbook (`VegRate_Orders_YYYY-MM-DD.xlsx`), verifies the generated workbook on
disk, archives the exported batch, and concurrency-safely clears ONLY the
exported orders from the active store so orders arriving mid-export are preserved.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Protocol

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
import pandas as pd

IST = timezone(timedelta(hours=5, minutes=30))

REQUIRED_ORDER_FIELDS = (
    "order_id",
    "created_at",
    "status",
    "customer",
    "items",
    "total_quantity_kg",
    "estimated_total",
)

REQUIRED_CUSTOMER_FIELDS = (
    "name",
    "business_name",
    "phone",
    "email",
    "address",
    "city",
    "district",
    "pincode",
)


class ExportError(Exception):
    """Raised when order download, validation, Excel generation, or archival fails."""


@dataclass
class ActiveOrdersSnapshot:
    document: dict[str, Any]
    etag: str | None


class OrderStorageBackend(Protocol):
    def read_active_orders(self) -> ActiveOrdersSnapshot: ...

    def write_archive_batch(self, archive_blob_name: str, payload: dict[str, Any]) -> None: ...

    def clear_exported_orders(
        self,
        exported_order_ids: set[str],
        initial_etag: str | None,
    ) -> int: ...


class AzureBlobOrderBackend:
    """Private Azure Blob Storage backend with ETag optimistic concurrency."""

    def __init__(
        self,
        connection_string: str,
        container_name: str = "vegrate-orders",
        active_blob_name: str = "orders/active-orders.json",
    ) -> None:
        try:
            from azure.core.exceptions import ResourceExistsError, ResourceModifiedError, ResourceNotFoundError
            from azure.storage.blob import BlobServiceClient, ContentSettings
        except ImportError as exc:
            raise ExportError(
                "Missing dependency 'azure-storage-blob'. Install it with: "
                "pip install -r scripts/requirements.txt"
            ) from exc

        self._ResourceExistsError = ResourceExistsError
        self._ResourceModifiedError = ResourceModifiedError
        self._ResourceNotFoundError = ResourceNotFoundError
        self._ContentSettings = ContentSettings

        self.service_client = BlobServiceClient.from_connection_string(connection_string)
        self.container_name = container_name
        self.active_blob_name = active_blob_name
        self.container_client = self.service_client.get_container_client(container_name)

    def read_active_orders(self) -> ActiveOrdersSnapshot:
        blob_client = self.container_client.get_blob_client(self.active_blob_name)
        try:
            downloader = blob_client.download_blob()
            raw_bytes = downloader.readall()
            etag = downloader.properties.etag
        except self._ResourceNotFoundError:
            return ActiveOrdersSnapshot(
                document={"schemaVersion": 1, "updated_at": now_ist_iso(), "orders": []},
                etag=None,
            )
        except Exception as exc:
            raise ExportError(f"Failed to download '{self.active_blob_name}': {exc}") from exc

        try:
            doc = json.loads(raw_bytes.decode("utf-8"))
        except Exception as exc:
            raise ExportError(f"Active orders JSON is malformed: {exc}") from exc

        return ActiveOrdersSnapshot(document=doc, etag=etag)

    def write_archive_batch(self, archive_blob_name: str, payload: dict[str, Any]) -> None:
        blob_client = self.container_client.get_blob_client(archive_blob_name)
        encoded = (json.dumps(payload, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
        try:
            blob_client.upload_blob(
                encoded,
                overwrite=False,
                content_settings=self._ContentSettings(
                    content_type="application/json; charset=utf-8"
                ),
            )
        except self._ResourceExistsError as exc:
            raise ExportError(
                f"Archive blob '{archive_blob_name}' already exists; aborting without clearing active orders."
            ) from exc
        except Exception as exc:
            raise ExportError(
                f"Failed to upload archive batch '{archive_blob_name}': {exc}"
            ) from exc

    def clear_exported_orders(
        self,
        exported_order_ids: set[str],
        initial_etag: str | None,
    ) -> int:
        blob_client = self.container_client.get_blob_client(self.active_blob_name)
        current_etag = initial_etag

        for attempt in range(8):
            snapshot = self.read_active_orders()
            current_etag = snapshot.etag
            doc = validate_orders_document(snapshot.document)
            remaining = [
                order for order in doc["orders"] if order["order_id"] not in exported_order_ids
            ]

            updated_doc = {
                "schemaVersion": doc.get("schemaVersion", 1),
                "updated_at": now_ist_iso(),
                "orders": remaining,
            }
            encoded = (json.dumps(updated_doc, indent=2, ensure_ascii=False) + "\n").encode(
                "utf-8"
            )

            try:
                if current_etag:
                    blob_client.upload_blob(
                        encoded,
                        overwrite=True,
                        etag=current_etag,
                        match_condition=self._get_if_match_condition(),
                        content_settings=self._ContentSettings(
                            content_type="application/json; charset=utf-8"
                        ),
                    )
                else:
                    blob_client.upload_blob(
                        encoded,
                        overwrite=False,
                        content_settings=self._ContentSettings(
                            content_type="application/json; charset=utf-8"
                        ),
                    )
                return len(remaining)
            except self._ResourceModifiedError:
                time.sleep(0.05 * (2**attempt))
                continue
            except Exception as exc:
                raise ExportError(f"Failed to update active orders blob: {exc}") from exc

        raise ExportError(
            "Exceeded retries while safely updating active-orders.json due to concurrent writes."
        )

    @staticmethod
    def _get_if_match_condition() -> Any:
        from azure.core import MatchConditions

        return MatchConditions.IfNotModified


class LocalDirectoryOrderBackend:
    """Local filesystem backend for testing without an Azure Storage account."""

    def __init__(self, base_dir: Path) -> None:
        self.base_dir = base_dir
        self.active_path = base_dir / "orders" / "active-orders.json"

    def read_active_orders(self) -> ActiveOrdersSnapshot:
        if not self.active_path.exists():
            return ActiveOrdersSnapshot(
                document={"schemaVersion": 1, "updated_at": now_ist_iso(), "orders": []},
                etag="missing",
            )
        raw = self.active_path.read_text(encoding="utf-8")
        stat = self.active_path.stat()
        try:
            doc = json.loads(raw)
        except Exception as exc:
            raise ExportError(f"Local active orders JSON is malformed: {exc}") from exc
        return ActiveOrdersSnapshot(document=doc, etag=f"{stat.st_mtime_ns}:{stat.st_size}")

    def write_archive_batch(self, archive_blob_name: str, payload: dict[str, Any]) -> None:
        target = self.base_dir / archive_blob_name
        if target.exists():
            raise ExportError(f"Archive file '{target}' already exists.")
        target.parent.mkdir(parents=True, exist_ok=True)
        write_json_atomic(payload, target)

    def clear_exported_orders(
        self,
        exported_order_ids: set[str],
        initial_etag: str | None,
    ) -> int:
        snapshot = self.read_active_orders()
        doc = validate_orders_document(snapshot.document)
        remaining = [
            order for order in doc["orders"] if order["order_id"] not in exported_order_ids
        ]
        updated_doc = {
            "schemaVersion": doc.get("schemaVersion", 1),
            "updated_at": now_ist_iso(),
            "orders": remaining,
        }
        self.active_path.parent.mkdir(parents=True, exist_ok=True)
        write_json_atomic(updated_doc, self.active_path)
        return len(remaining)


def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_iso() -> str:
    return now_ist().isoformat(timespec="seconds")


def write_json_atomic(payload: dict[str, Any], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        prefix=".vegrate-orders-", suffix=".tmp", dir=str(output_path.parent)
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


def validate_orders_document(doc: Any) -> dict[str, Any]:
    if not isinstance(doc, dict):
        raise ExportError("Active orders JSON root must be a JSON object.")

    orders = doc.get("orders")
    if not isinstance(orders, list):
        raise ExportError("Active orders JSON must contain an 'orders' array.")

    seen_ids: set[str] = set()
    for idx, order in enumerate(orders):
        if not isinstance(order, dict):
            raise ExportError(f"Order at index {idx} is not an object.")
        for field in REQUIRED_ORDER_FIELDS:
            if field not in order:
                raise ExportError(f"Order at index {idx} is missing required field '{field}'.")
        order_id = str(order["order_id"]).strip()
        if not order_id:
            raise ExportError(f"Order at index {idx} has an empty 'order_id'.")
        if order_id in seen_ids:
            raise ExportError(f"Duplicate order_id '{order_id}' detected in active orders.")
        seen_ids.add(order_id)

        customer = order["customer"]
        if not isinstance(customer, dict):
            raise ExportError(f"Order '{order_id}' has invalid 'customer' object.")
        for cfield in REQUIRED_CUSTOMER_FIELDS:
            if not str(customer.get(cfield, "")).strip():
                raise ExportError(
                    f"Order '{order_id}' is missing required customer field '{cfield}'."
                )

        items = order["items"]
        if not isinstance(items, list) or len(items) == 0:
            raise ExportError(f"Order '{order_id}' must contain at least one item.")
        for item_idx, item in enumerate(items):
            if not isinstance(item, dict):
                raise ExportError(f"Order '{order_id}' item {item_idx} is invalid.")
            for ifield in ("product_name", "category", "quantity", "unit", "unit_price", "line_total"):
                if ifield not in item:
                    raise ExportError(
                        f"Order '{order_id}' item {item_idx} is missing '{ifield}'."
                    )

    return doc


def format_inr_ascii(amount: float) -> str:
    rounded = round(float(amount), 2)
    if rounded.is_integer():
        return f"₹{int(rounded):,}"
    return f"₹{rounded:,.2f}"


def resolve_excel_output_path(output_dir: Path, today_str: str, batch_id: str) -> Path:
    output_dir.mkdir(parents=True, exist_ok=True)
    primary = output_dir / f"VegRate_Orders_{today_str}.xlsx"
    if not primary.exists():
        return primary
    # Never silently overwrite an earlier export from the same date.
    return output_dir / f"VegRate_Orders_{today_str}_{batch_id}.xlsx"


def generate_excel_workbook(orders: list[dict[str, Any]], output_path: Path) -> dict[str, Any]:
    """Generate and style the multi-sheet Excel workbook from validated orders."""
    summary_rows: list[dict[str, Any]] = []
    item_rows: list[dict[str, Any]] = []
    customer_keys: set[str] = set()
    product_agg: dict[tuple[str, str, str], dict[str, Any]] = {}

    total_kg_sum = 0.0
    total_value_sum = 0.0

    for order in orders:
        customer = order["customer"]
        created_dt = datetime.fromisoformat(order["created_at"]).astimezone(IST).replace(tzinfo=None)
        order_kg = float(order["total_quantity_kg"])
        order_value = float(order["estimated_total"])

        total_kg_sum += order_kg
        total_value_sum += order_value
        customer_keys.add(f"{str(customer['business_name']).strip().lower()}|{str(customer['phone']).strip()}")

        summary_rows.append(
            {
                "Order ID": order["order_id"],
                "Order Date": created_dt,
                "Customer Name": customer["name"],
                "Business Name": customer["business_name"],
                "Phone Number": customer["phone"],
                "Email Address": customer["email"],
                "City": customer["city"],
                "District": customer["district"],
                "Total Quantity KG": order_kg,
                "Estimated Order Value": order_value,
                "Order Status": order["status"],
                "PIN Code": customer.get("pincode", ""),
                "Delivery Address": customer.get("address", ""),
                "GST Number": customer.get("gst_number") or "",
                "Preferred Delivery Date": customer.get("preferred_delivery_date") or "",
                "Additional Instructions": customer.get("additional_instructions") or "",
            }
        )

        for item in order["items"]:
            qty = float(item["quantity"])
            unit_price = float(item["unit_price"])
            line_total = float(item["line_total"])
            pname = str(item["product_name"])
            cat = str(item["category"])
            unit = str(item["unit"]).upper()

            item_rows.append(
                {
                    "Order ID": order["order_id"],
                    "Product Name": pname,
                    "Category": cat,
                    "Quantity": qty,
                    "Unit": unit,
                    "Unit Price": unit_price,
                    "Line Total": line_total,
                }
            )

            agg_key = (pname, cat, unit)
            if agg_key not in product_agg:
                product_agg[agg_key] = {
                    "Product Name": pname,
                    "Category": cat,
                    "Unit": unit,
                    "Total Quantity Ordered": 0.0,
                    "Total Estimated Value": 0.0,
                }
            product_agg[agg_key]["Total Quantity Ordered"] += qty
            product_agg[agg_key]["Total Estimated Value"] += line_total

    summary_df = pd.DataFrame(summary_rows)
    items_df = pd.DataFrame(item_rows)
    product_summary_df = pd.DataFrame(
        sorted(product_agg.values(), key=lambda r: (-r["Total Estimated Value"], r["Product Name"]))
    )

    tmp_fd, tmp_name = tempfile.mkstemp(
        prefix=".vegrate-export-", suffix=".xlsx", dir=str(output_path.parent)
    )
    os.close(tmp_fd)
    tmp_path = Path(tmp_name)

    try:
        with pd.ExcelWriter(tmp_path, engine="openpyxl") as writer:
            summary_df.to_excel(writer, sheet_name="Order Summary", index=False)
            items_df.to_excel(writer, sheet_name="Order Items", index=False)

            # Build Daily Summary sheet manually with clean KPI block + product breakdown table
            wb = writer.book
            ws_daily = wb.create_sheet("Daily Summary")

            ws_daily["A1"] = "VegRate Daily Wholesale Order Summary"
            ws_daily["A1"].font = Font(bold=True, size=14, color="105C37")

            metrics = [
                ("Generated At (IST)", now_ist().strftime("%Y-%m-%d %H:%M:%S")),
                ("Total Number of Orders", len(orders)),
                ("Number of Unique Customers", len(customer_keys)),
                ("Total Quantity Ordered (KG)", round(total_kg_sum, 2)),
                ("Total Estimated Order Value (INR)", round(total_value_sum, 2)),
            ]

            for idx, (label, val) in enumerate(metrics, start=3):
                ws_daily.cell(row=idx, column=1, value=label).font = Font(bold=True, color="202B24")
                c_val = ws_daily.cell(row=idx, column=2, value=val)
                if "Value" in label:
                    c_val.number_format = '"₹"#,##0.00'
                elif "Quantity" in label:
                    c_val.number_format = '#,##0'

            start_row = 10
            ws_daily.cell(row=start_row - 1, column=1, value="Product-Wise Demand Breakdown").font = Font(
                bold=True, size=12, color="105C37"
            )
            prod_headers = list(product_summary_df.columns)
            for col_idx, h in enumerate(prod_headers, start=1):
                ws_daily.cell(row=start_row, column=col_idx, value=h)
            for row_offset, row_data in enumerate(product_summary_df.itertuples(index=False), start=1):
                for col_idx, val in enumerate(row_data, start=1):
                    ws_daily.cell(row=start_row + row_offset, column=col_idx, value=val)

            style_worksheet(
                wb["Order Summary"],
                header_row=1,
                currency_cols={"Estimated Order Value"},
                date_cols={"Order Date"},
                number_cols={"Total Quantity KG"},
                enable_filter=True,
                freeze_cell="A2",
            )
            style_worksheet(
                wb["Order Items"],
                header_row=1,
                currency_cols={"Unit Price", "Line Total"},
                number_cols={"Quantity"},
                enable_filter=True,
                freeze_cell="A2",
            )
            style_worksheet(
                ws_daily,
                header_row=start_row,
                currency_cols={"Total Estimated Value"},
                number_cols={"Total Quantity Ordered"},
                enable_filter=False,
                freeze_cell=None,
            )

        os.replace(tmp_path, output_path)
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink()
        raise

    return {
        "order_count": len(orders),
        "unique_customers": len(customer_keys),
        "total_quantity_kg": round(total_kg_sum, 2),
        "estimated_total": round(total_value_sum, 2),
        "item_row_count": len(item_rows),
    }


def style_worksheet(
    ws: openpyxl.worksheet.worksheet.Worksheet,
    *,
    header_row: int,
    currency_cols: set[str] | None = None,
    date_cols: set[str] | None = None,
    number_cols: set[str] | None = None,
    enable_filter: bool = True,
    freeze_cell: str | None = "A2",
) -> None:
    currency_cols = currency_cols or set()
    date_cols = date_cols or set()
    number_cols = number_cols or set()

    header_fill = PatternFill(start_color="105C37", end_color="105C37", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF", size=11)
    thin_border = Border(
        left=Side(style="thin", color="DDE6DF"),
        right=Side(style="thin", color="DDE6DF"),
        top=Side(style="thin", color="DDE6DF"),
        bottom=Side(style="thin", color="DDE6DF"),
    )

    col_names: dict[int, str] = {}
    for col_idx in range(1, ws.max_column + 1):
        cell = ws.cell(row=header_row, column=col_idx)
        val = str(cell.value or "")
        col_names[col_idx] = val
        if val:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="left", vertical="center")
            cell.border = thin_border

    ws.row_dimensions[header_row].height = 24

    for row_idx in range(header_row + 1, ws.max_row + 1):
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            header_name = col_names.get(col_idx, "")
            cell.border = thin_border
            if header_name in currency_cols:
                cell.number_format = '"₹"#,##0.00'
                cell.alignment = Alignment(horizontal="right", vertical="center")
            elif header_name in date_cols:
                cell.number_format = "yyyy-mm-dd hh:mm"
                cell.alignment = Alignment(horizontal="left", vertical="center")
            elif header_name in number_cols:
                cell.number_format = "#,##0.##"
                cell.alignment = Alignment(horizontal="right", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center")

    if enable_filter and ws.max_row >= header_row and ws.max_column >= 1:
        end_col = get_column_letter(ws.max_column)
        ws.auto_filter.ref = f"A{header_row}:{end_col}{ws.max_row}"

    if freeze_cell:
        ws.freeze_panes = freeze_cell

    for col_idx in range(1, ws.max_column + 1):
        max_len = 0
        for row_idx in range(1, ws.max_row + 1):
            val = ws.cell(row=row_idx, column=col_idx).value
            if val is not None:
                max_len = max(max_len, len(str(val)))
        col_letter = get_column_letter(col_idx)
        ws.column_dimensions[col_letter].width = min(max(max_len + 4, 14), 48)


def verify_excel_workbook(output_path: Path, expected_stats: dict[str, Any]) -> None:
    if not output_path.exists() or output_path.stat().st_size == 0:
        raise ExportError(f"Generated Excel workbook missing or empty: {output_path}")

    wb = openpyxl.load_workbook(output_path, read_only=True, data_only=True)
    try:
        required_sheets = ("Order Summary", "Order Items", "Daily Summary")
        for sheet in required_sheets:
            if sheet not in wb.sheetnames:
                raise ExportError(f"Verification failed: missing worksheet '{sheet}'.")

        ws_summary = wb["Order Summary"]
        summary_data_rows = sum(1 for _ in ws_summary.iter_rows(min_row=2, values_only=True))
        if summary_data_rows != expected_stats["order_count"]:
            raise ExportError(
                f"Verification failed: expected {expected_stats['order_count']} rows in "
                f"'Order Summary', found {summary_data_rows}."
            )

        ws_items = wb["Order Items"]
        item_data_rows = sum(1 for _ in ws_items.iter_rows(min_row=2, values_only=True))
        if item_data_rows != expected_stats["item_row_count"]:
            raise ExportError(
                f"Verification failed: expected {expected_stats['item_row_count']} rows in "
                f"'Order Items', found {item_data_rows}."
            )
    finally:
        wb.close()


def run_export(
    backend: OrderStorageBackend,
    output_dir: Path,
) -> dict[str, Any]:
    snapshot = backend.read_active_orders()
    doc = validate_orders_document(snapshot.document)
    orders: list[dict[str, Any]] = doc["orders"]

    if not orders:
        return {"exported": False, "reason": "no_orders"}

    today_str = now_ist().strftime("%Y-%m-%d")
    batch_id = f"BATCH-{now_ist().strftime('%Y%m%d-%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"
    output_path = resolve_excel_output_path(output_dir, today_str, batch_id)

    stats = generate_excel_workbook(orders, output_path)
    verify_excel_workbook(output_path, stats)

    archive_blob_name = f"orders/archive/orders-{today_str}-{batch_id}.json"
    archive_payload = {
        "schemaVersion": 1,
        "batch_id": batch_id,
        "archived_at": now_ist_iso(),
        "excel_file": output_path.name,
        "order_count": stats["order_count"],
        "unique_customers": stats["unique_customers"],
        "total_quantity_kg": stats["total_quantity_kg"],
        "estimated_total": stats["estimated_total"],
        "orders": orders,
    }
    backend.write_archive_batch(archive_blob_name, archive_payload)

    exported_ids = {str(o["order_id"]) for o in orders}
    remaining_count = backend.clear_exported_orders(exported_ids, snapshot.etag)

    return {
        "exported": True,
        "batch_id": batch_id,
        "archive_blob_name": archive_blob_name,
        "output_path": output_path,
        "remaining_active_orders": remaining_count,
        **stats,
    }


def build_arg_parser() -> argparse.ArgumentParser:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Export pending VegRate wholesale orders to Excel, archive, and reset active store."
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=repo_root / "exports",
        help="Local directory where VegRate_Orders_YYYY-MM-DD.xlsx will be saved (default: exports/).",
    )
    parser.add_argument(
        "--container",
        default=os.environ.get("VEGRATE_ORDERS_CONTAINER", "vegrate-orders"),
        help="Private Azure Blob container name (default: vegrate-orders).",
    )
    parser.add_argument(
        "--blob",
        default=os.environ.get("VEGRATE_ACTIVE_ORDERS_BLOB", "orders/active-orders.json"),
        help="Active orders blob path (default: orders/active-orders.json).",
    )
    parser.add_argument(
        "--local-dir",
        type=Path,
        default=None,
        help="Optional local order directory (e.g. api/.local-orders) for offline testing instead of Azure Blob Storage.",
    )
    return parser


def main() -> int:
    parser = build_arg_parser()
    args = parser.parse_args()

    try:
        if args.local_dir is not None:
            backend: OrderStorageBackend = LocalDirectoryOrderBackend(args.local_dir)
        else:
            conn_str = os.environ.get("AZURE_STORAGE_CONNECTION_STRING", "").strip()
            if not conn_str:
                raise ExportError(
                    "AZURE_STORAGE_CONNECTION_STRING environment variable is not set. "
                    "Configure it to connect to your private Azure Blob Storage account "
                    "(or pass --local-dir for local dev testing)."
                )
            backend = AzureBlobOrderBackend(
                connection_string=conn_str,
                container_name=args.container,
                active_blob_name=args.blob,
            )

        result = run_export(backend, args.output_dir)
    except ExportError as exc:
        print(f"[VegRate EXPORT ERROR] {exc}", file=sys.stderr)
        print(
            "[VegRate SAFETY] Active order store was NOT cleared. Resolve the error and retry safely.",
            file=sys.stderr,
        )
        return 1
    except Exception as exc:
        print(f"[VegRate UNEXPECTED ERROR] {exc}", file=sys.stderr)
        print(
            "[VegRate SAFETY] Active order store was NOT cleared. Resolve the error and retry safely.",
            file=sys.stderr,
        )
        return 1

    if not result["exported"]:
        print("No pending wholesale orders found in active-orders.json.")
        return 0

    print(f"Orders exported: {result['order_count']}")
    print(f"Total customers: {result['unique_customers']}")
    print(f"Total quantity: {result['total_quantity_kg']:g} KG")
    print(f"Estimated order value: {format_inr_ascii(result['estimated_total'])}")
    print(f"Excel generated: {result['output_path']}")
    print("Active order store cleared successfully.")
    if result["remaining_active_orders"] > 0:
        print(
            f"Note: {result['remaining_active_orders']} new order(s) submitted during export remain active."
        )
    print(f"Archived batch: {result['batch_id']} ({result['archive_blob_name']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())

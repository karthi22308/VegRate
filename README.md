# VegRate – Tamil Nadu B2B Wholesale Vegetable Ordering Platform

VegRate is a commercial B2B wholesale vegetable ordering portal built for hotels, restaurants, caterers, commercial kitchens, and vegetable retailers across Tamil Nadu.

It pairs a fast Next.js static storefront (hosted on Azure Static Web Apps) with a lightweight Azure Functions backend (`api/`) that validates orders against authoritative Excel-seeded prices, enforces the 100 KG minimum order requirement, and stores pending orders in private Azure Blob Storage JSON until exported to Excel.

---

## Architecture Overview

1. **Price Pipeline (`data/prices.xlsx` → JSON):**
   - `data/prices.xlsx` (`Prices` worksheet) remains the single source of truth for wholesale vegetable prices, units, ranges, and availability.
   - `scripts/convert_prices.py` validates the workbook and generates `src/data/generated-prices.json` (for the Next.js frontend) and `api/data/generated-prices.json` (for server-side order price validation).
2. **Wholesale Storefront (`app/`, `src/`):**
   - Next.js 16 App Router static export (`out/`).
   - Product catalogue with search, category filters, price/name sorting, and quantity selectors.
   - Shopping cart persisted in browser `localStorage` with live **100 KG minimum order** tracking (`src/config/order-rules.json`).
   - Checkout form collecting Indian business contact & delivery details and submitting to `/api/orders`.
3. **Serverless Order API (`api/`):**
   - Azure Functions v4 (Node.js + TypeScript) deployed as Managed Functions alongside Azure Static Web Apps (`api_location: "api"`).
   - Independently validates customer details, product IDs, availability, authoritative prices, and the 100 KG minimum total weight.
   - Atomically appends orders to private Azure Blob Storage (`orders/active-orders.json`) using HTTP `ETag` optimistic concurrency (`If-Match`) and idempotency keys.
   - Never exposes customer order data via any public URL.
4. **Python Excel Order Export & Archival (`scripts/export_orders.py`):**
   - Downloads `orders/active-orders.json` from private Azure Blob Storage.
   - Validates JSON structure and generates a formatted multi-sheet workbook (`exports/VegRate_Orders_YYYY-MM-DD.xlsx`) using Pandas and OpenPyXL (`Order Summary`, `Order Items`, `Daily Summary`).
   - Verifies the generated workbook on disk, archives the processed batch to `orders/archive/orders-YYYY-MM-DD-<BATCH-ID>.json`, and concurrency-safely removes ONLY the exported orders from `orders/active-orders.json` (preserving any orders submitted mid-export).

---

## Project Folder Structure

```text
vegrate/
├── .github/workflows/
│   ├── deploy-vegrate.yml                                  # Full CI/CD (Python tests, Excel->JSON, Next.js, API, SWA deploy)
│   └── azure-static-web-apps-purple-grass-03b7f4b10.yml    # Azure SWA workflow (out/ + api/)
├── api/
│   ├── data/                                               # Synced generated-prices.json & order-rules.json
│   ├── src/
│   │   ├── functions/orders.ts                             # POST /api/orders & GET /api/orders/health
│   │   ├── catalog.ts                                      # Authoritative price & rule loader
│   │   ├── rateLimit.ts                                    # Per-IP sliding-window abuse protection
│   │   ├── storage.ts                                      # Azure Blob Storage OCC + local dev store
│   │   ├── types.ts                                        # Server order types
│   │   └── validation.ts                                   # Server input, phone, email, and 100 KG validation
│   ├── test/orders.test.ts                                 # API unit & concurrency tests
│   ├── host.json
│   ├── local.settings.json.example
│   ├── package.json
│   └── tsconfig.json
├── app/
│   ├── cart/page.tsx                                       # Dedicated shopping cart page
│   ├── checkout/page.tsx                                   # Wholesale checkout & order confirmation page
│   ├── privacy-policy/page.tsx
│   ├── terms/page.tsx
│   ├── layout.tsx
│   └── page.tsx
├── data/
│   └── prices.xlsx                                         # Source of truth for vegetable prices
├── exports/                                                # Local Excel order exports (gitignored)
├── public/
│   ├── images/                                             # Hero & produce imagery
│   └── staticwebapp.config.json
├── scripts/
│   ├── convert_prices.py                                   # Excel -> JSON price pipeline
│   ├── export_orders.py                                    # Azure Blob -> Excel export, verify, archive & clear
│   ├── requirements.txt
│   ├── test_convert_prices.py
│   └── test_export_orders.py
└── src/
    ├── components/                                         # Header, HeroSection, ProductCatalogue, CartDrawer, CheckoutForm, etc.
    ├── config/
    │   ├── order-rules.json                                # Central minimum order weight (100 KG) & quantity rules
    │   ├── order.ts
    │   └── site.ts                                         # Configurable contact placeholders
    ├── context/CartContext.tsx
    ├── data/generated-prices.json
    ├── lib/
    └── types/
```

---

## Prerequisites

- **Node.js** 20+ (22 LTS recommended) and **npm**
- **Python** 3.10+ (3.12 recommended) with **pip**
- **Azure Storage Account** (with a private blob container `vegrate-orders`) for live order storage

---

## Local Setup (Windows PowerShell)

1. **Install frontend and API dependencies:**

   ```powershell
   npm ci
   npm --prefix api install
   ```

2. **Install Python dependencies:**

   ```powershell
   pip install -r scripts/requirements.txt
   ```

3. **Generate price JSON from Excel and sync API data:**

   ```powershell
   python scripts/convert_prices.py
   npm run sync:api
   ```

4. **Configure local API settings (never commit `api/local.settings.json`):**

   Copy `api/local.settings.json.example` to `api/local.settings.json`.
   - For Azurite or a real Azure Storage account, set `AZURE_STORAGE_CONNECTION_STRING`.
   - For offline local development without Azurite, set `"ORDER_STORAGE_MODE": "local"` and clear `"AZURE_STORAGE_CONNECTION_STRING"` (orders will be stored privately in `api/.local-orders/orders/active-orders.json`).

5. **Run the frontend (and Azure Functions locally if Azure Functions Core Tools is installed):**

   ```powershell
   npm run dev
   ```

   If running Azure Functions separately on port `7071`, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:7071` in `.env.local` before starting `npm run dev`.

---

## Exporting Orders to Excel (`scripts/export_orders.py`)

### 1. Configure Azure Storage Credentials

In Windows PowerShell, set your private Azure Storage connection string (from **Azure Portal → Storage Account → Security + networking → Access keys**):

```powershell
$env:AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;AccountName=YOUR_ACCOUNT;AccountKey=YOUR_KEY;EndpointSuffix=core.windows.net"
```

Optional overrides:
- `$env:VEGRATE_ORDERS_CONTAINER="vegrate-orders"` (default: `vegrate-orders`)
- `$env:VEGRATE_ACTIVE_ORDERS_BLOB="orders/active-orders.json"` (default: `orders/active-orders.json`)

*(Never commit connection strings or storage keys to GitHub.)*

### 2. Run the Export Command

```powershell
python scripts/export_orders.py
```

For offline local dev testing against `api/.local-orders`:

```powershell
python scripts/export_orders.py --local-dir api/.local-orders
```

### 3. Where Excel Files & Archives Are Saved

- **Local Excel workbook:** `exports/VegRate_Orders_YYYY-MM-DD.xlsx` (or `exports/VegRate_Orders_YYYY-MM-DD_<BATCH-ID>.xlsx` if multiple exports are run on the same day, so previous exports are never overwritten).
  - Contains 3 formatted worksheets: `Order Summary`, `Order Items`, and `Daily Summary`.
- **Private Azure Blob archive:** `orders/archive/orders-YYYY-MM-DD-<BATCH-ID>.json` inside your private `vegrate-orders` container.
- **Active order store reset:** After the workbook is verified on disk and the archive batch is uploaded, `orders/active-orders.json` has only the exported order IDs removed (using ETag optimistic concurrency so any new order arriving during export remains active).

### 4. Recovering From Failed Exports

- If downloading, JSON validation, Excel creation, Excel verification, or archive upload fails, `export_orders.py` exits with a non-zero status and **does not clear `orders/active-orders.json`**.
- Fix the reported error (for example, close an open Excel file, verify `AZURE_STORAGE_CONNECTION_STRING`, or check network connectivity) and re-run `python scripts/export_orders.py`.

---

## Updating Daily Vegetable Prices

1. Edit `data/prices.xlsx` (`Prices` worksheet).
2. Run:
   ```powershell
   python scripts/convert_prices.py
   ```
3. Commit and push `data/prices.xlsx`, `src/data/generated-prices.json`, and `api/data/generated-prices.json`.

---

## Azure Resources & Environment Configuration

### Required Azure Resources

1. **Azure Static Web Apps** (hosts `out/` and managed Azure Functions `api/`).
2. **Azure Storage Account (Standard GPv2)** with a **Private** blob container named `vegrate-orders` (do not enable anonymous/public blob access).

### Azure Static Web Apps Application Settings (Environment Variables)

Configure these in **Azure Portal → Static Web App → Environment variables**:

- `AZURE_STORAGE_CONNECTION_STRING`: Connection string to the private Azure Storage Account.
- `VEGRATE_ORDERS_CONTAINER`: `vegrate-orders`
- `VEGRATE_ACTIVE_ORDERS_BLOB`: `orders/active-orders.json`
- `MIN_ORDER_WEIGHT_KG`: `100` (optional override; defaults to `src/config/order-rules.json`)

### GitHub Repository Secrets & Variables

- **Secrets:**
  - `AZURE_STATIC_WEB_APPS_API_TOKEN` (used by `.github/workflows/deploy-vegrate.yml`)
  - `AZURE_STATIC_WEB_APPS_API_TOKEN_PURPLE_GRASS_03B7F4B10` (used by `.github/workflows/azure-static-web-apps-purple-grass-03b7f4b10.yml`)
- **Variables (optional):**
  - `NEXT_PUBLIC_SITE_URL`
  - `NEXT_PUBLIC_CONTACT_EMAIL`
  - `NEXT_PUBLIC_CONTACT_PHONE`
  - `NEXT_PUBLIC_CONTACT_ADDRESS`
  - `NEXT_PUBLIC_API_BASE_URL` (leave blank when using Azure Static Web Apps managed `api/` on the same domain)

---

## Verification Commands

```powershell
# 1. Python price pipeline & order export tests
python -m unittest scripts/test_convert_prices.py -v
python -m unittest scripts/test_export_orders.py -v

# 2. Convert prices & sync API data
python scripts/convert_prices.py
npm run sync:api

# 3. Azure Functions API build & tests
npm --prefix api test

# 4. Frontend lint, TypeScript check & Next.js static export
npm run lint
npx tsc --noEmit
npm run build
```

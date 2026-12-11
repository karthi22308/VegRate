# VegRate V2 – Tamil Nadu B2B Wholesale Vegetable Ordering & Operations Platform

VegRate is a commercial B2B wholesale vegetable ordering, invoice tracking, and operations platform built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Azure App Service (Node.js 22 LTS), Azure Blob Storage, and Razorpay Checkout.

---

## Architecture Overview

1. **Full-Stack Next.js App Router (`app/`, `src/`):**
   - Server-rendered storefront fetching live product prices, availability, visibility, and store settings from Azure Blob Storage (`catalog/products.json` and `settings/store-settings.json`).
   - Built with `output: "standalone"` for Azure App Service (Linux Node.js 22 LTS) with immediate cache revalidation (`revalidatePath`) after admin updates—no GitHub commits or redeployments needed for price changes.
2. **Azure Blob Storage Persistence (Private Container):**
   - `catalog/products.json` — Live product catalogue, prices, availability, visibility, display order, and image URLs.
   - `settings/store-settings.json` — Central store settings (`minimumOrderQuantityKg`, `currency`, `allowCashOnDelivery`, `allowRazorpay`, `storeOpen`).
   - `orders/YYYY/MM/VR-YYYYMMDD-XXXX.json` — Individual order & invoice records with immutable delivery status history and independent payment details.
   - `payments/payment-events.json` & `payments/_index/` — Idempotent Razorpay payment & webhook reconciliation records.
   - `product-images/` — Admin-uploaded product images served safely through `/api/images/product-images/...`.
   - Uses **Azure Managed Identity** (`DefaultAzureCredential`) via `AZURE_STORAGE_ACCOUNT_NAME` in production, `AZURE_STORAGE_CONNECTION_STRING` for Azurite/local connection-string dev, or `ORDER_STORAGE_MODE=local` for offline local testing.
3. **Admin Portal (`/admin`):**
   - Protected by `scrypt` password hashes, HMAC-SHA256 signed `HttpOnly` session cookies, login rate limiting, and `proxy.ts` + server-side API route guards.
   - Dashboard KPIs, live product & image management, order search/filtering, delivery status progression, and store/payment settings.
4. **Customer Invoice Tracking (`/track-order`) & Payments:**
   - Rate-limited public tracking requiring both invoice number and registered mobile number (no PII exposed).
   - Supports **Cash on Delivery** and **Razorpay Standard Checkout** (server-side total calculation, server-created Razorpay Orders, HMAC signature + server payment capture verification, and webhook reconciliation).

---

## Local Setup (Windows PowerShell)

1. **Install dependencies:**
   ```powershell
   npm ci
   ```
2. **Create `.env.local` from `.env.example`:**
   ```powershell
   Copy-Item .env.example .env.local
   ```
   - Generate an admin password hash and session secret:
     ```powershell
     npm run admin:hash
     ```
   - Copy the generated `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` along with your `ADMIN_EMAIL` into `.env.local`.
   - For offline local development without Azure Storage, set `ORDER_STORAGE_MODE=local` in `.env.local`.
   - For Razorpay Test Mode, set `RAZORPAY_MODE=test`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
3. **Run development server:**
   ```powershell
   npm run dev
   ```

---

## Verification Commands

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

---

## Legacy V1 Pipeline Note

The legacy V1 Excel/Python price-seeding workflow (`data/prices.xlsx`, `scripts/convert_prices.py`, `scripts/export_orders.py`) and Azure Functions backend (`api/`) have been superseded by the live Admin Dashboard and Next.js Route Handlers. Legacy files remain archived in the repository for reference and are not used at runtime or during deployment. 

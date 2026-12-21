# iFresh Architecture Assessment and Migration Plan

## 1. Current architecture

- The frontend is Next.js 16 App Router, React 19, TypeScript and Tailwind CSS.
- The repository contains a Next.js implementation plus a legacy Azure Functions v4 API.
- Live V2 application data is stored in private Azure Blob JSON documents:
  - `catalog/products.json`
  - `settings/store-settings.json`
  - individual order JSON records
  - payment event/index documents
- The V1 Azure Functions API and Excel/Python price pipeline remain as archived code and are not the live V2 implementation.
- The existing storefront reuses React components for catalogue, cart, checkout, tracking, language and dark mode.
- The existing admin portal manages products, orders and settings but authenticates with a standalone environment-backed administrator identity.
- Product images can be uploaded and served through Next.js route handlers.
- Cash on Delivery and Razorpay are implemented in the Next.js server route layer.

## 2. Components to reuse

Reuse the existing iFresh App Router pages and components:

- storefront shell, header, footer and branding;
- catalogue, search, category, sort and product cards;
- cart drawer/context and cart page;
- checkout form and order confirmation;
- customer order tracking;
- admin dashboard, product, order and settings pages;
- Tamil/English context and dark theme;
- existing validation and Razorpay browser Checkout integration.

## 3. Components that require modification

- Replace direct calls to Next.js `/api/*` route handlers with a central FastAPI API client.
- Replace Next.js Blob-backed server stores with FastAPI SQLAlchemy repositories.
- Replace the standalone admin login with `/login`, `/register`, Google OAuth and role-aware routing.
- Move order totals, payment amounts and payment verification to FastAPI.
- Move public tracking verification and rate limiting to FastAPI.
- Move product-image handling behind the backend or retain approved URLs only; the current image blob dependency must not remain a business-data dependency.
- Move server-side settings and authentication outside Next.js.
- Preserve browser cart storage, but make all authoritative prices and totals server-side.

## 4. Blob and legacy integrations to replace

Must not remain live application dependencies:

- `catalog/products.json`
- `settings/store-settings.json`
- `orders/**/*.json`
- `payments/payment-events.json`
- `payments/_index/**`
- Azure Blob order storage
- Excel `data/prices.xlsx`
- `scripts/convert_prices.py`
- `scripts/export_orders.py`
- Azure Functions `api/` runtime

The old files and Blob data should remain untouched until migration verification is complete.

## 5. Business rules to preserve

- Tamil Nadu wholesale business and iFresh branding.
- Minimum 100 KG total order weight by default, configurable by admin.
- Whole-number quantities and a configurable 10,000 maximum per product.
- Only available and visible products can be ordered.
- Backend authoritative product prices; browser prices are not trusted.
- Unique immutable invoice numbers and immutable product snapshots.
- Public tracking requires invoice number plus a registered Indian 10-digit mobile number.
- Delivery status history must be retained independently from payment status.
- Cash on Delivery remains available unless advance payment configuration requires Razorpay.
- Minimum advance percentage and full/outstanding balance behaviour remain server-calculated.
- Razorpay signatures and webhooks must be verified and idempotent.
- No public registration can create an admin or farmer role.

## 6. Target implementation plan

1. Create Azure SQL-compatible schema and Alembic migration.
2. Add a modular FastAPI monolith with SQLAlchemy repositories and Pydantic schemas.
3. Implement secure database-backed sessions, Argon2id passwords, Google account linking and RBAC.
4. Implement catalogue, categories, settings, orders, tracking, payments and Razorpay.
5. Add a central Next.js API client and migrate existing UI calls.
6. Build a separate migration utility for safe, dry-run, rerunnable JSON-to-SQL imports.
7. Validate migrated counts and records before cutover.
8. Remove live Blob and legacy runtime dependencies only after verification.
9. Add tests and Azure App Service/GitHub Actions deployment documentation.

## 7. Proposed database entities

Roles, Users, UserRoles, ExternalLogins, UserSessions, Categories, Products,
ProductPriceHistory, StoreSettings, Orders, OrderItems, OrderStatusHistory,
Payments, PaymentTransactions, PaymentWebhookEvents and AuditLogs.

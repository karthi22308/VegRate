# iFresh Azure Deployment and Cutover

## Run the application locally first

1. Start SQL Server and create the `ifresh_dev` database. Keep the SQL Server
   connection string only in `../vegratebackend/.env`; this file is ignored by Git.
2. From `../vegratebackend`, activate `.venv`, run `alembic upgrade head`, then
   `python -m scripts.seed_sample_catalog`. The seeding script inserts only
   missing products, and refuses to run unless `APP_ENV=development`.
3. If you need the admin portal, run `python -m scripts.create_admin` from
   `../vegratebackend`; it prompts for a unique email and password and stores only a
   password hash in SQL.
4. Start FastAPI from `../vegratebackend` with
   `uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`.
5. Copy the root `.env.example` to `.env.local`. The API variables are set to
   the deployed backend URL for both browser and server-side Next.js requests.
   Keep `ORDER_STORAGE_MODE=local` only for local-only image storage. Do not put
   database credentials in this file.
6. From the repository root run `npm run dev`. Open `http://localhost:3000`,
   then verify the catalogue and store settings are loaded from FastAPI. Use
   `/docs` on port 8000 to inspect the backend API.


Never commit `../vegratebackend/.env` or `.env.local`. The checked-in `.env.example`
files contain placeholder values only. Keep sample prices marked as
demonstration data and replace them with verified live prices before launch.

## One-time Azure resources

Create:

1. Azure SQL logical server and database.
2. A backend FastAPI App Service for Linux.
3. A frontend Next.js App Service for Linux.
4. DNS records for `api.ifresh.food` and `www.ifresh.food`.
5. TLS bindings and a managed certificate for each custom domain.

Keep the frontend and backend as separate App Service applications.
Do not deploy Next.js as a static export.

## Create a new Azure SQL database

1. In Azure Portal, create an **Azure SQL Database** and a new logical SQL
   server. Choose a region near the App Services and a development-appropriate
   compute tier; review the cost estimate before creating it.
2. Select SQL authentication for the initial setup unless Entra authentication
   has already been implemented and tested for this backend. Do not use the
   server administrator account as the application's runtime identity.
3. Configure networking before connecting. Prefer private endpoints and VNet
   integration. For a temporary public endpoint, allow only the migration
   machine's IP and the backend App Service's outbound IPs; never enable a
   broad "allow all Azure services" rule as a substitute for network planning.
4. Create separate least-privilege database identities: a runtime identity
   with the application's required read/write permissions, and a migration
   identity with schema-change permissions for Alembic.
5. Enable backups/retention and auditing appropriate to the environment.

The current backend accepts a SQLAlchemy `DATABASE_URL`; **Managed Identity
authentication is not wired into the application yet**. For the first Azure
deployment, use a dedicated SQL database user and store its URL only in the
backend App Service configuration. Plan a separate code/configuration change
before switching to Managed Identity.

## Apply the schema to the new database

The initial Alembic revisions create the tables, indexes, roles and default
store settings. Run them **once** against the new, empty database using the
migration identity:

```text
cd ../vegratebackend
alembic upgrade head
```

Do not also execute `01_create_schema.sql` through `04_seed_store_settings.sql`
for that same database; Alembic runs those scripts. The optional sample-product
seed is development-only; never load the demonstration prices into production.
The backend repository includes the `database/` directory. The Alembic revisions
read the SQL scripts from that directory.

## Backend App Service

- Create the backend App Service with Python 3.12 or deploy a custom Linux
  container. The runtime must have **Microsoft ODBC Driver 18 for SQL Server**
  installed; `pyodbc` alone does not install that system driver.
- Startup command:

```text
cd ../vegratebackend && gunicorn -w 2 -k uvicorn.workers.UvicornWorker app.main:app --bind 0.0.0.0:8000
```

- Configure all secrets in App Service application settings, not source code.
- Set `APP_ENV=production`, `FRONTEND_URL=https://www.ifresh.food`,
  `API_BASE_URL=https://api.ifresh.food`, `DATABASE_URL`, Google OAuth settings,
  and Razorpay settings.
- `DATABASE_URL` is the production database connection point. A SQL-auth URL
  has this form (URL-encode special characters in the username/password):

```text
mssql+pyodbc://<runtime-user>:<encoded-password>@<server>.database.windows.net:1433/<database>?driver=ODBC+Driver+18+for+SQL+Server&Encrypt=yes&TrustServerCertificate=no
```

- Add `DATABASE_URL` under the backend App Service's **Environment variables /
  Application settings**, save, and restart the app. Do not put this value in
  the frontend's `.env.local`, any checked-in `.env.example`, or the GitHub
  repository.
- Configure CORS to allow only `https://www.ifresh.food`.
- Mount a custom domain and HTTPS certificate on `api.ifresh.food`.

## Frontend App Service

- Runtime: Node.js 22 LTS.
- Build command: `npm run build`
- Start command: `npm run start`
- In the frontend App Service's **Environment variables / Application
  settings**, set both values to the backend API base URL (do not append an
  endpoint such as `/auth/register`):

  ```text
  NEXT_PUBLIC_API_BASE_URL=https://app-ifresh-api-dvggg3c9ezahcmhq.southindia-01.azurewebsites.net/api/v1
  API_SERVER_BASE_URL=https://app-ifresh-api-dvggg3c9ezahcmhq.southindia-01.azurewebsites.net/api/v1
  ```

  The registration request will then target
  `https://app-ifresh-api-dvggg3c9ezahcmhq.southindia-01.azurewebsites.net/api/v1/auth/register`;
  login, catalogue, order, settings and tracking requests use the same base.
  `NEXT_PUBLIC_API_BASE_URL` is embedded into the browser bundle at build time,
  so configure it before building and rebuild/redeploy after changing it.
  `API_SERVER_BASE_URL` is used by server-side Next.js requests.
- Configure the backend CORS allow-list for the deployed frontend's exact HTTPS
  origin and allow credentialed requests; browser API requests include cookies.
- Configure the custom domain `www.ifresh.food`.
- Keep `/login`, `/register`, the storefront and admin routes in Next.js.

## Google OAuth

Configure both applications with the same Google OAuth **Web application**
client ID:

- Frontend build setting: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- Backend runtime setting: `GOOGLE_CLIENT_ID`

In Google Cloud Console, add the production frontend origin
`https://www.ifresh.food` under **Authorized JavaScript origins**. Add the exact
local development origin (normally `http://localhost:3000`) when testing
locally. Do not add the API URL as a JavaScript origin unless the Google
Identity Services button is hosted there. The ID token is sent to FastAPI and
verified against the backend `GOOGLE_CLIENT_ID`; the frontend does not use
profile fields as authentication evidence.

Set the backend `FRONTEND_URL` to `https://www.ifresh.food` in production. This
is the exact credentialed CORS and browser-origin allowlist entry. Set both
frontend `NEXT_PUBLIC_API_BASE_URL` and server-only `API_SERVER_BASE_URL` to
the actual FastAPI origin with `/api/v1` (for example
`https://api.ifresh.food/api/v1`). Configure the frontend client ID before
building; changing it requires a frontend rebuild. Never put Google client
secrets, database credentials, or backend secrets in a `NEXT_PUBLIC_` setting.

Prefer the custom API hostname `api.ifresh.food` so the storefront and API are
same-site. Production session cookies use `SameSite=None; Secure` to support
credentialed requests when the API is still hosted on the cross-site
`azurewebsites.net` hostname. Browser privacy settings may still block
third-party cookies on that hostname, so the custom API domain is required for
reliable production sessions.

Registration and login have a process-local rate limit. Configure a shared
rate-limit policy at the production ingress/API gateway as well when running
multiple backend workers or instances.

## Razorpay

Start in test mode and configure test credentials. Set key, secret and webhook
secret in backend App Service settings. Configure the webhook endpoint:

`https://api.ifresh.food/api/v1/payments/razorpay/webhook`

Do not enable live mode until test signatures and webhooks have been verified.

## DNS and HTTPS

Create DNS CNAME records:

- `www` -> frontend App Service default hostname
- `api` -> backend App Service default hostname

Add domain verification TXT records if Azure requests them. Add managed TLS
certificates after DNS resolves.

## GitHub Actions

Create separate workflows:

- frontend: checkout, Node setup, `npm ci`, `npm run lint`,
  `npm run typecheck`, `npm run build`, deploy to frontend App Service;
- backend: checkout, Python setup, `pip install -r requirements.txt`,
  `python -m compileall app`, deploy to backend App Service.

Use GitHub OIDC or an App Service publish profile stored as a GitHub secret.
Do not commit publish profiles or database credentials.

## Safe cutover

1. Snapshot and export existing Blob JSON and orders.
2. Run the migration utility in dry-run mode.
3. Execute schema and seed scripts.
4. Run migration with `--confirm-rerun`.
5. Validate product counts, order counts, invoice uniqueness and order items.
6. Point the frontend to the FastAPI API.
7. Run smoke tests for products, settings, login, tracking and Razorpay test mode.
8. Keep old Blob data untouched through a rollback period.
9. Disable Blob dependencies and remove legacy route handlers only after approval.

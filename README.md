# VegRate – Tamil Nadu Wholesale Vegetable Price Platform

VegRate is a fast, mobile-friendly wholesale vegetable price information platform focused exclusively on Tamil Nadu, India. It gives vegetable wholesalers, hotels, restaurants, caterers, and retail vegetable shops quick daily visibility into wholesale market rates—without online ordering, checkout flows, or database overhead.

## Technology Stack

- **Frontend:** Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Data Pipeline:** Python 3.12, Pandas, OpenPyXL
- **Data Source of Truth:** Excel workbook (`data/prices.xlsx`) compiled into static JSON (`src/data/generated-prices.json`)
- **CI/CD & Hosting:** GitHub Actions + Microsoft Azure Static Web Apps

## Project Folder Structure

```text
vegrate/
├── .github/
│   └── workflows/
│       └── deploy-vegrate.yml       # Excel validation, Next.js build & Azure SWA deploy
├── app/
│   ├── globals.css                  # Brand palette tokens & Tailwind setup
│   ├── icon.svg                     # VegRate favicon
│   ├── layout.tsx                   # Root layout, fonts, metadata, Header & Footer
│   ├── loading.tsx                  # Route loading skeleton
│   ├── opengraph-image.tsx          # Static Open Graph social card
│   ├── page.tsx                     # Homepage assembling all sections & PriceBoard
│   ├── privacy-policy/page.tsx      # Privacy Policy page
│   ├── robots.ts                    # Static robots.txt generator
│   ├── sitemap.ts                   # Static sitemap.xml generator
│   └── terms/page.tsx               # Terms and Conditions page
├── data/
│   └── prices.xlsx                  # Single source of truth (never publicly served)
├── public/
│   ├── images/
│   │   └── hero-market-illustration.svg
│   └── staticwebapp.config.json     # Azure Static Web Apps headers & 404 fallback
├── scripts/
│   ├── convert_prices.py            # Excel validation & atomic JSON generator
│   ├── requirements.txt             # Python dependencies (pandas, openpyxl)
│   └── test_convert_prices.py       # Unit tests for pipeline validation rules
├── src/
│   ├── components/                  # Modular UI components (Header, PriceBoard, etc.)
│   ├── config/
│   │   └── site.ts                  # Configurable site URL & contact placeholders
│   ├── data/
│   │   └── generated-prices.json    # Generated JSON consumed by Next.js
│   ├── lib/
│   │   └── prices.ts                # Data validation, INR formatting, filtering & sorting
│   └── types/
│       └── prices.ts                # TypeScript interfaces
├── next.config.ts                   # Next.js static export configuration (`output: "export"`)
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** 20+ (22 LTS recommended) and **npm**
- **Python** 3.10+ (3.12 recommended) with **pip**
- **Git**

---

## Local Setup (Windows PowerShell)

1. **Install Node.js dependencies:**

   ```powershell
   npm ci
   ```

   *(Use `npm install` if adding packages.)*

2. **Install Python dependencies:**

   ```powershell
   pip install -r scripts/requirements.txt
   ```

3. **Validate the Excel workbook and generate JSON:**

   ```powershell
   python scripts/convert_prices.py
   ```

4. **Start the Next.js development server:**

   ```powershell
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

---

## Excel Workbook Schema (`data/prices.xlsx`)

The workbook must contain a worksheet named **`Prices`** with row 1 as headers.

| Column | Required | Description |
|---|---|---|
| `product_id` | Yes | Unique product identifier (e.g., `VR-001`) |
| `product_name` | Yes | Vegetable name |
| `category` | Yes | Vegetable category (e.g., `Daily Vegetables`, `Leafy Vegetables`) |
| `price` | Yes | Current wholesale price (numeric, strictly greater than `0`) |
| `unit` | Yes | Selling unit (`kg`, `bunch`, `piece`, etc.) |
| `updated_at` | Yes | Date and time of price update (Excel date/time or ISO 8601 string) |
| `availability` | Yes | `Available` or `Unavailable` |
| `min_price` | Optional | Minimum wholesale price (`> 0`, `<= price`, `<= max_price`) |
| `max_price` | Optional | Maximum wholesale price (`> 0`, `>= price`, `>= min_price`) |
| `notes` | Optional | Additional grade or market notes |

> **Note:** The initial `data/prices.xlsx` ships with clearly marked demonstration entries. Replace them with verified Tamil Nadu wholesale market rates before publishing live.

### Validation & Safety Guarantees

`scripts/convert_prices.py`:
- Rejects missing worksheets, missing required columns, empty rows-only sheets, duplicate `product_id` values, negative/zero/non-numeric prices, invalid ranges (`min_price > max_price`), invalid availability labels, and unparseable dates.
- Writes `src/data/generated-prices.json` **atomically** only after every row passes validation. Invalid Excel input never overwrites an existing valid JSON file.
- Never exposes `data/prices.xlsx` in `public/` or the compiled `out/` directory.

To validate without writing JSON:

```powershell
python scripts/convert_prices.py --check
```

To run the Python validation unit tests:

```powershell
python -m unittest scripts/test_convert_prices.py -v
```

---

## How to Update Prices Using Excel

1. Open `data/prices.xlsx` in Microsoft Excel or LibreOffice Calc.
2. Edit prices, ranges (`min_price`, `max_price`), `availability`, or `updated_at` in the **`Prices`** worksheet.
3. Save and close the Excel workbook.
4. *(Recommended)* Run local validation and check the site:

   ```powershell
   python scripts/convert_prices.py
   npm run lint
   npm run build
   ```

5. Commit and push to GitHub:

   ```powershell
   git add data/prices.xlsx src/data/generated-prices.json
   git commit -m "Update daily wholesale vegetable prices"
   git push origin main
   ```

6. GitHub Actions automatically re-validates `data/prices.xlsx`, regenerates `src/data/generated-prices.json`, builds the static Next.js site into `out/`, and deploys to Microsoft Azure Static Web Apps (when configured).

---

## How the GitHub Actions Workflow Works

Workflow file: `.github/workflows/deploy-vegrate.yml`

- **Triggers:**
  - Automatically on pushes to `main` touching `data/prices.xlsx`, frontend source files, scripts, or workflow config.
  - On pull requests targeting `main` (runs validation and build checks without deploying).
  - Manually via the **Actions -> Run workflow** button (`workflow_dispatch`).
- **Pipeline Steps:**
  1. Installs Python dependencies from `scripts/requirements.txt`.
  2. Runs unit tests (`scripts/test_convert_prices.py`) and converts `data/prices.xlsx` -> `src/data/generated-prices.json`.
  3. Installs Node.js dependencies via `npm ci`.
  4. Runs `npm run lint`, `npx tsc --noEmit`, and `npm run build` (static export to `out/`).
  5. Verifies no `.xlsx` files exist inside `out/` and uploads the static artifact.
  6. Deploys `out/` to Azure Static Web Apps **only if** `AZURE_STATIC_WEB_APPS_API_TOKEN` is configured.

---

## Configuring Microsoft Azure Deployment & Contact Details

1. In the **Azure Portal**, create an **Azure Static Web Apps** resource (choose **Other** or **GitHub** deployment, and set app artifact location to `out`).
2. Copy the **Deployment Token** from your Azure Static Web App resource (**Overview -> Manage deployment token**).
3. In your GitHub repository, go to **Settings -> Secrets and variables -> Actions**:
   - Under **Secrets**, add:
     - `AZURE_STATIC_WEB_APPS_API_TOKEN`: your Azure Static Web Apps deployment token.
   - Under **Variables** (optional but recommended), add:
     - `NEXT_PUBLIC_SITE_URL`: your production domain (e.g., `https://www.vegrate.in`)
     - `NEXT_PUBLIC_CONTACT_EMAIL`: your public correction/inquiry email
     - `NEXT_PUBLIC_CONTACT_PHONE`: your public contact phone number
4. Push a commit to `main` or trigger **Run workflow** manually from the GitHub Actions tab.

---

## Verification Commands (Windows PowerShell)

```powershell
# 1. Run Python converter tests
python -m unittest scripts/test_convert_prices.py -v

# 2. Generate JSON from Excel
python scripts/convert_prices.py

# 3. Run ESLint and TypeScript checks
npm run lint
npx tsc --noEmit

# 4. Build static production output in out/
npm run build
```

---

## Troubleshooting

- **`Worksheet 'Prices' was not found`**: Ensure the tab inside `data/prices.xlsx` is named exactly `Prices` (case-sensitive).
- **`Missing required column(s)`**: Check row 1 headers match `product_id`, `product_name`, `category`, `price`, `unit`, `updated_at`, `availability`.
- **`'price' must be greater than 0` or range errors**: Ensure `price` is numeric and positive, and if `min_price` / `max_price` are filled, `min_price <= price <= max_price`.
- **Excel file locked on Windows (`PermissionError`)**: Close `data/prices.xlsx` in Excel before running `python scripts/convert_prices.py`.
- **Azure deployment step skipped in GitHub Actions**: Confirm `AZURE_STATIC_WEB_APPS_API_TOKEN` is saved under **Repository Secrets** (not Environment secrets unless an environment is attached) and you pushed to `main`.

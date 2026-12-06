# Coffee POS Frontend — Implementation Checklist

This document tracks the full frontend integration against the Coffee POS API in
`../api`. The existing Vite/React/TanStack architecture was preserved and extended.

## Verification summary

| Check                                                    | Result              |
| -------------------------------------------------------- | ------------------- |
| `npm run typecheck`                                      | Pass                |
| `npm run lint`                                           | Pass                |
| `npm run build`                                          | Pass                |
| Protected routes and permission-aware navigation         | Verified in browser |
| Real API catalog → stock → POS → sale → receipt → refund | Verified in browser |
| Barcode input + split payment + void sale                | Verified in browser |
| Held sale hold/resume                                    | Verified in browser |
| Purchase order → approval → goods receipt → stock        | Verified in browser |
| Stock adjustment, stock count, stock transfer            | Verified in browser |
| Expenses, cash transactions, registers, shift open/close | Verified in browser |
| Reports (all 12 report tabs)                             | Verified in browser |
| Roles + permission assignment                            | Verified in browser |
| Store, customer, permission, discount CRUD               | Verified in browser |
| Health and audit logs                                    | Verified in browser |

Test-created business records were removed after verification. Existing users, roles,
stores and settings were preserved.

## Feature checklist

### Core

- [x] Authentication (login, logout, refresh, current user, change password)
- [x] Users (list, search, filters, sort, pagination, create, edit, delete, activate/deactivate, password reset, store/role assignment)
- [x] Roles (CRUD, system/custom role filter, permission assignment)
- [x] Permissions (CRUD)
- [x] Stores (CRUD, activate/deactivate)
- [x] Settings (global settings and per-store overrides, supported keys only)

### Catalog

- [x] Brands (CRUD, activate/deactivate)
- [x] Categories (hierarchy, parent selection, CRUD, activate/deactivate)
- [x] Products (CRUD, category/brand/unit/tax relations, pricing, stock tracking, activate/deactivate)
- [x] Units (CRUD, activate/deactivate)
- [x] Taxes (percentage/fixed, inclusive/exclusive, CRUD, activate/deactivate)
- [x] Discounts (percentage/fixed, validity window, min/max limits, create/edit, activate/deactivate)

### Inventory

- [x] Inventory overview (all stock, low stock, search, store/warehouse/product filters)
- [x] Warehouses (CRUD, default warehouse, activate/deactivate)
- [x] Stock adjustments (create/edit draft, line items, approve, cancel)
- [x] Stock counts (create snapshot, enter counted quantities, complete, cancel)
- [x] Stock movements (read-only history with type/product/warehouse/date filters)
- [x] Stock transfers (create, approve, complete, cancel)
- [x] Goods receipts (create from approved PO, complete into stock)
- [x] Purchase orders (create/edit draft, line items, approve, cancel)

### Purchasing

- [x] Purchase orders (see inventory)
- [x] Suppliers (CRUD, activate/deactivate, contact details)

### Sales / POS

- [x] Dedicated cashier POS (touch-friendly product grid, category navigation, search)
- [x] Barcode/SKU keyboard-scanner support with unknown-barcode handling
- [x] Cart quantity adjustment, removal, clear, notes
- [x] Customer selection including walk-in
- [x] Discount code or manual discount (permission-gated)
- [x] Estimated taxes and totals (backend remains source of truth)
- [x] Hold sale and resume held sale from POS
- [x] Cash, card, bank transfer, QR and split payments
- [x] Payment confirmation rules for bank/QR reference numbers
- [x] Idempotency key and duplicate-submit protection
- [x] Change calculation and payment validation
- [x] Receipt display and print
- [x] Sales list/detail and void sale
- [x] Held sales list/resume/cancel
- [x] Payments list/details
- [x] Receipts history and print
- [x] Refunds (create draft from sale, complete/cancel, details)
- [x] Registers (CRUD, activate/deactivate)
- [x] Shifts (open, close, current shift, expected cash, counted cash, difference)
- [x] Cash in/out transactions

### Finance

- [x] Expenses (CRUD, store/category/method/date filters)
- [x] Expense categories (CRUD)
- [x] Cash transactions (list, create via open shift, details)

### Other

- [x] Customers (CRUD, walk-in flag, activate/deactivate)
- [x] Reports (sales, products, categories, profit, inventory, stock movements, payments, cashiers, refunds, daily sales, financial summary, daily summary)
- [x] Audit logs (read-only, user/action/module/store/date filters, details)
- [x] Health (`/health`, `/ready`, refresh, uptime, database status)

## Frontend routes

```text
/login
/register                          (mock/demo mode only)
/dashboard                         Overview
/dashboard/pos                     Cashier POS
/dashboard/sales                   Sales list
/dashboard/sales/$saleId           Sale detail, void, refund, receipt
/dashboard/held-sales              Held sales
/dashboard/payments                Payments
/dashboard/receipts                Receipt history
/dashboard/refunds                 Refunds
/dashboard/registers               Registers
/dashboard/shifts                  Shifts and cash reconciliation
/dashboard/users                   Users
/dashboard/users/$userId           User detail
/dashboard/roles                   Roles + permission assignment
/dashboard/permissions             Permissions
/dashboard/stores                  Stores
/dashboard/settings                Global and store settings
/dashboard/catalog/products        Products
/dashboard/catalog/categories      Categories
/dashboard/catalog/brands          Brands
/dashboard/catalog/units           Units
/dashboard/catalog/taxes           Taxes
/dashboard/catalog/discounts       Discounts
/dashboard/inventory               Stock overview / low stock
/dashboard/inventory/warehouses    Warehouses
/dashboard/inventory/adjustments   Stock adjustments
/dashboard/inventory/counts        Stock counts
/dashboard/inventory/movements     Stock movements
/dashboard/inventory/transfers     Stock transfers
/dashboard/inventory/purchase-orders
/dashboard/inventory/goods-receipts
/dashboard/suppliers               Suppliers
/dashboard/finance/expenses        Expenses
/dashboard/finance/expense-categories
/dashboard/finance/cash-transactions
/dashboard/customers               Customers
/dashboard/reports                 Reports
/dashboard/audit-logs              Audit logs
/dashboard/health                  Health status
```

Permission-denied states are rendered consistently through the shared
`UnauthorizedState` component. Navigation items and actions are hidden when the current
user lacks the required permission; the backend remains the authorization authority.

## Integrated backend endpoints

All routes are under `/api/v1` except health probes.

### Auth and core

```text
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout
GET    /auth/me
POST   /auth/change-password

GET    /users
POST   /users
GET    /users/:id
PATCH  /users/:id
DELETE /users/:id
POST   /users/:id/activate
POST   /users/:id/deactivate
PATCH  /users/:id/password

GET    /roles
POST   /roles
GET    /roles/:id
PATCH  /roles/:id
DELETE /roles/:id
PUT    /roles/:id/permissions

GET    /permissions
POST   /permissions
GET    /permissions/:id
PATCH  /permissions/:id
DELETE /permissions/:id

GET    /stores
POST   /stores
GET    /stores/:id
PATCH  /stores/:id
DELETE /stores/:id
POST   /stores/:id/activate
POST   /stores/:id/deactivate

GET    /settings
PUT    /settings
GET    /settings/stores/:storeId
PUT    /settings/stores/:storeId
```

### Catalog

```text
GET/POST             /products
GET/PATCH/DELETE     /products/:id
POST                 /products/:id/activate
POST                 /products/:id/deactivate

GET/POST             /categories
GET/PATCH/DELETE     /categories/:id
POST                 /categories/:id/activate
POST                 /categories/:id/deactivate

GET/POST             /brands
GET/PATCH/DELETE     /brands/:id
POST                 /brands/:id/activate
POST                 /brands/:id/deactivate

GET/POST             /units
GET/PATCH/DELETE     /units/:id
POST                 /units/:id/activate
POST                 /units/:id/deactivate

GET/POST             /taxes
GET/PATCH/DELETE     /taxes/:id
POST                 /taxes/:id/activate
POST                 /taxes/:id/deactivate

GET/POST             /discounts
GET/PATCH            /discounts/:id
POST                 /discounts/:id/activate
POST                 /discounts/:id/deactivate
```

### Inventory and purchasing

```text
GET    /inventory
GET    /inventory/low-stock
GET    /inventory/warehouse/:warehouseId
GET    /inventory/:productId

GET/POST             /warehouses
GET/PATCH/DELETE     /warehouses/:id
POST                 /warehouses/:id/activate
POST                 /warehouses/:id/deactivate

GET/POST             /stock-adjustments
GET/PATCH            /stock-adjustments/:id
POST                 /stock-adjustments/:id/approve
POST                 /stock-adjustments/:id/cancel

GET/POST             /stock-counts
GET/PATCH            /stock-counts/:id
POST                 /stock-counts/:id/approve
POST                 /stock-counts/:id/cancel

GET                  /stock-movements
GET                  /stock-movements/:id

GET/POST             /stock-transfers
GET                  /stock-transfers/:id
POST                 /stock-transfers/:id/approve
POST                 /stock-transfers/:id/complete
POST                 /stock-transfers/:id/cancel

GET/POST             /purchase-orders
GET/PATCH            /purchase-orders/:id
POST                 /purchase-orders/:id/approve
POST                 /purchase-orders/:id/cancel

GET/POST             /goods-receipts
GET                  /goods-receipts/:id
POST                 /goods-receipts/:id/complete

GET/POST             /suppliers
GET/PATCH/DELETE     /suppliers/:id
POST                 /suppliers/:id/activate
POST                 /suppliers/:id/deactivate
```

### Sales / POS

```text
GET/POST             /sales
GET                  /sales/:id
POST                 /sales/:id/void

GET/POST             /held-sales
GET/PATCH            /held-sales/:id
POST                 /held-sales/:id/resume
POST                 /held-sales/:id/cancel

GET                  /payments
GET                  /payments/:id
GET                  /receipts/:saleId

GET/POST             /refunds
GET                  /refunds/:id
POST                 /refunds/:id/complete
POST                 /refunds/:id/cancel

GET/POST             /registers
GET/PATCH/DELETE     /registers/:id
POST                 /registers/:id/activate
POST                 /registers/:id/deactivate

POST                 /shifts/open
GET                  /shifts
GET                  /shifts/current
GET                  /shifts/:id
POST                 /shifts/:id/close

GET/POST             /cash-transactions
GET                  /cash-transactions/:id
```

### Finance, customers, reporting

```text
GET/POST             /expenses
GET/PATCH/DELETE     /expenses/:id

GET/POST             /expense-categories
GET/PATCH/DELETE     /expense-categories/:id

GET/POST             /customers
GET/PATCH/DELETE     /customers/:id
POST                 /customers/:id/activate
POST                 /customers/:id/deactivate

GET /reports/sales
GET /reports/products
GET /reports/categories
GET /reports/profit
GET /reports/inventory
GET /reports/stock-movements
GET /reports/payments
GET /reports/cashiers
GET /reports/refunds
GET /reports/daily-sales
GET /reports/financial-summary
GET /reports/daily-summary

GET /audit-logs

GET /health
GET /ready
```

## Backend changes

No backend code changes were required.

### Backend gaps / intentional constraints

- **Public self-registration is not available.** `/auth/register` exists only in the
  bundled mock API. In live mode the register route redirects to login and administrators
  create users from **Users → Add user**.
- **Dashboard summary is derived client-side in live mode** from `/users`, `/roles` and
  `/audit-logs`. A dedicated aggregate endpoint is recommended for very large teams.
- **Goods receipts cannot be cancelled or edited** through the API; the UI supports
  create + complete only.
- **Discounts have no delete endpoint.** The UI supports create/edit and
  activate/deactivate.
- **Sales cannot be edited or deleted.** The workflow is void + refund, as designed by the
  backend.
- **Barcode lookup has no dedicated endpoint.** The POS searches products (`name`, `sku`,
  `barcode`) and matches exact barcode/SKU on Enter.
- **Settings only expose supported keys** (`app.*`, `receipt.footer`,
  `inventory.lowStockThreshold`). The backend rejects unknown keys.
- Audit logs are read-only and the health probes are public, matching backend behavior.

## Running frontend + backend together

Backend:

```bash
cd ../api
npm install
docker compose up -d
cp .env.example .env
# set JWT secrets and seed admin password
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend:

```bash
cd dashboard
npm install
cp .env.example .env
npm run dev
```

`.env.example` is configured for local live development through the Vite proxy:

```dotenv
VITE_API_MODE=live
VITE_API_BASE_URL=/api/v1
```

Vite proxies `/api`, `/health` and `/ready` to `http://localhost:3000`, so the browser
does not hit CORS during local development. For a direct connection, use an absolute URL
and add the dashboard origin to the API's `CORS_ORIGINS`.

Seed administrator credentials:

```text
Email:    admin@coffee-pos.local
Password: LocalAdmin-2026!
```

Open <http://localhost:5173>.

Regenerate OpenAPI types after backend contract changes:

```bash
npm run api:types
```

## Mock mode

`VITE_API_MODE=mock` remains useful for the original auth/users/dashboard demo, but the
full POS requires the live API. Modules that are not implemented by the mock adapter will
show API errors in mock mode; use `VITE_API_MODE=live` for the complete system.

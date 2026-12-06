# Coffee POS — Admin & Cashier Dashboard

A production-ready frontend for the Coffee POS platform, built with React 19, TypeScript,
Vite, Tailwind CSS and TanStack Router/Query. It covers the complete backend surface:
authentication, users, roles, permissions, stores, settings, catalog, inventory,
purchasing, cashier POS, sales, refunds, registers, finance, customers, reports,
audit logs and health.

See [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) for the full feature checklist,
routes, integrated endpoints, backend gaps and verification results.

## Quick start

Start the Coffee POS API first (see the backend README), then:

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env

# 3. Start the development server
npm run dev
```

Open <http://localhost:5173>.

`.env.example` uses live mode through the Vite proxy (`/api`, `/health`, `/ready` →
`http://localhost:3000`), so no browser CORS configuration is needed locally.

### Administrator credentials

Use the credentials configured by the backend seed (`api/.env`). The default example is:

```text
Email:    admin@coffee-pos.local
Password: LocalAdmin-2026!
```

### Mock mode

`VITE_API_MODE=mock` is a limited in-browser demo for auth, users and the dashboard only.
The complete POS requires `VITE_API_MODE=live`.

To reset mock data, run this in the browser console and reload:

```js
localStorage.removeItem('coffee-pos.mock-db.v1');
```

## Run with Docker

The included `Dockerfile` builds the static bundle and serves it with nginx, which also
proxies `/api`, `/health` and `/ready` to the API.

```bash
# Start the API stack first (in pos-api)
cd ../pos-api && docker compose up -d --build && cd ../pos-dashboard

# Build and start the dashboard
docker compose up -d --build

# Tail logs or stop
docker compose logs -f dashboard
docker compose down
```

Open <http://localhost:5173>. nginx forwards API calls to
`http://host.docker.internal:3000`, so the API must be running on host port `3000` (or set
`API_UPSTREAM`). Useful overrides:

| Variable            | Default                            | Description                             |
| ------------------- | ---------------------------------- | --------------------------------------- |
| `DASHBOARD_PORT`    | `5173`                             | Host port for the dashboard             |
| `API_UPSTREAM`      | `http://host.docker.internal:3000` | API origin used by the nginx proxy      |
| `VITE_API_BASE_URL` | `/api/v1`                          | API path baked into the bundle at build |
| `VITE_API_MODE`     | `live`                             | `live` or `mock`                        |

## Stack

| Concern       | Technology                                    |
| ------------- | --------------------------------------------- |
| UI            | React 19, TypeScript (strict)                 |
| Build         | Vite 8                                        |
| Styling       | Tailwind CSS 4, CSS variables                 |
| Components    | shadcn/ui-style components on Radix UI        |
| Icons         | Lucide React                                  |
| Routing       | TanStack Router (file-based, type-safe)       |
| Server state  | TanStack Query                                |
| Forms         | React Hook Form + Zod + `@hookform/resolvers` |
| HTTP          | Axios with auth/refresh interceptors          |
| Notifications | Sonner                                        |
| Dates         | date-fns                                      |

## Scripts

| Command                   | Description                                          |
| ------------------------- | ---------------------------------------------------- |
| `npm run dev`             | Start Vite with HMR and route generation             |
| `npm run build`           | Generate routes, type-check and build for production |
| `npm run preview`         | Preview the production build                         |
| `npm run typecheck`       | Generate the route tree and run `tsc --noEmit`       |
| `npm run lint`            | Run ESLint                                           |
| `npm run lint:fix`        | Run ESLint with automatic fixes                      |
| `npm run format`          | Format the project with Prettier                     |
| `npm run format:check`    | Check formatting without writing                     |
| `npm run routes:generate` | Regenerate `src/app/router/routeTree.gen.ts`         |
| `npm run api:types`       | Regenerate OpenAPI types from the running API        |

## Environment

Copy `.env.example` to `.env`. All variables are validated with Zod at startup
(`src/app/config/env.ts`).

| Variable            | Default      | Description                                                          |
| ------------------- | ------------ | -------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `/api/v1`    | API base path; absolute URL or root-relative path for the Vite proxy |
| `VITE_API_MODE`     | `live`       | `live` calls the real API; `mock` is a limited demo                  |
| `VITE_APP_NAME`     | `Coffee POS` | Name shown in the app and document title                             |

> Only non-secret values belong in `VITE_*` variables. They are embedded in the client
> bundle. Never put JWT secrets, database credentials or private keys in the frontend.

## Example API (mock mode)

Mock mode implements a focused subset (auth, users, roles, stores, dashboard, health
helpers). It is useful for the original demo but **does not implement the full POS**.
Use `VITE_API_MODE=live` for catalog, inventory, POS, sales and reporting.

The bundled API lives in `src/mocks` and is loaded via a dynamic import, so its fixtures
are not part of the live-API production bundle. It simulates latency, supports request
cancellation, persists to `localStorage` and returns the same envelope shape as the
sibling Coffee POS API:

```jsonc
// success
{ "data": { "...": "..." } }

// list
{ "data": [], "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } }

// error
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "requestId": "…",
    "details": [{ "path": "email", "message": "Enter a valid email address" }]
  }
}
```

Implemented endpoints:

| Method | Path                    | Description                              |
| ------ | ----------------------- | ---------------------------------------- |
| POST   | `/auth/login`           | Email/password login                     |
| POST   | `/auth/register`        | Self-registration (mock mode only)       |
| POST   | `/auth/refresh`         | Rotate tokens                            |
| POST   | `/auth/logout`          | Revoke session                           |
| GET    | `/auth/me`              | Current user with roles and permissions  |
| POST   | `/auth/change-password` | Change password and revoke sessions      |
| GET    | `/users`                | Paginated search, filter and sort        |
| POST   | `/users`                | Create a user                            |
| GET    | `/users/:id`            | User detail                              |
| PATCH  | `/users/:id`            | Update a user                            |
| DELETE | `/users/:id`            | Delete a user                            |
| POST   | `/users/:id/activate`   | Activate a user                          |
| POST   | `/users/:id/deactivate` | Deactivate a user and revoke sessions    |
| PATCH  | `/users/:id/password`   | Reset a user password                    |
| GET    | `/roles`                | Role options                             |
| GET    | `/stores`               | Store options                            |
| GET    | `/dashboard/summary`    | Dashboard statistics, activity and roles |

Seeded accounts cover `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `CASHIER` and `STOCK_KEEPER`
roles across two stores, with active/inactive users, recent activity and join dates.

## Using the real API

Start the Coffee POS API, then use the Vite proxy for local development:

```dotenv
# .env
VITE_API_MODE=live
VITE_API_BASE_URL=/api/v1
```

`vite.config.ts` proxies `/api` to `http://localhost:3000`, so the browser calls the
same origin (`http://localhost:5173`) and CORS is not involved. The proxy is configured
for both `npm run dev` and `npm run preview`.

For a direct connection instead:

```dotenv
VITE_API_MODE=live
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Then add the dashboard origin (default `http://localhost:5173`) to the API's
`CORS_ORIGINS` and restart the API.

Live mode uses the real contracts for login, logout, token refresh, current user,
change password, users, roles and audit logs. The dashboard builds its summary from
`GET /users`, `GET /roles` and `GET /audit-logs`; mock mode uses the example
`GET /dashboard/summary` endpoint. Note:

- The current backend does not expose public self-registration; administrators create
  users from **Users → Add user**. The register screen is therefore a mock/demo feature.
- For very large teams, prefer a server-side aggregate endpoint over deriving the
  dashboard from paginated user data.

## Architecture

```text
src/
├── app/
│   ├── config/env.ts              # Zod-validated environment
│   ├── providers/                 # Theme, Query, Auth, App providers
│   └── router/                    # Router instance, context, generated tree
├── components/
│   ├── layouts/                   # App, auth and dashboard layouts
│   ├── shared/                    # Page header, loading, errors, dialogs,
│   │                              # generic resource table/form, line-item editor
│   └── ui/                        # shadcn/ui-style primitives
├── features/
│   ├── auth/                      # Login, session, refresh, change password
│   ├── dashboard/                 # Overview and activity
│   ├── users/                     # Users, roles, permissions, stores
│   ├── catalog/ modules           # products, categories, brands, units, taxes, discounts
│   ├── inventory/ modules         # stock, warehouses, adjustments, counts,
│   │                              # movements, transfers, POs, goods receipts
│   ├── pos/ sales/                # Cashier POS, sales, held sales, payments,
│   │                              # receipts, refunds, registers
│   ├── finance/ modules           # expenses, expense categories, cash transactions
│   └── customers/ reports/        # customers, reports, audit logs, health, settings
├── hooks/                         # debounce, mobile, resource options
├── lib/                           # Axios, query client/keys, resource API, schemas, utils
├── mocks/                         # Limited in-browser demo API (dynamic import)
├── routes/                        # TanStack Router file-based routes
├── services/api/endpoints.ts      # Single source of endpoint paths
├── styles/globals.css             # Tailwind v4 + design tokens
├── types/                         # Shared API, common and generated OpenAPI types
└── main.tsx
```

### Key decisions

- **Feature-based boundaries.** Each feature owns its API module, hooks, schemas, types
  and components. Routes stay thin.
- **Shared resource engine.** Simple management modules use a config-driven
  `ResourcePage` (table, filters, pagination, create/edit/detail/delete/status actions)
  to keep behavior consistent without duplicating CRUD code.
- **Generated contracts.** OpenAPI types are generated from the running API with
  `npm run api:types`, keeping request/response shapes aligned with the backend.
- **Server state vs UI state.** TanStack Query owns remote data; React state owns local UI
  state. Auth is an external store (`useSyncExternalStore`) because route guards need a
  synchronous token check.
- **Token refresh.** The Axios response interceptor queues a single refresh request,
  retries the original request once, and emits an unauthorized event if refresh fails.
  The auth provider clears tokens and the protected layout redirects to `/login`.
- **Type-safe routing.** Routes are file-based and generated into
  `src/app/router/routeTree.gen.ts` by `@tanstack/router-plugin`. Route components are
  code-split automatically. Users list state (page, search, filters, sort) lives in
  validated URL search params.
- **Form validation.** Zod schemas are the source of truth. Form types are inferred with
  `z.infer`, server `422` details are mapped back onto fields, and submissions are
  disabled while pending.
- **Query keys.** Reusable key factories in `src/lib/query-keys.ts` drive precise cache
  invalidation after mutations.
- **Theming.** A small theme provider applies `class="dark"` on `<html>`, follows
  `prefers-color-scheme` for the `system` theme, and persists the choice in
  `localStorage`.

## Features

- Full authentication: login, logout, token refresh, route protection, change password
- Role- and permission-aware navigation and actions
- Current-store selector with persisted selection
- Dashboard with statistics, recent activity, role distribution and newest members
- Users, roles, permissions, stores and settings management
- Full catalog: products, categories, brands, units, taxes and discounts
- Inventory: stock overview, low stock, warehouses, adjustments, counts, movements,
  transfers, purchase orders and goods receipts
- Suppliers, customers and purchasing workflows
- Dedicated touch-friendly cashier POS with barcode input, register selection, cart, customer,
  discounts, hold/resume, split payments, change calculation and receipts
- Sales list/detail, void, receipts, payments and refunds
- Registers management
- Expenses, expense categories and cash transactions
- All 12 backend reports with store/date filters
- Audit-log viewer and health-status page
- Responsive desktop/tablet layout, dark/light/system theme
- Loading skeletons, error states with retry, empty states and confirmation dialogs
- Accessible labels, semantic tables, keyboard-friendly dialogs and menus

See [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) for the complete module checklist,
routes, endpoints, backend gaps and verification details.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm run build
```

The project is verified with these commands. The route tree is generated automatically
before type-checking and building, so a fresh checkout builds without extra setup.

## Deployment

Build with `npm run build` and serve `dist/` from any static host. Because this is a
single-page app, configure a rewrite of unmatched paths to `index.html` (for example,
Netlify `/* → /index.html`, Vercel SPA rewrite, or nginx `try_files $uri /index.html`).

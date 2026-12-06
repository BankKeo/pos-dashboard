# Full POS Frontend Implementation — Complete Feature Integration

I have already set up the frontend project. Your task is to inspect the existing frontend and backend API projects, understand their architecture, and implement a complete POS frontend that integrates with every available backend feature listed below.

Do not recreate the frontend project. Do not replace its framework, styling system, routing, or existing architecture unnecessarily.

## 1. Inspect Frontend and Backend First

Before coding, scan both projects thoroughly.

### Frontend

Inspect:

- Framework and version
- Folder structure
- Routing
- Existing pages and components
- UI component library
- Styling approach
- State management
- API client
- Authentication implementation
- Installed dependencies

### Backend

Inspect:

- API route files
- Controllers
- Services
- Middleware
- Prisma schema
- Request and response structures
- Authentication
- Permissions
- Validation rules
- Business workflows

Identify all available endpoints and understand how each feature works.

Create a feature checklist showing:

- Existing frontend implementation
- Available backend APIs
- Missing frontend implementation
- Backend changes required, if any

Do not guess API endpoints or data structures.

## 2. Complete Feature Scope

Implement all features below and organize the frontend navigation into logical sections.

### Core

- [ ] auth
- [ ] users
- [ ] roles
- [ ] permissions
- [ ] stores
- [ ] settings

### Catalog

- [ ] brands
- [ ] categories
- [ ] products
- [ ] units
- [ ] taxes
- [ ] discounts

### Inventory

- [ ] inventory
- [ ] warehouses
- [ ] stock-adjustments
- [ ] stock-counts
- [ ] stock-movements
- [ ] stock-transfers
- [ ] goods-receipts

### Purchasing

- [ ] purchase-orders
- [ ] suppliers

### Sales / POS

- [ ] pos
- [ ] sales
- [ ] held-sales
- [ ] payments
- [ ] receipts
- [ ] refunds
- [ ] registers
- [ ] shifts

### Finance

- [ ] expenses
- [ ] expense-categories
- [ ] cash-transactions

### Other

- [ ] customers
- [ ] reports
- [ ] audit-logs
- [ ] health

Do not skip any module. If a feature has no corresponding backend endpoint, document it as a backend gap instead of building a fake implementation.

## 3. Authentication and Application Layout

Implement:

- Login and logout
- Current user profile
- Authentication persistence
- Protected routes
- Store selection
- Role-based navigation
- Permission-based actions
- Unauthorized page
- Session expiration handling

Create a consistent application layout with:

- Sidebar navigation
- Header
- User menu
- Current store selector
- Main content area
- Breadcrumbs where useful

Only display menu items and actions allowed by the user's permissions.

The backend must remain responsible for enforcing authorization.

## 4. Management Modules

For each applicable module, implement the operations actually supported by its backend API:

- List and search
- Filtering
- Pagination
- View details
- Create
- Edit
- Delete or deactivate
- Form validation
- Loading and error states
- Confirmation dialogs

Use reusable tables, forms, dialogs, and UI components.

Pay attention to relationships between records. For example:

- Products should select categories, brands, units, taxes, and discounts where supported.
- Users should be assigned stores, roles, and permissions as supported.
- Inventory operations should select products and warehouses.
- Purchase orders should select suppliers and products.
- Expenses should select expense categories and stores.

## 5. Dedicated Cashier POS Interface

Build a separate cashier interface optimized for touchscreen use.

### POS screen

- Product search
- Barcode scanning
- Product category navigation
- Product grid
- Shopping cart
- Quantity changes
- Item removal
- Customer selection
- Walk-in customer
- Discounts
- Taxes
- Subtotal and total
- Hold sale
- Resume held sale
- Clear cart

### Barcode scanning

Support standard USB barcode scanners that work as keyboard input.

- Detect scanner input.
- Search products by barcode.
- Add matching products to cart.
- Increase quantity when the same product is scanned again.
- Handle unknown barcodes.
- Provide manual search fallback.

### Checkout

- Cash payment
- Card payment
- QR/bank transfer payment
- Split payments
- Amount received
- Change calculation
- Payment confirmation
- Duplicate submission protection

Follow the backend payment workflow. Do not assume an external payment is successful without confirmation.

### Receipts

- Display completed sale
- Show receipt number
- Show products and quantities
- Show discounts and taxes
- Show payment details
- Print receipt
- Reprint receipts where supported

### Registers and shifts

- Register selection
- Open register/shift
- Opening cash
- Current shift summary
- Cash in/out
- Close shift
- Counted cash
- Expected cash
- Cash difference

## 6. Sales and Refunds

Implement:

- Sales list
- Sale details
- Sale search and filters
- Held sales
- Payment history
- Receipt history
- Refund list
- Refund details
- Create refunds according to backend rules

Display sale statuses and payment statuses clearly.

Do not implement frontend-only refund calculations or modify completed sales directly.

## 7. Inventory and Purchasing

Implement the full workflows for:

- Inventory overview
- Warehouse management
- Stock adjustments
- Stock counts
- Stock movement history
- Stock transfers
- Goods receipts
- Purchase orders
- Supplier management

Support the backend's actual statuses and approval workflows.

For stock operations, show clear confirmation before submitting changes.

For purchase orders and goods receipts, provide practical forms for adding multiple products and quantities.

## 8. Finance

Implement:

- Expense categories
- Expenses
- Cash transactions
- Expense details
- Financial summaries where available

Provide relevant date, store, category, and payment filters.

Use backend calculations for financial totals.

## 9. Reports and Audit Logs

Implement available reports:

- Sales reports
- Product reports
- Category reports
- Profit reports
- Inventory reports
- Stock movement reports
- Payment reports
- Cashier reports
- Refund reports
- Daily financial summaries

Support the relevant filters and date ranges.

Implement audit-log viewing with:

- User
- Action
- Module
- Record reference
- Date and time
- Available details

Audit logs should be read-only.

## 10. Settings and Health

Implement:

- Store settings
- Application settings
- Relevant POS settings
- Health status page

Only expose settings that are supported by the backend.

Display health-check information in a simple status page. Do not expose sensitive system information.

## 11. API Integration

Create or reuse a centralized API client.

Requirements:

- Use the actual backend endpoints.
- Use proper TypeScript interfaces.
- Handle authentication consistently.
- Handle API errors centrally.
- Support pagination and filtering.
- Handle loading and empty states.
- Use real backend data.
- Avoid hardcoded demo data.
- Avoid duplicating backend business logic.

Use environment variables for the backend API URL. Never expose backend secrets.

If the API is missing a required feature, document the gap and explain the required backend changes.

## 12. UI and UX Requirements

Build a professional, consistent POS interface.

- Responsive desktop and tablet layout.
- Touch-friendly cashier interface.
- Clear navigation.
- Reusable UI components.
- Consistent forms and tables.
- Search and filters.
- Confirmation dialogs.
- Toast notifications.
- Loading indicators.
- Empty states.
- Form validation.
- Clear status badges.
- Accessible controls.

Prioritize cashier speed and simplicity. Avoid unnecessary popups during checkout.

## 13. Implementation Order

Implement in manageable stages:

1. Inspect projects and create feature checklist.
2. Authentication, permissions, and application layout.
3. Core and catalog modules.
4. Dedicated cashier POS and barcode scanning.
5. Sales, held sales, payments, receipts, and refunds.
6. Registers and shifts.
7. Inventory and purchasing.
8. Finance and cash transactions.
9. Customers, reports, audit logs, and health.
10. Final integration testing and bug fixes.

After each stage, verify the implementation before continuing.

## 14. Testing and Final Verification

- Run the frontend build.
- Run existing tests.
- Fix TypeScript errors.
- Fix lint errors where applicable.
- Verify authentication and permissions.
- Verify CRUD operations.
- Verify barcode scanning.
- Verify checkout and split payments.
- Verify held sales.
- Verify receipts.
- Verify refunds.
- Verify register and shift workflows.
- Verify inventory and purchasing workflows.
- Verify reports and filters.

Do not claim features are complete unless they have been implemented and verified.

## 15. Final Deliverables

Provide:

1. Completed feature checklist for all modules.
2. List of frontend pages and routes created.
3. List of backend API endpoints integrated.
4. Backend changes made or required.
5. Features that remain incomplete and why.
6. Build and test results.
7. Instructions for running frontend and backend together.

Important: Preserve the existing project setup, inspect before coding, use real APIs, and implement the complete system without unnecessary architectural complexity.

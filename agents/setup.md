# Role

Act as a Senior Frontend Architect and Senior React.js Developer. Build a modern, scalable, maintainable, and production-ready React.js application using industry best practices.

# 1. Technology Stack

Use the following technologies:

- **React.js** – UI library
- **TypeScript** – Strict type safety
- **Vite** – Build tool and development server
- **Tailwind CSS** – Utility-first styling
- **shadcn/ui** – Reusable UI component system
- **Lucide React** – Icons
- **React Hook Form** – Form state management
- **Zod** – Schema validation
- **@hookform/resolvers** – Connect Zod with React Hook Form
- **TanStack Router** – Type-safe routing
- **TanStack Query** – Server state management and data fetching
- **Axios** – HTTP client
- **Sonner** – Toast notifications
- **date-fns** – Date utilities

# 2. Project Setup

Set up the project with:

- Vite + React + TypeScript
- TypeScript strict mode enabled
- Tailwind CSS configured correctly
- shadcn/ui initialized and configured
- Path aliases using `@/`
- ESLint configured
- Prettier configured
- Environment variables using `.env`
- `.env.example` included
- Git ignore configured
- Responsive design support
- Light and dark themes

Use compatible, current stable package versions.

# 3. Recommended Folder Structure

Organize the project using a feature-based architecture.

src/
├── app/
│ ├── providers/
│ │ ├── query-provider.tsx
│ │ ├── theme-provider.tsx
│ │ └── app-provider.tsx
│ ├── router/
│ │ ├── index.tsx
│ │ └── routeTree.gen.ts
│ └── config/
│ └── env.ts
│
├── assets/
│ ├── images/
│ ├── icons/
│ └── fonts/
│
├── components/
│ ├── ui/ # shadcn/ui components
│ ├── shared/
│ │ ├── page-header.tsx
│ │ ├── loading.tsx
│ │ ├── error-state.tsx
│ │ ├── empty-state.tsx
│ │ └── confirm-dialog.tsx
│ └── layouts/
│ ├── app-layout.tsx
│ ├── auth-layout.tsx
│ └── dashboard-layout.tsx
│
├── features/
│ ├── auth/
│ │ ├── api/
│ │ ├── components/
│ │ ├── hooks/
│ │ ├── schemas/
│ │ ├── types/
│ │ └── index.ts
│ │
│ ├── dashboard/
│ │ ├── api/
│ │ ├── components/
│ │ ├── hooks/
│ │ ├── types/
│ │ └── index.ts
│ │
│ └── users/
│ ├── api/
│ ├── components/
│ ├── hooks/
│ ├── schemas/
│ ├── types/
│ └── index.ts
│
├── hooks/
│ └── use-mobile.ts
│
├── lib/
│ ├── axios.ts
│ ├── query-client.ts
│ ├── utils.ts
│ └── constants.ts
│
├── services/
│ └── api/
│ └── endpoints.ts
│
├── types/
│ ├── api.ts
│ └── common.ts
│
├── routes/
│ ├── \_\_root.tsx
│ ├── index.tsx
│ ├── login.tsx
│ └── dashboard/
│ └── index.tsx
│
├── styles/
│ └── globals.css
│
└── main.tsx

# 4. Architecture Rules

Follow these architectural principles:

- Use feature-based architecture.
- Keep components small and reusable.
- Separate business logic from UI components.
- Keep API requests inside feature-specific API modules.
- Keep validation schemas inside feature-specific schemas.
- Keep TypeScript types close to their features.
- Use barrel exports only when they improve clarity.
- Avoid unnecessary abstractions.
- Avoid duplicated logic.
- Avoid oversized components.
- Use absolute imports with `@/`.
- Do not put all application logic inside `App.tsx`.
- Avoid circular dependencies.
- Use lazy loading for appropriate routes.

# 5. Axios Configuration

Create a centralized Axios instance at `src/lib/axios.ts`.

Requirements:

- Read the API base URL from environment variables.
- Configure request and response interceptors.
- Support authentication headers.
- Handle common HTTP errors consistently.
- Support request cancellation using AbortSignal.
- Handle 401, 403, 404, 422, and 500 errors.
- Never hardcode API URLs.
- Do not expose sensitive secrets in frontend environment variables.

# 6. TanStack Query

Configure TanStack Query with a centralized QueryClient.

Requirements:

- Configure sensible staleTime and gcTime defaults.
- Configure retry behavior.
- Use query keys consistently.
- Create reusable query key factories.
- Use useQuery for fetching data.
- Use useMutation for create, update, and delete operations.
- Invalidate relevant queries after successful mutations.
- Support pagination and search.
- Support optimistic updates when appropriate.
- Handle loading, error, and empty states.
- Avoid unnecessary API requests.

# 7. TanStack Router

Configure TanStack Router with:

- File-based routing.
- Type-safe route parameters.
- Search parameter validation.
- Root route.
- Authentication layouts.
- Dashboard layouts.
- Protected routes.
- Route-level error handling.
- Not-found page.
- Lazy-loaded routes where appropriate.

Use router context for authentication and other shared route dependencies.

# 8. React Hook Form + Zod

Create a reusable form architecture.

Requirements:

- Use React Hook Form.
- Use Zod for validation.
- Use zodResolver.
- Keep validation schemas separate from UI components.
- Infer TypeScript types using z.infer.
- Build reusable form field components.
- Integrate with shadcn/ui Form, Input, Select, Checkbox, and Textarea.
- Display validation errors correctly.
- Support default values and form reset.
- Handle API validation errors.
- Prevent duplicate form submissions.
- Use correct validation for create and update forms.

# 9. shadcn/ui Component System

Initialize shadcn/ui and configure a consistent design system.

Use components such as:

- Button
- Input
- Label
- Card
- Dialog
- Alert Dialog
- Dropdown Menu
- Select
- Checkbox
- Switch
- Table
- Tabs
- Sheet
- Popover
- Calendar
- Form
- Skeleton
- Badge
- Tooltip
- Sonner

Requirements:

- Use semantic HTML.
- Follow accessibility best practices.
- Keep components reusable.
- Use consistent spacing and typography.
- Support light and dark modes.
- Use Tailwind CSS for styling.
- Avoid unnecessary custom CSS.

# 10. Environment Configuration

Create `.env.example`:

VITE_API_BASE_URL=http://localhost:3000/api

Create a centralized environment configuration module that validates required environment variables using Zod.

# 11. Example Features

Build an example application with:

**Authentication**

- Login page
- Register page
- Logout functionality
- Protected routes
- Authentication state management

**Dashboard**

- Dashboard overview
- Statistics cards
- Recent activity
- Responsive sidebar

**Users Management**

- Users listing
- Search and filtering
- Pagination
- Create user
- Edit user
- Delete user
- User detail page

Use mock API data or a clearly documented example API so the project can run immediately.

# 12. Code Quality

Follow these rules:

- TypeScript strict mode.
- Avoid `any`.
- Prefer explicit types.
- Use functional components.
- Use custom hooks for reusable logic.
- Keep code readable and maintainable.
- Handle all API errors.
- Avoid unnecessary useEffect.
- Avoid unnecessary global state.
- Use TanStack Query for server state.
- Use React state for local UI state.
- Add comments only when necessary.
- Follow React best practices.

# 13. Development Workflow

Implement the project in the following order:

1. Initialize the Vite React TypeScript project.
2. Install and configure all dependencies.
3. Configure Tailwind CSS and shadcn/ui.
4. Configure TypeScript aliases.
5. Create the folder structure.
6. Configure Axios.
7. Configure TanStack Query.
8. Configure TanStack Router.
9. Configure application providers.
10. Create reusable shared components.
11. Implement authentication.
12. Implement dashboard.
13. Implement users CRUD.
14. Add form validation with Zod.
15. Add loading, error, and empty states.
16. Verify responsive layouts.
17. Run TypeScript checks, linting, and production build.

# 14. Expected Deliverables

Provide:

1. Complete project folder structure.
2. Installation commands.
3. Dependency configuration.
4. All required configuration files.
5. Complete implementation of core architecture.
6. Working example features.
7. Example API integration.
8. Example forms with validation.
9. Example protected routes.
10. README with setup and development instructions.

# Important Instructions

- Do not just explain the architecture. Actually create the files and implement the code.
- Do not skip configuration files.
- Do not provide incomplete or pseudo-code implementations.
- Use current stable APIs and compatible package versions.
- Ensure all imports and file paths are correct.
- Ensure the project runs without errors.
- Run type checking, linting, and production build.
- Fix errors before considering the task complete.
- Prioritize clean architecture, scalability, developer experience, and maintainability.

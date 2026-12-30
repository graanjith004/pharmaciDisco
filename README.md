# pharmaciDisco

A pharmacy retail SaaS front end with four workspaces behind one login.

| Role | Lands on | Can do |
|---|---|---|
| Admin | Dashboard | Create, edit and deactivate tenants, manage stores, read audit logs |
| Tenant (pharmacy owner) | Overview | Manage their own stores, staff and products, see sales |
| Staff (`user` in the API) | Sell | Make sales, update stock, see their own sales |
| Customer (`customer`) | MediCart store | Browse by category, search by brand or salt, sort and filter, check stock and add to cart, subscribe and save, upload a prescription, save a profile with photo, place an order |

Tenants create customer accounts on their **Customers** page, the same way they add staff.

## Run it

```bash
npm install
npm run dev
```

It starts on a built-in demo backend, so there is no server to run and nothing to pay for.
Demo accounts: `admin@retail.test`, `tenant@retail.test`, `user@retail.test`, `customer@retail.test`. Password: `demo1234`.
In the store, pincodes starting with 5 or 6 get delivery (600xxx the same day).

To see live updates, open two tabs and sign in with a different role in each. A sale in the staff tab reaches the admin's audit log within 5 seconds.

`npm test` runs the demo backend's permission tests. `npm run build` type-checks and builds to `dist/`, which any static host can serve.

## Connect the real API

1. Copy `.env.example` to `.env` and set `VITE_API_URL`.
2. Build the endpoints in [docs/API.md](docs/API.md).

No screen changes. The demo backend is left out of that build. If your API uses different paths or field names, map them in `src/api/api.ts`.

**The API must check the role and tenant on every request.** The route guards here only choose which screens to show.

## Where things are

```
src/api/         Every endpoint, in one RTK Query file, and the shared types
src/store/       Redux slices: session, ui, cart
src/hooks/       useLive, useListState, useNotify, useDebounced, useSlashFocus
src/components/  Reusable UI. ResourceTable and FormDrawer build most screens
src/features/    admin, tenant, staff, customer (the MediCart store), plus shared pieces
src/app/         Routes, role guard, menus, page shell
src/mock/        Demo backend
```

To add a screen: add the endpoint in `src/api/api.ts`, a column list and a `ResourceTable` in the role's `routes.tsx`, and a menu item in `src/app/nav.ts`.

## How it stays fast

- Each role's screens are a separate download.
- Lists are paged by the server, and search waits until typing pauses.
- A poll that returns the same data re-renders no table rows. Polling stops when the tab is hidden.
- Changing a tenant's status shows at once and rolls back if the API refuses.

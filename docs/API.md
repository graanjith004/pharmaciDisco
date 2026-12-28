# API contract

JSON over HTTPS. The front end calls these paths under `VITE_API_URL`. `src/mock/server.ts` is a working reference for every rule here, and `src/api/types.ts` has the exact shapes.

## Basics

- **Auth:** `Authorization: Bearer <token>` on every request except login.
- **CORS:** allow the site's origin, the `Authorization` and `Content-Type` headers, and `GET, POST, PATCH, DELETE`.
- **Errors:** a matching status code and `{ "message": "Text shown to the person" }`.
- **401** signs the person out. Use it only for a missing, expired or revoked session, or a deactivated account. A wrong password is `400`.
- **403** wrong role. **404** not found, or belongs to another tenant. **409** conflict. **422** invalid input.
- **`updatedAt`** (ISO 8601) is on every record and must change with every edit. The table highlights a row when it changes.
- **Prices** are rupees.

## Lists

Every list takes `?search=&status=&page=1&pageSize=8` (up to 100) and returns:

```json
{ "items": [], "total": 12, "page": 1, "pageSize": 8 }
```

`status` is `Active` or `Inactive`, or `Low` for products at or below their reorder level.

## Endpoints

| Method and path | Role | Body | Returns |
|---|---|---|---|
| POST `/auth/login` | anyone | `email, password` | `{ token, user }` |
| PATCH `/me` | all | `name` | User |
| GET `/admin/stats` | admin | | `tenants, stores, inactive` |
| GET `/tenant/stats` | tenant | | `stores, staff, lowStock, revenueToday, week[7] { date, total }` |
| GET `/user/stats` | user | | `salesToday, revenueToday, lowStock` |
| GET `/tenants` | admin | | list of Tenant |
| POST `/tenants` | admin | `business, region, ownerEmail, stores, status` | Tenant |
| PATCH `/tenants/:id` | admin | any of `business, region, status` | Tenant |
| GET `/stores` | admin, tenant | | list of Store |
| POST `/stores` | tenant | `name, city` | Store |
| PATCH `/stores/:id` | admin, tenant | any of `name, city, status` | Store |
| GET `/users` | tenant | | list of their staff |
| POST `/users` | tenant | `name, email, storeId` | User |
| PATCH `/users/:id` | tenant | any of `name, storeId, status` | User |
| GET `/products` | tenant, user | | list of Product |
| POST `/products` | tenant | `name, category, price, stock, reorderAt, storeId` | Product |
| PATCH `/products/:id` | tenant, user | tenant: any field; user: `stock` only | Product |
| DELETE `/products/:id` | tenant | | `null` |
| GET `/sales` | user | | list of their own sales |
| POST `/sales` | user | `lines: [{ productId, qty }]` | Sale |
| GET `/audit-logs` | admin, tenant | | list of AuditLog, newest first |

## Rules the server owns

1. Work out the tenant and store from the token. Never trust them from the request.
2. Tenants see only their own data. Staff see only their own store.
3. Deactivating a tenant ends the sessions of its owner and staff and blocks sign-in.
4. Creating a tenant also creates its owner's account and its stores. Creating a tenant or staff member needs a way to set their first password, such as an emailed invite. The front end has no screen for that yet.
5. A sale takes prices from the database, checks stock and reduces it in one transaction. Too little stock is `409`. An inactive store is `403`.
6. Write an audit log for every login, create, update, delete and sale.

## Live updates

The front end polls the visible screen every 5 seconds while its tab is in view. Plain CRUD endpoints are enough, with no WebSocket server to pay for.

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
| PATCH `/me` | all, customer too | `name` | User |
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
| GET `/customers` | tenant | | list of their customers |
| POST `/customers` | tenant | `name, email` | User with role `customer` |
| PATCH `/customers/:id` | tenant | any of `name, status` | User |
| GET `/products` | tenant, user | | list of Product |
| POST `/products` | tenant | `name, category, price, stock, reorderAt, storeId` | Product |
| PATCH `/products/:id` | tenant, user | tenant: any field; user: `stock` only | Product |
| DELETE `/products/:id` | tenant | | `null` |
| GET `/sales` | user | | list of their own sales |
| POST `/sales` | user | `lines: [{ productId, qty }]` | Sale |
| GET `/audit-logs` | admin, tenant | | list of AuditLog, newest first |

## Customer store

Role `customer` only. The shapes are in `src/features/customer/types.ts`, and `src/features/customer/mock.ts` is a working reference.

| Method and path | Body or query | Returns |
|---|---|---|
| GET `/shop/categories` | | `[{ id, name, icon, count }]` |
| GET `/shop/products` | `category, q, sort (relevance, popular, price_asc, price_desc, discount, name), minPrice, maxPrice, minDiscount, inStock=true, rx=yes or no, form, brand (comma lists), page, limit` | `{ items, page, total, hasMore, facets: { forms, brands, priceMax } }` |
| GET `/shop/products/suggest` | `q, limit` | `[{ id, name, strength, salt, form, price, mrp, photo, rxRequired, inStock }]` |
| GET `/shop/products/:id` | | ShopProduct |
| POST `/shop/availability` | `productId, qty, pincode` | `{ available, availableQty, deliverable (true, false or null), eta, message }` |
| POST `/shop/prescriptions` | multipart `file` (JPG, PNG or PDF, up to 5 MB) | `{ prescriptionId, fileName, status }` |
| GET `/shop/profile` | | ShopProfile or `null` |
| PUT `/shop/profile` | multipart `name, email, dob, gender, address, city, pincode`, optional `photo` (JPEG) | ShopProfile with `photoUrl` |
| POST `/shop/orders` | `items: [{ productId, qty, subscribe }], pincode, prescriptionIds` | `{ orderId, status (confirmed or awaiting_pharmacist), ... }` |

Rules for the store:

1. Never return Schedule X medicines. Schedule H and H1 set `rxRequired`.
2. Search matches the brand name and the salt (composition), so "paracetamol" finds every brand that contains it.
3. At order time, re-check price, stock and delivery, and refuse an order with a prescription medicine and no prescription (`422`). A pharmacist reviews the prescription before dispatch.
4. Prescriptions and profiles are health and personal data: store them privately and only for that customer.

## Rules the server owns

1. Work out the tenant and store from the token. Never trust them from the request.
2. Tenants see only their own data. Staff see only their own store.
3. Deactivating a tenant ends the sessions of its owner and staff and blocks sign-in.
4. Creating a tenant also creates its owner's account and its stores. Creating a tenant or staff member needs a way to set their first password, such as an emailed invite. The front end has no screen for that yet.
5. A sale takes prices from the database, checks stock and reduces it in one transaction. Too little stock is `409`. An inactive store is `403`.
6. Write an audit log for every login, create, update, delete and sale.

## Live updates

The front end polls the visible screen every 5 seconds while its tab is in view. Plain CRUD endpoints are enough, with no WebSocket server to pay for.

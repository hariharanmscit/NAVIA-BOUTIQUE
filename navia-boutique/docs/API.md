# API reference

All API paths below are relative to `http://localhost:5000/api`.

## Authentication
- `POST /auth/register` — JSON `{ "fullName": "...", "email": "...", "password": "at-least-8-chars" }`; returns `{ "token": "...", "profile": {...} }`.
- `POST /auth/login` — JSON `{ "email": "...", "password": "..." }`; returns the same token/profile shape.
- Send the token on protected requests using `Authorization: Bearer <token>`.

## Store
- `GET /products` — public catalogue (active products). Query params, all optional:
  `category` (slug), `categoryId`, `q` (searches name, description, SKU, tags, colour, fabric), `minPrice`, `maxPrice`,
  `inStock=true`, `featured=true`, `onSale=true`, `page`, `size` (default 12, max 100), `sort` (e.g. `price,asc`, `createdAt,desc`, `name,asc`).
- `GET /products/{id}`, `GET /products/slug/{slug}`, `GET /products/{id}/related?limit=4`.
- `GET /categories` — categories ordered by `displayOrder`, each with `productCount`.
- `POST /cart/items` — `{ "productId", "quantity", "size"? }` (size is validated against the product's sizes).
- `POST /orders/checkout` — `{ "shippingAddress", "paymentMethod": "cod" | "upi" | "card" }`. COD orders start as `pending`, others as `paid`.
- `POST /orders/{id}/cancel` — customer cancels own order while `pending`/`paid`/`processing`; stock is returned.
- `/cart/**`, `/orders/**`, `/profile/**` — authenticated customer APIs.
- `/admin/**` — administrator-only APIs:
  - `GET /admin/dashboard` — KPIs, orders by status, recent orders, low-stock items, category counts.
  - `GET /admin/products?status=all|active|inactive|featured|low-stock&q=&categoryId=&page=&size=&sort=` — includes hidden products.
  - `PATCH /admin/products/{id}/flags` — `{ "isActive"?: bool, "isFeatured"?: bool }`.
  - `PATCH /admin/products/{id}/stock` — `{ "stockQuantity": 12 }`.
  - `GET /admin/orders?status=` and `PUT /admin/orders/{id}/status` — cancelling returns stock; cancelled orders cannot be reopened.
- `DELETE /products/{id}` — deletes the product, or archives it (hides it) when it appears in past orders so order history stays intact. Returns `{ deleted, archived, message }`.
- `DELETE /categories/{id}` — products in the category are kept as uncategorised.
- Product create/update accept `originalPrice` (MRP), `galleryUrls[]`, `sizes[]`, `color`, `fabric`, `tags[]`, `isFeatured`. A blank `slug` is generated from the name; duplicate slugs get a numeric suffix; duplicate SKUs are rejected.
- Product/category create, update, delete and `/products/upload-image` are administrator-only.

Passwords are BCrypt-hashed. The server obtains the user's role from the MySQL `profiles` table, not from client input or JWT claims.

# Navia Boutique

Full-stack boutique store — **React + Vite** storefront and admin panel, **Spring Boot** API, **MySQL** database.

![Navia Boutique](frontend/public/logo-full.svg)

## What's included
- **Storefront**: home page with hero, category rail, bestsellers, new arrivals and sale band; shop page with category/price/stock/sale filters, search, sorting and pagination; product page with gallery, size selection, quantity, wishlist, related products; bag, checkout (COD / UPI / card), order tracking timeline and customer order cancellation; account page and wishlist.
- **Admin panel** (`/admin`): dashboard (revenue, orders by status, low-stock list, category breakdown), product manager with search/filters, inline stock editing, visibility and bestseller toggles, and a full **Add / Edit product drawer** (drag-and-drop image upload, multiple photos with cover selection, auto slug, SKU generator, MRP + discount preview, size presets, colour swatches, tags, live product-card preview and a listing-quality checklist). Category and order management included.
- **Sample catalogue**: 11 categories and 64 products (sarees, kurtis, lehengas, anarkalis, dresses, tops, bottoms, dupattas, bags, jewellery, footwear) with illustrated product images in `frontend/public/catalog/`. Loaded automatically on first start.

## Default admin login (local only)
On first start the backend creates an admin account if it does not exist:

| Email | Password |
|---|---|
| `admin@naviaboutique.com` | `Navia@Admin2026` |

Change it with the `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` environment variables **before the first start**, or change the password afterwards. Set `APP_SEED_ENABLED=false` to skip sample data and the admin account.

## Stack
- Frontend: React 18, Vite, React Router, Axios
- Backend: Java 17+, Spring Boot 3.3.4, Spring Data JPA
- Database: MySQL 8+
- Authentication: Local email/password registration, BCrypt password hashes, locally signed JWT bearer tokens
- Product images: Local `backend/uploads` directory served from `/uploads/**`

## Requirements
- JDK 17 or newer
- Maven 3.8+
- MySQL Server 8+
- Node.js 18+

## Setup

### 1. Create the database
In MySQL Workbench run:
```sql
CREATE DATABASE boutique_db;
```
The application also uses `createDatabaseIfNotExist=true` in the JDBC URL, but creating it manually is recommended.

### 2. Configure backend
Edit `backend/src/main/resources/application.properties`, or set environment variables:
- `DB_URL` (default points to `localhost:3306/boutique_db`)
- `DB_USERNAME` (default `root`)
- `DB_PASSWORD` (your local MySQL password)
- `APP_JWT_SECRET` (private random string of at least 32 characters)
- `FRONTEND_URL` (default `http://localhost:5173`)

Never commit real database passwords or JWT secrets. Do not paste them into chat.

From the `backend` directory:
```bash
mvn spring-boot:run
```
Backend URL: `http://localhost:5000`.

Hibernate uses `ddl-auto=update` to create/update entity tables. Back up data before schema changes.

### 3. Configure and run frontend
From the `frontend` directory:
```bash
npm install
npm run dev
```
Open the URL printed by Vite (normally `http://localhost:5173`). Sign in with the admin account above and open **Admin** from the user menu.

If needed, copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:5000/api`.

## Authentication
- Register at `/register`; password must be at least 8 characters.
- Login at `/login`.
- Passwords are stored as BCrypt hashes.
- The API returns a JWT; the frontend stores it in browser localStorage and sends it as `Authorization: Bearer <token>`.
- Email-based password reset is not configured in local-only mode. Contact an administrator for manual reset.
- New users receive the `customer` role. To promote a user to admin, update their row in MySQL:
```sql
UPDATE profiles SET role = 'admin' WHERE email = 'admin@example.com';
```
Only do this directly in your local trusted database.

## Main API
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/products`
- `GET /api/categories`
- Authenticated: `/api/profile/**`, `/api/cart/**`, `/api/orders/**`
- Admin: `/api/admin/**`, product/category mutations and image upload

See `docs/API.md` and `docs/DB_SCHEMA.md`.

## Local limitations
- No Supabase services are used.
- Email delivery and self-service password reset are not configured.
- Product image uploads are stored on the backend machine; production deployment should use durable object storage.
- The JWT secret must be private and stable between restarts. Changing it invalidates existing login tokens.

# Database schema

The Spring Data JPA entities are stored in the local MySQL database `boutique_db`. Hibernate `ddl-auto=update` creates or updates the tables from entities.

Core tables include:
- `profiles`: local user UUID, unique email, BCrypt `password_hash`, full name, contact details and role.
- `categories`: product categories.
- `products`: catalog information, price, MRP (`original_price`), stock, sizes, colour, fabric, tags, gallery images, active and featured flags.
- `categories` also store an `image_url` and `display_order`.
- `carts` and `cart_items`: each customer's cart, quantities and the selected size.
- `orders` and `order_items`: checkout records and purchased item snapshots.

New registrations always receive the `customer` role. Assign `admin` only through a trusted database administrator action.

New columns are added automatically by Hibernate `ddl-auto=update` on the next start; existing rows are kept. `created_at` / `updated_at` are now filled by Hibernate.

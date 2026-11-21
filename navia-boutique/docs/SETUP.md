# Local setup

1. Install JDK 17+, Maven, Node.js 18+ and MySQL 8+.
2. Create the database using `CREATE DATABASE boutique_db;`.
3. Configure `DB_USERNAME`, `DB_PASSWORD`, `DB_URL`, and a private `APP_JWT_SECRET` (32+ characters) in `backend/src/main/resources/application.properties` or your environment.
4. Start backend from `backend`: `mvn spring-boot:run`.
5. Start frontend from `frontend`: `npm install` then `npm run dev`.
6. Register a user in the UI. Promote an administrator in MySQL with `UPDATE profiles SET role='admin' WHERE email='you@example.com';`, then sign out and sign in again.

The backend listens on port 5000 and frontend normally listens on port 5173. The frontend API URL is configurable using `VITE_API_URL`.

Do not commit credentials. Email-based password reset is intentionally unavailable in local-only mode.

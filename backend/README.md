# SellKaro Backend

CommonJS Express + Prisma + PostgreSQL 19 backend for SellKaro.

## Phase 1 Setup

1. Copy `.env.example` to `.env` and update `DATABASE_URL` with your local PostgreSQL password.
2. Install dependencies:
   ```cmd
   npm.cmd install
   ```
3. Validate, generate Prisma Client, and run initial migration:
   ```cmd
   npx prisma validate
   npx prisma generate
   npx prisma migrate dev --name init
   ```
4. Start the server:
   ```cmd
   npm.cmd run dev
   ```

## Phase 1 Health Endpoints

- `GET /health`
- `GET /api/health`

## Backend Progress Status

- **Phase 1 (Backend Initialization & Database Connectivity):** Completed & Approved (`20261211191912_init`)
- **Phase 2 (User Authentication):** Completed & Approved (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`, JWT + `UserRole` RBAC)
- **Phase 3 (Marketplace & Listings):** Completed & Approved (`20261211193003_add_marketplace_models`, `/api/listings`, `/api/products/:id`, `/api/services`, 20/20 tests passing)
- **Phase 4 (AI Integration, Reports & Verification):** Pending AI-service API contract from the AI team

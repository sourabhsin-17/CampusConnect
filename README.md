# CampusConnect — Complete College Event Management Platform

CampusConnect is a full-stack college event management platform built with React, TypeScript, Tailwind CSS, Express.js, and Prisma ORM. It connects **Students**, **Organizers**, and **Campus Administrators** in one role-based system covering event approvals, capacity-protected registrations, cryptographic QR ticketing, attendance verification, and downloadable PDF certificates.

---

## Key Capabilities

- **Public Portal & Discovery**: SaaS-grade landing page backed by live database metrics, event catalog with search, category/format/date/availability filters, sorting, pagination, and public certificate verification.
- **Role-Based Authentication**: JWT + `bcryptjs` password hashing, `HttpOnly` session hydration + in-memory `Authorization: Bearer` tokens, auth rate limiting, and a documented local development password reset workflow.
- **Student Workspace**: Dashboard KPIs, transaction-safe registration & cancellation, printable/downloadable QR tickets, participation history, in-app notifications, and downloadable PDF certificates.
- **Organizer Workspace**: Event creation & editing with poster image upload (JPEG/PNG/WebP), approval submission, participant roster filtering, CSV export, live camera/image/code QR check-in scanner, manual attendance marking, participant announcements, and Recharts analytics.
- **Administrator Workspace**: User search/role management/activation, event approval queue (Approve / Reject with reason / Request Changes, preventing self-approval), category management, platform analytics, activity audit logs, platform settings, and CSV reports.

---

## Sample Login Credentials (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `alex.rivera@campus.edu` | `Student@123` |
| **Organizer** | `elena.vance@campus.edu` | `Organizer@123` |
| **Administrator** | `admin@campusconnect.edu` | `Admin@123` |

*(Additional seeded accounts: `maya.patel@campus.edu` / `Student@123`, `jordan.chen@campus.edu` / `Student@123`, `marcus.thorne@campus.edu` / `Organizer@123`.)*

---

## Local Development Setup (Ready Out of the Box)

Because local sandboxes may not run an external PostgreSQL daemon, the repository defaults to **Prisma ORM with SQLite (`file:./dev.db`)** for immediate zero-config execution, while including `prisma/schema.postgresql.prisma` for PostgreSQL production deployments.

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default `.env` values for local SQLite development:
```env
DATABASE_URL="file:./dev.db"
NODE_ENV="development"
PORT="3000"
```
*(In production, set strong random strings for `JWT_SECRET` and `QR_HMAC_SECRET`. In local development, the server generates ephemeral in-memory cryptographic secrets automatically if omitted.)*

### 3. Generate Prisma Client & Run Database Migrations
```bash
npm run db:generate
npm run db:migrate
```

### 4. Seed Sample Data
```bash
npm run db:seed
```

### 5. Start the Full-Stack Server (Backend + Frontend Vite Middleware)
```bash
npm run dev
```
Open `http://localhost:3000`. Express serves all `/api/*` endpoints and mounts Vite's development server on the same port.

---

## Switching to PostgreSQL (Production / External DB)

1. Provision a PostgreSQL database (e.g., local Postgres, Cloud SQL, Neon, or RDS).
2. Copy the PostgreSQL Prisma schema into place:
   ```bash
   cp prisma/schema.postgresql.prisma prisma/schema.prisma
   ```
3. Set `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/campusconnect?schema=public"
   ```
4. Run migrations, generate client, and seed:
   ```bash
   npx prisma migrate deploy
   npm run db:generate
   npm run db:seed
   ```

---

## Running Tests & Type Checks

- **Automated API & Security Integration Tests (Vitest + Supertest):**
  ```bash
  npm test
  ```
- **TypeScript Type Check (Frontend & Backend):**
  ```bash
  npm run lint
  ```

---

## Production Build & Deployment

1. Build the optimized React + Vite frontend bundle into `dist/`:
   ```bash
   npm run build
   ```
2. Start the production Express server (serves `/api/*` and static `dist/`):
   ```bash
   npm start
   ```
3. Ensure `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `QR_HMAC_SECRET`, and `APP_URL` are configured in your hosting environment's secret manager.

---

## Project Structure

- `server.ts` — Express + Vite/static entry point on port `3000`
- `server/app.ts` — Express application factory, CORS, uploads, API route mounting
- `server/routes/` — Modular REST API route handlers (`auth`, `users`, `categories`, `events`, `registrations`, `tickets`, `attendance`, `certificates`, `notifications`, `announcements`, `student`, `organizer`, `admin`, `reports`)
- `server/middleware/` — JWT auth, RBAC, rate limiting, Multer upload validation, centralized error handler
- `server/services/` — PDFKit certificate generator, notification delivery service
- `server/validation/` — Zod request validation schemas
- `prisma/` — Database schema (`schema.prisma`, `schema.postgresql.prisma`), SQL migrations, and `seed.ts`
- `src/` — React + TypeScript frontend (`pages/`, `components/`, `context/`, `lib/`, `types/`)
- `tests/` — Vitest + Supertest end-to-end API tests
- `docs/API.md` — Full REST API reference

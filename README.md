<div align="center">

# CampusConnect

**Centralized College Event Management Platform for Students, Organizers, and Campus Administrators**

[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Full--Stack-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21-0F172A?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.11-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-Vitest_%2B_Supertest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

[Features](#role-based-features) · [Architecture](#architecture--event-lifecycle) · [Quick Start](#getting-started-local-development) · [Demo Credentials](#sample-login-credentials) · [API Reference](docs/API.md) · [PostgreSQL Guide](#switching-to-postgresql-production)

<br />

<img src="src/assets/images/hero_campus_quad_1795674670263.jpg" alt="CampusConnect university courtyard preview" width="880" />

</div>

---

## Overview

**CampusConnect** is a full-stack university event management platform built with **React**, **TypeScript**, **Tailwind CSS**, **Express.js**, and **Prisma ORM**. It unifies the entire campus programming workflow into three dedicated, role-protected workspaces:

- **Students** discover approved events, register with transaction-safe seat limits, access scannable digital QR tickets, receive live organizer updates, and download verified PDF participation certificates.
- **Organizers** create and edit event proposals with custom poster uploads, submit events for administrative review, scan QR tickets (via webcam, image upload, or ticket code), export participant rosters as CSV, broadcast announcements, and monitor registration analytics.
- **Administrators** review and approve/reject event submissions, manage user accounts and roles, configure event categories and platform settings, inspect audit activity logs, and export platform-wide CSV reports.

---

## Table of Contents

- [Role-Based Features](#role-based-features)
- [Architecture & Event Lifecycle](#architecture--event-lifecycle)
- [Technology Stack](#technology-stack)
- [Database Schema](#database-schema)
- [Security & Data Integrity](#security--data-integrity)
- [Getting Started (Local Development)](#getting-started-local-development)
- [Sample Login Credentials](#sample-login-credentials)
- [Switching to PostgreSQL (Production)](#switching-to-postgresql-production)
- [API Overview](#api-overview)
- [Available Scripts & Automated Tests](#available-scripts--automated-tests)
- [Production Build & Deployment](#production-build--deployment)
- [Project Structure](#project-structure)

---

## Role-Based Features

### Public Portal & Event Discovery
- **Landing Page (`/`)**: Displays live database metrics (published events, active student accounts, confirmed registrations, and issued certificates), featured upcoming events, category navigation, workflow breakdown, FAQ, and clearly labeled sample stories.
- **Intelligent Events Directory (`/events`)**: Semantic synonym search across title, description, tags, and venue with filters for category, event format (`Workshop`, `Hackathon`, `Seminar`, `Career Forum`, `Cultural`, `Sports`, `Other`), delivery mode (`In-Person`, `Online`, `Hybrid`), department, location, pricing (`Free` / `Paid`), eligibility, date range, seat/waitlist availability, and sorting (`Upcoming`, `Recommended`, `Most Popular`, `Newest`).
- **AI Campus Assistant (`/assistant`)**: Natural-language conversational assistant grounded strictly in live CampusConnect event data (powered server-side via `@google/genai` `gemini-4-hydrogen`), with automatic keyword/semantic catalog fallback when `GEMINI_API_KEY` is unavailable.
- **Event Details (`/events/:id`)**: Shows agenda, delivery mode, pricing, tags, eligibility, organizer details, seat capacity progress, pre-registration schedule clash warnings, transaction-safe waitlist join/leave controls, similar event suggestions, and announcements.
- **Public Certificate Verification (`/usn` & `/verify-certificate`)**: Instant lookup by unique `CERT-YYYY-...` code to verify recipient, event, check-in timestamp, and issue date.

### Student Workspace (`/student`)
- **Dashboard**: Real-time KPIs (`Total Registrations`, `Waitlisted Count`, `Timetable Clashes`, `Attended Events`, `Certificates Earned`), upcoming registered events, notifications, and personalized recommendations with explicit reason labels.
- **Smart Timetable (`/student/timetable`)**: Chronological schedule across confirmed and waitlisted events, automatic time-overlap clash detection, 14-day approaching registration deadlines, and full-schedule `.ics` calendar export.
- **Registrations & History (`/student/registrations`)**: View upcoming, waitlisted, past, and cancelled registrations with automatic FIFO waitlist promotion when confirmed seats open.
- **Digital QR Tickets (`/student/tickets`)**: Unique ticket code (`CC-XXXX-XXXX`) and QR pass generated for every confirmed seat, with download-as-PNG and print views.
- **Certificates (`/student/certificates`)**: View and download landscape A4 PDF certificates (`pdfkit`) unlocked strictly after verified attendance.

### Organizer Workspace (`/organizer`)
- **Dashboard & Analytics**: Live KPIs (`Total Events`, `Registrations`, `Verified Check-Ins`, `Attendance Rate`), 14-day registration trend chart, and event popularity vs. attendance bar chart (`recharts`).
- **Event Builder (`/organizer/events/new`, `/organizer/events/:id/edit`)**: React Hook Form + Zod validation, delivery mode, department, tags, free/paid pricing, waitlist toggle, poster upload (`JPEG`, `PNG`, `WebP` up to 5 MB), and an **AI Event Copy Assistant** (`Suggest Title & Category`, `Draft Description`).
- **Participant Roster & Check-In (`/organizer/events/:id/participants`)**: Search and filter registrants (including `Waitlisted`), export roster CSVs, use AI to draft announcements or summarize turnout, mark manual attendance, or launch the **QR Scanner Modal**.

### Administrator Workspace (`/admin`)
- **Dashboard**: Platform-wide user/event/registration totals, 6-month user & event growth chart, category popularity breakdown, and recent activity feed.
- **Approval Queue (`/admin/approvals`)**: Review pending events to `Approve & Publish`, `Request Changes`, or `Reject` with mandatory feedback, backed by full approval history and strict self-approval prevention.
- **User Management (`/admin/users`)**: Search users, filter by role (`STUDENT`, `ORGANIZER`, `ADMIN`), change roles, and activate or deactivate accounts (with self-protection guards).
- **Category & Platform Settings (`/admin/categories`, `/admin/settings`)**: Add/edit/delete unused categories and configure persistent institution settings.
- **Reports & Audit Logs (`/admin/reports`, `/admin/logs`)**: Paginated audit trail (`ActivityLog`) and one-click CSV exports for `users`, `events`, `registrations`, and `attendance`.

### Shared Account Pages
- **Authentication (`/login`, `/register`, `/forgot-password`, `/reset-password`)**: Role-scoped sign-up (`Student` / `Organizer`), quick-fill demo login helpers, and password recovery.
- **Profile, Notifications & Settings (`/profile`, `/notifications`, `/settings`)**: Role-specific profile editing (`StudentProfile` / `OrganizerProfile`), unread notification inbox with mark-read controls, notification preferences, and password updates.

---

## Architecture & Event Lifecycle

CampusConnect runs as a unified Node.js + Express server (`server.ts`) that mounts all `/api/*` endpoints and serves the Vite React SPA (via Vite middleware in development and static `dist/` assets in production).

```mermaid
flowchart LR
  Org["Organizer"] -->|"Create Draft & Upload Poster"| Pending["Pending Admin Approval"]
  Pending -->|"Admin Approves"| Live["Published Event"]
  Pending -->|"Changes Requested / Rejected"| Org
  Live -->|"Student Registers (Tx Capacity Check)"| Ticket["Digital QR Ticket (CC1 HMAC)"]
  Ticket -->|"QR Scan / Manual Check-In"| Att["Verified Attendance"]
  Att -->|"Auto-Issued Once"| Cert["Downloadable PDF Certificate"]
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router DOM 7, Lucide Icons, Motion |
| **Forms & Charts** | React Hook Form, `@hookform/resolvers`, Zod, Recharts |
| **QR & Media** | `jsqr` (client webcam/image QR decoding), `qrcode` (server QR generation), `multer` (poster uploads) |
| **Backend** | Node.js, Express.js 4, `tsx`, `pdfkit` (A4 PDF certificates), `cors`, `dotenv` |
| **Database & ORM** | Prisma ORM (`6.11.1`), SQLite (`file:./dev.db` local default) & PostgreSQL (`prisma/schema.postgresql.prisma`) |
| **Auth & Security** | `jsonwebtoken`, `bcryptjs`, `express-rate-limit`, Node `crypto` (HMAC-SHA256 & SHA-256) |
| **Testing** | Vitest 5, Supertest 7 |

---

## Database Schema

Defined in [`prisma/schema.prisma`](prisma/schema.prisma) (SQLite local development) and [`prisma/schema.postgresql.prisma`](prisma/schema.postgresql.prisma) (PostgreSQL production target) across **14 relational models**:

- **Accounts & Profiles**: `User`, `StudentProfile`, `OrganizerProfile`
- **Events & Taxonomy**: `EventCategory`, `Event`, `EventApproval`
- **Participation & Credentials**: `Registration`, `Ticket`, `Attendance`, `Certificate`
- **Communication & Governance**: `Notification`, `Announcement`, `ActivityLog`, `PlatformSetting`

Key database constraints include unique `(eventId, studentId)` constraints on `Registration`, `Attendance`, and `Certificate`, unique `ticketCode` and `qrToken` values on `Ticket`, indexed lookup keys, and cascading cleanup rules.

---

## Security & Data Integrity

- **Password & Token Security**: Passwords are hashed with `bcryptjs`. Session JWTs are held in React memory (`Authorization: Bearer`) alongside `HttpOnly` `cc_session` cookie hydration and `X-Requested-With` / origin validation on cookie mutations.
- **Rate Limiting**: Authentication (`/api/auth/register`, `/api/auth/login`) and password reset endpoints (`/api/auth/forgot-password`, `/api/auth/reset-password`) are protected with `express-rate-limit`.
- **Server-Side RBAC & Ownership**: Every protected route verifies the authenticated user's role and resource ownership on the server; `ADMIN` self-registration and organizer self-approval are blocked.
- **Tamper-Resistant QR Passes**: QR payloads (`CC1:<ticketCode>.<eventId>.<nonce>.<hmac>`) carry **zero student PII** and are verified using timing-safe HMAC-SHA256 signatures and database state checks to prevent wrong-event or duplicate check-ins.
- **Transaction-Safe Registrations**: Seat capacity, registration deadlines, and duplicate registration checks execute inside `prisma.$transaction`.
- **Safe Uploads & Exports**: Poster uploads validate MIME types (`image/jpeg`, `image/png`, `image/webp`), cap file size at 5 MB, assign UUID filenames, and verify path confinement inside `uploads/posters`. CSV exports sanitize cells against formula injection (`server/utils/csv.ts`).
- **Development Password Reset Notice**: When external SMTP email delivery is not configured (`NODE_ENV !== "production"`), `POST /api/auth/forgot-password` exposes a development-only reset token and link directly in the response rather than simulating email delivery.

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** (v20+ recommended) and **npm**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy the example environment file:
```bash
cp .env.example .env
```

Default local settings work out of the box with SQLite:

| Variable | Default / Example | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | `file:./dev.db` | Prisma database connection string (SQLite dev default) |
| `JWT_SECRET` | *(empty in dev)* | Signing key for JWTs (server generates an ephemeral fallback in dev if omitted; **required** in production) |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |
| `QR_HMAC_SECRET` | *(empty in dev)* | HMAC secret for signing QR ticket payloads (ephemeral fallback in dev; **required** in production) |
| `PORT` | `3000` | Express + Vite server port |
| `NODE_ENV` | `development` | Runtime mode (`development`, `test`, or `production`) |
| `APP_URL` | `http://localhost:3000` | Public application URL used for CORS origin validation |
| `GEMINI_API_KEY` | *(optional)* | Server-side Google Gemini API key enabling live AI Assistant & Organizer AI drafting (catalog search fallback operates if unset) |

### 3. Generate Prisma Client & Apply Migrations
```bash
npm run db:generate
npm run db:migrate
```

### 4. Seed Sample Data
```bash
npm run db:seed
```

### 5. Start the Application
```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser. Express serves both the REST API (`/api/*`) and the React frontend on port `3000`.

---

## Sample Login Credentials

Running `npm run db:seed` populates realistic categories, upcoming and past events, tickets, attendance records, certificates, announcements, and the following accounts (also available via one-click autofill buttons on `/login`):

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student** | Alex Rivera | `alex.rivera@campus.edu` | `Student@123` |
| **Organizer** | Elena Vance | `elena.vance@campus.edu` | `Organizer@123` |
| **Administrator** | Dr. Catherine Mercer | `admin@campusconnect.edu` | `Admin@123` |

<details>
<summary>Additional seeded accounts</summary>

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student** | Maya Patel | `maya.patel@campus.edu` | `Student@123` |
| **Student** | Jordan Chen | `jordan.chen@campus.edu` | `Student@123` |
| **Organizer** | Marcus Thorne | `marcus.thorne@campus.edu` | `Organizer@123` |

</details>

---

## Switching to PostgreSQL (Production)

To run CampusConnect against a PostgreSQL instance (local Postgres, Cloud SQL, Neon, RDS, etc.):

1. Replace the active Prisma schema with the PostgreSQL schema:
   ```bash
   cp prisma/schema.postgresql.prisma prisma/schema.prisma
   ```
2. Update `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/campusconnect?schema=public"
   ```
3. Generate the client, apply migrations, and seed initial data:
   ```bash
   npm run db:generate
   npx prisma migrate deploy
   npm run db:seed
   ```

---

## API Overview

All API endpoints live under `/api` and return a consistent `{ "success": true, "data": ... }` or `{ "success": false, "error": { "code", "message" } }` JSON envelope.

| Route Group | Base Path | Responsibility |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | Register, login, logout, session check (`/me`), forgot/reset password |
| **Users** | `/api/users` | Profile read/update and password changes |
| **Categories** | `/api/categories` | Public category listing and admin category CRUD |
| **Events** | `/api/events` | Featured stats, semantic/filtered search, recommendations, details, poster upload, CRUD, submit/status |
| **Registrations** | `/api/registrations` | Transaction-safe registration creation, waitlist joining, listing, cancellation & FIFO auto-promotion |
| **AI Assistant** | `/api/ai` | Server-side Gemini Campus Assistant (`/chat`) & Organizer AI copy/summary tools (`/organizer-assist`) |
| **Tickets** | `/api/tickets` | Digital ticket retrieval with generated QR PNG data URLs |
| **Attendance** | `/api/attendance` | HMAC QR scan check-in, manual check-in, and event turnout metrics |
| **Certificates** | `/api/certificates` | Student certificates, PDF download stream, and public ID verification |
| **Notifications** | `/api/notifications` | In-app notification inbox, unread badge count, mark read |
| **Announcements** | `/api/announcements` | Organizer announcements and registrant fan-out notifications |
| **Student** | `/api/student` | Student dashboard summary, personalized recommendations, timetable & clash detection (`/timetable`, `/clashes`) |
| **Organizer** | `/api/organizer` | Organizer KPIs, chart analytics, participant roster (including waitlisted), CSV export |
| **Admin** | `/api/admin` | Platform analytics, user/role management, event review queue, logs, settings |
| **Reports** | `/api/reports` | Admin summary metrics and CSV exports (`users`, `events`, `registrations`, `attendance`) |

See **[docs/API.md](docs/API.md)** for full endpoint specifications and parameters.

---

## Available Scripts & Automated Tests

| Script | Command | Description |
| :--- | :--- | :--- |
| `dev` | `npm run dev` | Start Express API + Vite dev middleware on port `3000` |
| `start` | `npm start` | Start production Express server serving built `dist/` |
| `build` | `npm run build` | Build optimized frontend bundle with Vite into `dist/` |
| `preview` | `npm run preview` | Preview built frontend assets via Vite |
| `lint` | `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `test` | `npm test` | Execute Vitest integration test suite (`tests/api.test.ts`) |
| `db:generate` | `npm run db:generate` | Generate Prisma Client |
| `db:migrate` | `npm run db:migrate` | Run Prisma dev migrations |
| `db:seed` | `npm run db:seed` | Seed categories, accounts, events, tickets, and certificates |
| `clean` | `npm run clean` | Remove `dist` and `server.js` artifacts |

### Automated Integration Tests
The test suite in [`tests/api.test.ts`](tests/api.test.ts) uses **Vitest** and **Supertest** against the live Express app and Prisma database to verify:
1. Student and organizer registration, duplicate email rejection, and `ADMIN` self-registration blocking.
2. Login validation and `/api/auth/me` token verification.
3. Role-based authorization boundaries across Student, Organizer, and Admin endpoints.
4. Event creation, ownership checks against cross-organizer tampering, and admin approval/publishing.
5. Registration duplicate prevention and strict seat capacity enforcement.
6. Tampered QR signature rejection, single-use QR check-in, PDF certificate download (`application/pdf`), and public certificate ID verification.

Run the suite with:
```bash
npm test
```

---

## Production Build & Deployment

1. Build the frontend assets:
   ```bash
   npm run build
   ```
2. Configure production environment variables in your hosting environment:
   - `NODE_ENV=production`
   - `DATABASE_URL` (PostgreSQL connection string recommended)
   - `JWT_SECRET` (strong random 32+ character secret)
   - `QR_HMAC_SECRET` (strong random 32+ character secret)
   - `APP_URL` (public HTTPS origin for CORS verification)
   - `PORT` (defaults to `3000`)
3. Start the production server:
   ```bash
   npm start
   ```

---

## Project Structure

```text
CampusConnect/
├── docs/
│   └── API.md                         # Detailed REST API endpoint reference
├── prisma/
│   ├── migrations/                    # Prisma SQL migration history
│   ├── schema.prisma                  # Active Prisma schema (SQLite local dev)
│   ├── schema.postgresql.prisma       # PostgreSQL production Prisma schema
│   └── seed.ts                        # Idempotent sample data seeder
├── server/
│   ├── app.ts                         # Express app factory, CORS, uploads, routes
│   ├── config/                        # Environment config & Prisma singleton
│   ├── middleware/                    # Auth/RBAC, rate limits, Multer uploads, errors
│   ├── routes/                        # 14 modular REST route handlers
│   ├── services/                      # PDFKit certificates & notification delivery
│   ├── utils/                         # Crypto QR/token helpers, CSV sanitization, AppError
│   └── validation/                    # Zod request schemas
├── src/
│   ├── assets/images/                 # Campus hero & event poster assets
│   ├── components/                    # Navbar, DashboardLayout, QR Scanner, TicketModal, UI
│   ├── context/                       # AuthContext (in-memory Bearer + cookie hydration)
│   ├── lib/                           # Typed API client & formatting helpers
│   ├── pages/                         # Public, Auth, Student, Organizer, Admin & Shared views
│   ├── types/                         # Shared frontend TypeScript definitions
│   ├── App.tsx                        # React Router configuration & role guards
│   ├── index.css                      # Tailwind CSS v4 tokens & print rules
│   └── main.tsx                       # React entrypoint
├── tests/
│   └── api.test.ts                    # Vitest + Supertest API & security suite
├── .env.example                       # Environment variable template
├── package.json                       # Scripts & dependencies
├── server.ts                          # Unified Express + Vite/static entrypoint
├── tsconfig.json                      # TypeScript compiler configuration
├── vite.config.ts                     # Vite build & asset copy configuration
└── vitest.config.ts                   # Vitest test runner configuration
```

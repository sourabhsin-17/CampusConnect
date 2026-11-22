# CampusConnect REST API Reference

Base URL: `/api`
All responses follow a consistent JSON envelope:
- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: ... } }`

Authentication uses `Authorization: Bearer <jwt>` or the `HttpOnly` `cc_session` cookie (paired with `X-Requested-With: XMLHttpRequest` on mutations).

## 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a `STUDENT` or `ORGANIZER` account (rate-limited).
- `POST /api/auth/login` — Authenticate with email/password (rate-limited).
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/me` — Return current authenticated user profile and fresh token.
- `POST /api/auth/forgot-password` — Generate SHA-256 hashed password reset token (returns dev-only reset path when SMTP is unconfigured).
- `POST /api/auth/reset-password` — Complete password reset with valid token.

## 2. User Profile & Preferences (`/api/users`)
- `GET /api/users/profile` — Fetch authenticated user's profile.
- `PUT /api/users/profile` — Update user and role-specific profile fields (`StudentProfile` / `OrganizerProfile`) and notification preferences.
- `PUT /api/users/password` — Change password after verifying current password.

## 3. Categories (`/api/categories`)
- `GET /api/categories` — Public list of event categories with event counts.
- `POST /api/categories` — *(Admin)* Create category.
- `PUT /api/categories/:id` — *(Admin)* Edit category.
- `DELETE /api/categories/:id` — *(Admin)* Delete unused category.

## 4. Events (`/api/events`)
- `GET /api/events/featured` — Public featured upcoming events, categories, and live platform statistics.
- `GET /api/events` — Public approved & published event search (`q`, `categoryId`, `eventType`, `availability=open|all`, `dateFrom`, `dateTo`, `sort=upcoming|newest`, `page`, `limit`).
- `GET /api/events/:id` — Event details, announcements, and caller's registration status.
- `POST /api/events/upload-poster` — *(Organizer/Admin)* Upload JPEG/PNG/WebP poster (`multipart/form-data`, max 5 MB).
- `POST /api/events` — *(Organizer/Admin)* Create draft or submit immediately for approval.
- `PUT /api/events/:id` — *(Owner/Admin)* Update event; material schedule/venue changes notify confirmed registrants.
- `POST /api/events/:id/submit` — *(Owner/Admin)* Submit draft/rejected event for admin approval.
- `POST /api/events/:id/status` — *(Owner/Admin)* `PUBLISH`, `CANCEL`, or `COMPLETE` an event.
- `DELETE /api/events/:id` — *(Owner/Admin)* Delete draft/unregistered event.

## 5. Student Dashboard, Registrations, Tickets & Certificates
- `GET /api/student/dashboard` — *(Student)* KPIs, upcoming registrations, recommendations, notifications.
- `GET /api/registrations/my` — *(Student)* Full registration and participation history.
- `POST /api/registrations` — *(Student)* Transaction-safe registration with capacity, deadline, and duplicate checks; issues opaque QR ticket.
- `PATCH /api/registrations/:id/cancel` — *(Student owner)* Cancel registration prior to event start and void ticket.
- `GET /api/tickets/my` — *(Student)* All digital tickets with rendered QR code data URLs.
- `GET /api/tickets/:id` — *(Owner/Event Organizer/Admin)* Single ticket details + QR image.
- `GET /api/certificates/my` — *(Student)* Earned certificates.
- `GET /api/certificates/:id/download` — *(Owner/Event Organizer/Admin)* Streams generated A4 PDF certificate.
- `GET /api/certificates/verify/:certificateCode` — Public certificate verification lookup.

## 6. Attendance, Announcements & Notifications
- `POST /api/attendance/scan` — *(Event Organizer/Admin)* Verify HMAC-signed QR payload or ticket code, prevent duplicates/wrong-event tickets, record attendance, and auto-issue certificate.
- `POST /api/attendance/manual` — *(Event Organizer/Admin)* Record manual attendance and auto-issue certificate.
- `GET /api/attendance/event/:eventId` — *(Event Organizer/Admin)* Event turnout summary and attendance roster.
- `GET /api/announcements/event/:eventId` — Event announcements list.
- `POST /api/announcements/event/:eventId` — *(Event Organizer/Admin)* Post announcement and notify confirmed participants.
- `GET /api/notifications` — List notifications and unread count.
- `PATCH /api/notifications/:id/read` — Mark notification read.
- `PATCH /api/notifications/read-all` — Mark all notifications read.

## 7. Organizer, Admin & Reports
- `GET /api/organizer/dashboard` — *(Organizer/Admin)* KPIs, 14-day registration trends, event performance chart data.
- `GET /api/organizer/events/:id/participants` — *(Owner/Admin)* Search/filter event participants.
- `GET /api/organizer/events/:id/participants/export` — *(Owner/Admin)* Export participant CSV.
- `GET /api/admin/dashboard` — *(Admin)* Platform KPIs, 6-month growth trends, category popularity, recent logs.
- `GET /api/admin/users` — *(Admin)* Search/filter users.
- `PATCH /api/admin/users/:id/status` — *(Admin)* Activate/deactivate user account.
- `PATCH /api/admin/users/:id/role` — *(Admin)* Update user role.
- `GET /api/admin/approvals` — *(Admin)* Pending events and approval history.
- `POST /api/admin/events/:id/review` — *(Admin)* `APPROVED`, `REJECTED`, or `CHANGES_REQUESTED` (prevents self-approval).
- `GET /api/admin/logs` — *(Admin)* Paginated activity logs.
- `GET /api/admin/settings` & `PUT /api/admin/settings` — *(Admin)* Manage `PlatformSetting` entries.
- `GET /api/reports/summary` & `GET /api/reports/export/:type` — *(Admin)* Export `users`, `events`, `registrations`, or `attendance` CSVs.

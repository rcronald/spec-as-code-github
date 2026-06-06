# Quickstart & Validation Guide: Attendee Registration

**Feature**: 001-attendee-registration | **Date**: 2026-06-06

This guide proves the feature works end-to-end. It references the API contract
([contracts/openapi.yaml](./contracts/openapi.yaml)) and the data model
([data-model.md](./data-model.md)); it does not duplicate implementation detail.

## Prerequisites

- Node.js 22 LTS (`.nvmrc`), the project's package manager, and a PostgreSQL
  instance (local container is fine).
- Backend env configured via `@nestjs/config` (validated at startup): database
  URL, JWT secret, email transport settings. Startup MUST fail if any required
  variable is missing (Constitution IV).

## Setup

```bash
# from repo root
nvm use                      # Node 22 LTS
# backend
cd backend
<pm> install
<pm> run prisma:migrate      # apply versioned migrations (creates schema)
<pm> run start:dev           # API on http://localhost:3000/api/v1, Swagger at /api/docs
# frontend (separate terminal)
cd ../frontend
<pm> install
<pm> run dev                 # SPA: registration form, organizer console, scanner
```

Health check: `GET /api/v1/health` returns 200 with DB readiness.

## Validation scenarios

Each scenario maps to a user story / acceptance criteria in [spec.md](./spec.md).
Use the Swagger UI or `curl`; tokens come from `POST /auth/login`.

### V1 — Organizer creates & configures an event (US1)
1. Login as an organizer → obtain JWT.
2. `POST /events` with capacity 100.
3. `POST /events/{id}/ticket-types` for GENERAL (quota 80) and SPEAKER (quota 20).
4. Attempt a ticket type whose quota pushes the sum over 100 → expect **400** (FR-004).
- **Expected**: event OPEN with two ticket types; availability shown; quota/capacity conflict rejected.

### V2 — Attendee registers & receives QR + email (US2)
1. `GET /events/{id}` and `GET /events/{id}/ticket-types` (public).
2. `POST /events/{id}/registrations` with all required fields and `consentAccepted: true`.
3. Submit again with the same email for the same event → expect **409** (FR-011).
4. Submit with `consentAccepted: false` → expect **400** (FR-008).
- **Expected**: first call → `status: CONFIRMED`, `qrIssued: true`, confirmation
  email with event details + QR; duplicate rejected; missing consent rejected.
- **Cross-event**: the same email registering on a *different* event → allowed.

### V3 — Student ticket validation (US2 / FR-010)
1. Register on a STUDENT ticket type with `universityIdRef` → `status: PENDING_VALIDATION` (slot held).
2. `POST /registrations/{id}/student-validation` `{ "decision": "APPROVE" }` → `CONFIRMED`, QR issued.
- **Expected**: slot held while pending; approval issues QR; rejection releases the slot.

### V4 — QR check-in with duplicate prevention (US3)
1. `POST /check-in/scan` with `{ eventId, ticketToken }` of a CONFIRMED attendee → **200** `CHECKED_IN` with timestamp.
2. Scan the same token again → **409** `ALREADY_CHECKED_IN` (no second record).
3. Scan an unknown / cancelled / cross-event token → **422** (FR-017).
- **Expected**: first scan records `checkedInAt`; repeats and invalid tokens rejected.

### V5 — Waitlist with 24h offer (US4)
1. Fill a ticket type to quota (all CONFIRMED).
2. Register one more → `status: WAITLISTED` with `waitlistPosition` (FR-021).
3. `POST /registrations/{confirmedId}/cancel` → first waitlisted person gets an
   offer email; an offer with `offerExpiresAt = now + 24h` is created (FR-022).
4. `POST /waitlist/offers/{offerId}/confirm` within window → `CONFIRMED`, QR issued.
5. Let an offer lapse > 24h → offer **410** on confirm; the sweeper cascades to the next entry (FR-023).
- **Expected**: ordering by request time; held spot not given away during window;
  expiry cascades.

### V6 — Attendee list, CSV export, bulk email (US5)
1. `GET /events/{id}/registrations?ticketType=GENERAL&attendance=NOT_CHECKED_IN` → only matching rows (FR-018).
2. `GET /events/{id}/registrations/export?...` (same filters) → CSV matches the on-screen set exactly (FR-019).
3. `POST /events/{id}/communications` with a filter → **202**; each filtered attendee receives the email (FR-020).
4. Access an event you do not own → **403** (US5 access denial).

### V7 — Data protection: deletion & anonymization (US6)
1. `DELETE /registrations/{id}/data` → **204**; PII removed, QR token invalidated,
   any waitlist position released (FR-025/027).
2. Verify event statistics still count the participation in anonymized aggregates (SC-008).
3. Move the event to `CONCLUDED` (via `PATCH /events/{id}`) → post-event job strips
   PII from remaining registrations; only anonymized statistics remain (FR-026, SC-009).

## Test execution (Constitution III)

```bash
cd backend
<pm> run test            # Jest unit tests
<pm> run test:e2e        # Supertest e2e (against disposable Postgres)
<pm> run test:cov        # coverage — gate ≥ 80%, non-decreasing
cd ../frontend
<pm> run test            # Vitest + Testing Library
```

## Success-criteria checkpoints

- Concurrency: simulate two simultaneous registrations for the last slot → exactly one CONFIRMED, zero overbooking (SC-003).
- Timing: registration < 3 min (SC-001); scan < 5 s (SC-005); offer dispatch < 5 min (SC-006); CSV < 1 min (SC-007).
- Isolation: two events on the same date do not affect each other's quotas/check-ins (SC-010).

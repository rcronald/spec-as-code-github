---
description: "Task list for Attendee Registration for Technology Events"
---

# Tasks: Attendee Registration for Technology Events

**Input**: Design documents from `/specs/001-attendee-registration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml, quickstart.md

**Tests**: Test tasks are INCLUDED — the project constitution (Principle III, NON-NEGOTIABLE) mandates Jest unit tests for business logic and Supertest e2e tests for endpoints/contracts, with ≥80% coverage that must not decrease.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)

## Path Conventions

Web application (per plan.md): backend at `backend/`, frontend at `frontend/`.
Backend feature modules live under `backend/src/modules/<domain>/`; e2e tests under `backend/test/`; unit tests colocated as `*.spec.ts`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and tooling per the constitution's Technology Constraints.

- [ ] T001 Create the web-app structure from plan.md: `backend/` and `frontend/` directories with `backend/src/modules/`, `backend/src/common/`, `backend/src/config/`, `backend/src/prisma/`, and `frontend/src/{components,pages,services,lib}/`
- [ ] T002 Pin Node.js 22 LTS in `.nvmrc` and `backend/package.json` `engines`; choose a single package manager and commit its lockfile
- [ ] T003 Initialize the NestJS 11 + TypeScript project in `backend/` with `tsconfig.json` set to `strict: true` (no implicit `any`)
- [ ] T004 [P] Add and configure ESLint + Prettier in `backend/` (`.eslintrc`, `.prettierrc`) as enforced lint/format
- [ ] T005 [P] Initialize the React 18 + Vite + TypeScript (strict) app in `frontend/` with ESLint + Prettier
- [ ] T006 [P] Add Prisma to `backend/` and create `backend/prisma/schema.prisma` with the PostgreSQL datasource and migration scripts (`prisma:migrate`)
- [ ] T007 [P] Add Jest + `@nestjs/testing` + Supertest config in `backend/` (`jest` unit config + `test/jest-e2e.json`) and Vitest + Testing Library in `frontend/`; wire `test`, `test:e2e`, `test:cov` scripts with an 80% coverage threshold

**Checkpoint**: Projects build, lint, and run empty test suites.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that ALL user stories depend on (constitution Principles I, II, IV, V).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T008 Implement validated configuration in `backend/src/config/` using `@nestjs/config` with a schema (DB URL, JWT secret, email transport, app URL) that fails fast at startup if any required var is missing
- [ ] T009 Implement `PrismaService` and `PrismaModule` in `backend/src/prisma/` (connect/disconnect lifecycle, transaction helper)
- [ ] T010 [P] Configure structured logging in `backend/src/common/logger/` with `nestjs-pino` (JSON logs, request-scoped correlation id, PII redaction)
- [ ] T011 [P] Implement the global exception filter and consistent `Error` response contract in `backend/src/common/filters/` (no stack-trace leakage)
- [ ] T012 [P] Implement the health module in `backend/src/modules/health/` with `@nestjs/terminus` (`GET /health` with DB readiness)
- [ ] T013 Bootstrap `backend/src/main.ts` + `app.module.ts`: global `ValidationPipe` (whitelist + forbidNonWhitelisted), Helmet, explicit CORS, `@nestjs/throttler` rate limiting, global Pino logger, exception filter, and `@nestjs/swagger` served at `/api/docs` from the contract
- [ ] T014 Define shared enums and base Prisma models in `backend/prisma/schema.prisma` per data-model.md (EventType, EventStatus, ExperienceLevel, TicketCategory, TshirtSize, RegistrationStatus) and generate the initial migration
- [ ] T015 [P] Create the typed API client scaffold in `frontend/src/services/` and app shell/routing in `frontend/src/` for the three surfaces (register, organizer, checkin)

**Checkpoint**: App boots, `/health` is green, Swagger renders, migrations apply — user stories can begin.

---

## Phase 3: User Story 1 - Organizer creates and configures an event (Priority: P1) 🎯 MVP

**Goal**: Authenticated organizers create events, set total capacity, and configure ticket types with per-type quotas (quotas must not exceed total capacity).

**Independent Test**: Sign in, create an event (capacity 100) with two ticket types (quotas summing ≤ 100), and verify availability is shown; a quota that exceeds capacity is rejected.

### Tests for User Story 1 ⚠️

- [ ] T016 [P] [US1] e2e test for organizer auth + event CRUD in `backend/test/events.e2e-spec.ts` (login, create, edit, unauthorized denial)
- [ ] T017 [P] [US1] e2e test for ticket-type config + quota-vs-capacity rejection in `backend/test/ticket-types.e2e-spec.ts` (FR-004)
- [ ] T018 [P] [US1] Unit test for capacity/quota rule in `backend/src/modules/ticket-types/ticket-types.service.spec.ts`

### Implementation for User Story 1

- [ ] T019 [US1] Add `Organizer`, `Event`, and `TicketType` models to `backend/prisma/schema.prisma` per data-model.md and create the migration
- [ ] T020 [P] [US1] Implement the auth module in `backend/src/modules/auth/` (Passport JWT strategy, `JwtAuthGuard`, `@Public()` decorator, `POST /auth/login`)
- [ ] T021 [P] [US1] Create event DTOs (`EventCreate`, `EventUpdate`) in `backend/src/modules/events/dto/` matching the contract
- [ ] T022 [P] [US1] Create ticket-type DTOs (`TicketTypeCreate`) in `backend/src/modules/ticket-types/dto/`
- [ ] T023 [US1] Implement `EventsService` (+ repository) in `backend/src/modules/events/` with ownership checks and capacity tracking (depends on T019, T021)
- [ ] T024 [US1] Implement `TicketTypesService` (+ repository) in `backend/src/modules/ticket-types/` enforcing sum(quota) ≤ totalCapacity (depends on T019, T022)
- [ ] T025 [US1] Implement `EventsController` in `backend/src/modules/events/` (`/events` GET/POST, `/events/{id}` GET public/PATCH) guarded for organizer routes
- [ ] T026 [US1] Implement `TicketTypesController` in `backend/src/modules/ticket-types/` (`/events/{id}/ticket-types` GET public/POST) returning availability
- [ ] T027 [P] [US1] Build the organizer event-config UI in `frontend/src/pages/organizer/` (create/edit event, configure ticket types, login)

**Checkpoint**: An organizer can fully create and configure events; US1 is independently testable and demoable.

---

## Phase 4: User Story 2 - Attendee registers and receives QR + confirmation (Priority: P1) 🎯 MVP

**Goal**: Attendees register with required fields + explicit consent, choose a ticket type, and on success receive a unique QR and confirmation email; per-event email uniqueness enforced; student tickets pend validation.

**Independent Test**: Submit a complete valid registration → CONFIRMED with QR issued and email sent; duplicate email for the same event rejected; missing consent rejected; same email allowed on a different event.

### Tests for User Story 2 ⚠️

- [ ] T028 [P] [US2] e2e test for registration success + QR/email issuance in `backend/test/registration.e2e-spec.ts` (FR-006..FR-014)
- [ ] T029 [P] [US2] e2e test for per-event email uniqueness and cross-event allowance in `backend/test/registration-uniqueness.e2e-spec.ts` (FR-011, SC-004)
- [ ] T030 [P] [US2] e2e test for consent-required and field validation in `backend/test/registration-validation.e2e-spec.ts` (FR-008, FR-012)
- [ ] T031 [P] [US2] Unit test for atomic capacity/quota confirmation (zero overbooking) in `backend/src/modules/registrations/registrations.service.spec.ts` (SC-003)
- [ ] T032 [P] [US2] Unit test for student PENDING_VALIDATION hold + approve/reject in `backend/src/modules/registrations/student-validation.spec.ts` (FR-010, D8)

### Implementation for User Story 2

- [ ] T033 [US2] Add `Registration` and `ConsentRecord` models + composite unique index `(eventId, email)` (excluding CANCELLED) to `backend/prisma/schema.prisma`; create migration (FR-011)
- [ ] T034 [P] [US2] Implement the notifications module in `backend/src/modules/notifications/` with a provider-agnostic `MailerPort`, a configurable adapter, and a QR-generation service (D5, D6)
- [ ] T035 [P] [US2] Create registration DTOs (`RegistrationCreate`, `RegistrationResult`) in `backend/src/modules/registrations/dto/` with `consentAccepted` and conditional `universityIdRef` validation
- [ ] T036 [US2] Implement `RegistrationsService` in `backend/src/modules/registrations/` with the serializable confirmation transaction (atomic quota + total-capacity check), opaque random `ticketToken` generation, and student PENDING_VALIDATION handling (depends on T033, T034; SC-003, D5, D8)
- [ ] T037 [US2] Wire confirmation email (event details + QR) on successful confirmation via the notifications module (FR-014; async/retriable so registration does not depend on send success)
- [ ] T038 [US2] Implement student-validation endpoint logic in `RegistrationsService` (`POST /registrations/{id}/student-validation` APPROVE/REJECT) (FR-010)
- [ ] T039 [US2] Implement `RegistrationsController` in `backend/src/modules/registrations/` (`POST /events/{id}/registrations` public, `POST /registrations/{id}/student-validation` guarded) returning `RegistrationResult`
- [ ] T040 [P] [US2] Build the public registration form UI in `frontend/src/pages/register/` (required + optional fields, ticket-type select, explicit consent checkbox, confirmation/QR display)

**Checkpoint**: Attendees can register and receive QR + email; combined with US1 this is the deployable MVP.

---

## Phase 5: User Story 3 - Organizer checks attendees in via QR scan (Priority: P2)

**Goal**: Organizers scan QR codes on a mobile interface; first valid scan records check-in time; duplicate scans prevented; invalid/cancelled/cross-event tokens rejected.

**Independent Test**: Scan a valid QR once → CHECKED_IN with timestamp; scan again → already-checked-in; scan invalid/cross-event token → rejected.

### Tests for User Story 3 ⚠️

- [ ] T041 [P] [US3] e2e test for first scan, duplicate scan, and invalid/cross-event scan in `backend/test/check-in.e2e-spec.ts` (FR-015..FR-017)
- [ ] T042 [P] [US3] Unit test for the `checkedInAt IS NULL` guarded check-in in `backend/src/modules/check-in/check-in.service.spec.ts` (FR-016)

### Implementation for User Story 3

- [ ] T043 [P] [US3] Create check-in DTOs (`CheckInResult`) in `backend/src/modules/check-in/dto/`
- [ ] T044 [US3] Implement `CheckInService` in `backend/src/modules/check-in/` resolving `ticketToken` → registration scoped to event, conditional update guarded by `checkedInAt IS NULL`, rejecting unknown/cancelled/cross-event tokens (FR-016, FR-017)
- [ ] T045 [US3] Implement `CheckInController` in `backend/src/modules/check-in/` (`POST /check-in/scan`, guarded for organizers) returning 200/409/422 per contract
- [ ] T046 [P] [US3] Build the mobile-friendly QR scanner UI in `frontend/src/pages/checkin/` (camera scan, success/duplicate/invalid feedback)

**Checkpoint**: On-site check-in works end-to-end and is independently testable.

---

## Phase 6: User Story 4 - Waitlist fills cancelled spots automatically (Priority: P2)

**Goal**: When a ticket type is full, registrations join a per-type waitlist ordered by request time; cancellations trigger an automatic 24h confirmation offer to the head of the list, cascading on expiry.

**Independent Test**: Fill a type to quota; one more → WAITLISTED with position; cancel a confirmed → first waitlisted gets a 24h offer; confirm within window → CONFIRMED; let it lapse → offer cascades.

### Tests for User Story 4 ⚠️

- [ ] T047 [P] [US4] e2e test for waitlisting at quota + ordered position in `backend/test/waitlist.e2e-spec.ts` (FR-021)
- [ ] T048 [P] [US4] e2e test for cancellation → offer → confirm-within-window in `backend/test/waitlist-offer.e2e-spec.ts` (FR-022, FR-023)
- [ ] T049 [P] [US4] Unit test for offer expiry + cascade and held-spot reservation in `backend/src/modules/waitlist/waitlist.service.spec.ts` (FR-023, FR-024)

### Implementation for User Story 4

- [ ] T050 [US4] Add `WaitlistEntry` model (status, position/requestedAt ordering, offerSentAt/offerExpiresAt) to `backend/prisma/schema.prisma`; create migration
- [ ] T051 [US4] Implement `WaitlistService` in `backend/src/modules/waitlist/`: enqueue when full (FR-021), issue held offer with `offerExpiresAt = now + 24h` on freed spot (FR-022, FR-024), confirm within window converting to a CONFIRMED registration with QR/email (FR-023)
- [ ] T052 [US4] Implement registration cancellation in `RegistrationsService` (`POST /registrations/{id}/cancel`) that frees a spot and triggers `WaitlistService` offer (FR-022)
- [ ] T053 [US4] Implement the scheduled expiry sweeper with `@nestjs/schedule` in `backend/src/modules/waitlist/` to expire overdue offers and cascade to the next entry (FR-023, SC-006)
- [ ] T054 [US4] Implement waitlist endpoints in controllers: `POST /registrations/{id}/cancel` and `POST /waitlist/offers/{offerId}/confirm` (public, 200/410 per contract)
- [ ] T055 [P] [US4] Add waitlist status/offer-confirmation UI affordances in `frontend/src/pages/register/`

**Checkpoint**: Waitlist enqueue, offer, confirm, and expiry-cascade all work; independently testable.

---

## Phase 7: User Story 6 - Data protection: deletion & post-event anonymization (Priority: P2)

**Goal**: Attendees can request deletion at any time (PII removed, token invalidated, waitlist position released) while aggregates persist; concluded events retain only anonymized statistics.

**Independent Test**: Delete a registration's data → PII gone, QR invalid, aggregates still count it; conclude an event → remaining records anonymized, only statistics remain.

### Tests for User Story 6 ⚠️

- [ ] T056 [P] [US6] e2e test for deletion request: PII removed + token invalidated + aggregates retained in `backend/test/data-deletion.e2e-spec.ts` (FR-025, FR-027, SC-008)
- [ ] T057 [P] [US6] Unit test for post-event anonymization preserving statistics in `backend/src/modules/data-protection/data-protection.service.spec.ts` (FR-026, SC-009)

### Implementation for User Story 6

- [ ] T058 [US6] Add `EventStatistic` model to `backend/prisma/schema.prisma` and create migration (aggregate by ticket type, level, company, attendance)
- [ ] T059 [US6] Implement `DataProtectionService` in `backend/src/modules/data-protection/`: irreversibly clear PII + invalidate `ticketToken` + release waitlist position on deletion, while updating/preserving `EventStatistic` aggregates (FR-025, FR-027)
- [ ] T060 [US6] Implement post-event anonymization job (triggered on event → CONCLUDED, via `@nestjs/schedule`/status change) stripping PII from remaining registrations and retaining only aggregates (FR-026, SC-009)
- [ ] T061 [US6] Implement `DataProtectionController` in `backend/src/modules/data-protection/` (`DELETE /registrations/{id}/data`, 204) and ensure check-in/registration reject deleted-token QRs

**Checkpoint**: Deletion and anonymization satisfy data-protection requirements; aggregates remain valid.

---

## Phase 8: User Story 5 - Organizer manages the attendee list (Priority: P3)

**Goal**: Organizers view/filter the attendee list (ticket type, company, level, attendance), export the filtered set to CSV, and send bulk email to the filtered set; access limited to owned events.

**Independent Test**: Apply combined filters → only matching rows; export CSV → matches the filtered view exactly; bulk email → delivered to the filtered set; non-owner access → denied.

### Tests for User Story 5 ⚠️

- [ ] T062 [P] [US5] e2e test for filtered list + ownership denial in `backend/test/attendees-admin.e2e-spec.ts` (FR-018, US5 403)
- [ ] T063 [P] [US5] e2e test for CSV export matching the filtered set in `backend/test/attendees-export.e2e-spec.ts` (FR-019)
- [ ] T064 [P] [US5] Unit test for bulk-email recipient resolution from filters in `backend/src/modules/attendees-admin/attendees-admin.service.spec.ts` (FR-020)

### Implementation for User Story 5

- [ ] T065 [P] [US5] Create admin DTOs (`AttendeeSummary`, `BulkEmailRequest`, filter query) in `backend/src/modules/attendees-admin/dto/`
- [ ] T066 [US5] Implement `AttendeesAdminService` in `backend/src/modules/attendees-admin/`: filtered query, CSV serialization, and bulk-email dispatch via the notifications `MailerPort` (FR-018..FR-020)
- [ ] T067 [US5] Implement `AttendeesAdminController` (`GET /events/{id}/registrations` with filters, `GET .../export` CSV, `POST .../communications`) guarded with event-ownership checks
- [ ] T068 [P] [US5] Build the organizer attendee-list UI in `frontend/src/pages/organizer/` (filters, CSV download, bulk-email composer)

**Checkpoint**: Organizer management tooling works and is independently testable.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Hardening and validation across all stories.

- [ ] T069 [P] Add concurrency test simulating two simultaneous last-slot registrations asserting zero overbooking in `backend/test/concurrency.e2e-spec.ts` (SC-003)
- [ ] T070 [P] Verify and top up coverage to ≥80% (non-decreasing) across backend modules; run `test:cov`
- [ ] T071 [P] Confirm PII redaction in logs and add `npm audit` + lint/typecheck to the CI quality gate (constitution IV, Development Workflow)
- [ ] T072 [P] Ensure `@nestjs/swagger` output matches `contracts/openapi.yaml` and document any drift
- [ ] T073 Run the full `quickstart.md` validation (V1–V7) and the success-criteria checkpoints
- [ ] T074 [P] Update `README`/docs for setup and the three UI surfaces (Development Workflow: docs updated in-PR)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (Phases 3–8)**: All depend on Foundational. US1 and US2 form the MVP; later stories build on registration data.
- **Polish (Phase 9)**: Depends on the targeted stories being complete.

### User Story Dependencies

- **US1 (P1)**: Foundational only. No dependency on other stories.
- **US2 (P1)**: Foundational; uses events/ticket types from US1 (needs an event to register against). Independently testable via a seeded event.
- **US3 (P2)**: Needs a confirmed registration (US2) to scan. Independently testable with a seeded confirmed registration.
- **US4 (P2)**: Needs ticket types (US1) + registrations (US2). Independently testable by filling a quota and cancelling.
- **US6 (P2)**: Needs registrations (US2). Independently testable with a seeded registration.
- **US5 (P3)**: Needs registrations (US2). Independently testable with seeded attendees.

### Within Each User Story

- Tests written first and expected to FAIL before implementation (constitution III).
- Prisma models → DTOs → services → controllers → frontend.
- Story complete before moving to the next priority.

### Parallel Opportunities

- Setup: T004, T005, T006, T007 in parallel after T003.
- Foundational: T010, T011, T012, T015 in parallel; T013/T014 after T008/T009.
- All `[P]` test tasks within a story run in parallel before its implementation.
- `[P]` DTO and frontend tasks within a story run in parallel with backend models.
- With staffing, after Foundational: US1 and US2 first (MVP), then US3/US4/US6 can proceed in parallel, US5 last.

---

## Parallel Example: User Story 2

```bash
# Tests first (parallel):
Task: "e2e registration success + QR/email in backend/test/registration.e2e-spec.ts"
Task: "e2e per-event email uniqueness in backend/test/registration-uniqueness.e2e-spec.ts"
Task: "e2e consent + validation in backend/test/registration-validation.e2e-spec.ts"
Task: "unit zero-overbooking in backend/src/modules/registrations/registrations.service.spec.ts"

# Then parallel building blocks:
Task: "Notifications module (MailerPort + QR) in backend/src/modules/notifications/"
Task: "Registration DTOs in backend/src/modules/registrations/dto/"
Task: "Public registration form UI in frontend/src/pages/register/"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Phase 1: Setup → 2. Phase 2: Foundational → 3. Phase 3 (US1) → 4. Phase 4 (US2).
5. **STOP and VALIDATE**: organizer can configure an event and attendees can register and receive QR + email (quickstart V1–V3). Deploy/demo.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 + US2 → MVP (configure + register + QR).
3. US3 (check-in) → on-site value.
4. US4 (waitlist) + US6 (data protection) → resilience + compliance.
5. US5 (management) → organizer operations.

### Parallel Team Strategy

After Foundational: pair on US1+US2 (MVP) together, then split US3 / US4 / US6 across developers, with US5 picked up once registration data exists.

---

## Notes

- `[P]` = different files, no dependencies.
- `[Story]` label maps each task to its user story for traceability.
- Tests precede implementation and must fail first (constitution III, NON-NEGOTIABLE).
- Commit after each task or logical group; respect the CI quality gate (lint, typecheck, tests, coverage, audit).
- Total tasks: **74** (Setup 7, Foundational 8, US1 12, US2 13, US3 6, US4 9, US6 6, US5 7, Polish 6).

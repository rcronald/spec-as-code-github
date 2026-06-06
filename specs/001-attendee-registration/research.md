# Phase 0 Research: Attendee Registration

**Feature**: 001-attendee-registration | **Date**: 2026-06-06

This document resolves the open technical choices left implicit by the spec. The
constitution (v1.0.0) already fixes most of the stack (Node.js + NestJS,
TypeScript strict, Prisma/TypeORM, Jest, OpenAPI, validated config); the items
below record the remaining decisions and the non-trivial design questions raised
by the functional requirements.

---

## D1. ORM: Prisma vs. TypeORM

- **Decision**: Prisma.
- **Rationale**: The constitution allows either. Prisma gives a typed schema,
  generated typed client (reinforcing Principle II strict typing), first-class
  versioned migrations (Technology Constraints), and clear transaction APIs
  needed for atomic quota enforcement (SC-003). Schema-first modeling suits the
  relational integrity this feature needs (per-event email uniqueness, ordered
  waitlist).
- **Alternatives considered**: TypeORM (more decorators/entity-class style, but
  weaker compile-time guarantees and historically rougher migrations).

## D2. Database: PostgreSQL

- **Decision**: PostgreSQL.
- **Rationale**: Relational constraints express the hard rules directly — a
  composite unique index `(eventId, email)` enforces per-event email uniqueness
  (FR-011); row locking / serializable transactions enforce zero overbooking
  (SC-003); ordered waitlist is a simple indexed query on request timestamp.
  Strong support in Prisma; mature operational tooling.
- **Alternatives considered**: MySQL (comparable, less rich constraint/indexing
  ergonomics for this case); a document store (rejected — weak multi-row
  invariants for capacity/uniqueness).

## D3. Concurrency & zero-overbooking (SC-003)

- **Decision**: Confirm registrations inside a serializable DB transaction that
  (a) counts current confirmed registrations for the ticket type, (b) checks
  both the ticket-type quota and the event total capacity, and (c) inserts the
  registration — failing/retrying on conflict. A unique partial index backs the
  per-event email rule.
- **Rationale**: Pushing the invariant into the database is the only reliable
  way to prevent two simultaneous "last slot" registrations from both
  succeeding. Application-level checks alone race.
- **Alternatives considered**: Optimistic counters on the ticket type
  (workable but still needs a transactional guard); a queue/serialized writer
  (adds infra complexity not justified at this scale, per Principle II YAGNI).

## D4. Organizer authentication & authorization

- **Decision**: Email/password login issuing a JWT access token; `@nestjs/passport`
  JWT strategy + a global-by-default auth Guard with a `@Public()` decorator to
  open the registration and scan-validation endpoints. Ownership checks ensure an
  organizer only operates on events they own (spec Assumption).
- **Rationale**: Standard, stateless, satisfies Principle IV (Guards for authz).
  Per-event ownership enforced in services. No external IdP needed for v1.
- **Alternatives considered**: Session cookies (fine, but JWT keeps the API
  stateless and frontend-agnostic); OAuth2/SSO (out of scope v1, spec assumption).

## D5. QR code generation & check-in token

- **Decision**: On confirmation, generate a cryptographically random, opaque
  ticket token stored on the registration; encode that token in the QR image.
  Check-in resolves token → registration, scoped to the scanned event.
- **Rationale**: Opaque random token (not the registration id) prevents
  guessing/enumeration. Server resolves and validates event scope and status,
  satisfying FR-017 (reject unknown/cancelled/cross-event) and enabling
  invalidation on cancellation/deletion (FR-027). Duplicate-scan prevention is a
  conditional update guarded by `checkedInAt IS NULL` (FR-016).
- **Alternatives considered**: Signed JWT inside the QR (self-verifying but
  cannot be revoked without a denylist — worse for cancellation/deletion);
  encoding the raw id (enumeration risk).

## D6. Email & QR delivery (provider-agnostic)

- **Decision**: Define a `MailerPort` interface in the Notifications module with
  an SMTP/provider adapter chosen via validated config; confirmation email
  embeds event details and attaches/inlines the QR image. Sending is asynchronous
  and retriable; registration state does not depend on synchronous email success
  (edge case: email failure).
- **Rationale**: Keeps the domain provider-agnostic (Principle I), testable with
  a fake adapter (Principle III determinism), and resilient (registration
  remains valid and QR retrievable even if email is delayed).
- **Alternatives considered**: Hard-coding a single provider SDK (couples domain
  to vendor); synchronous send in the request path (fragile, slows SC-001).

## D7. Waitlist 24-hour offer expiry (FR-022/023, SC-006)

- **Decision**: When a spot frees (cancellation), atomically create an *offer*
  for the first waitlist entry of that ticket type with an `offerExpiresAt =
  now + 24h`, hold the spot, and notify by email. A scheduled background job
  (`@nestjs/schedule`) periodically expires overdue offers and cascades the
  offer to the next entry. Confirmation within the window converts the entry to
  a confirmed registration (issuing QR + email).
- **Rationale**: Server-authoritative timing; the hold prevents the freed spot
  from being taken by anyone else during the window (FR-024). A periodic sweeper
  is simple and sufficient for the 5-minute dispatch target (SC-006).
- **Alternatives considered**: Per-offer delayed jobs via a queue (more precise
  but adds a broker dependency; revisit if scale demands it).

## D8. Student ticket — university ID validation (FR-010)

- **Decision**: Manual organizer review (per spec Assumption). A student
  registration captures the submitted university ID reference and enters a
  `PENDING_VALIDATION` state; the slot is held (counts against quota) until the
  organizer approves or rejects. Approval issues the QR/confirmation; rejection
  releases the slot.
- **Rationale**: Matches the documented assumption; avoids a third-party
  verification integration in v1. Holding the slot prevents oversell while
  pending (resolves the "student ID validation pending" edge case).
- **Alternatives considered**: Auto-approve then revoke (poor UX, risks
  oversell); third-party verification API (out of scope v1).

## D9. Data deletion & post-event anonymization (FR-025/026/027, SC-008/009)

- **Decision**: Maintain aggregate counters/statistics separately from
  personally identifying fields. Deletion = irreversibly clear/replace PII on
  the registration (keep a non-identifying row contributing to aggregates) and
  invalidate the ticket token. Post-event anonymization is a scheduled job that,
  once an event is `CONCLUDED`, strips PII from all its registrations while
  preserving aggregate statistics.
- **Rationale**: Lets aggregates survive (SC-008) while removing identity
  (SC-009); token invalidation closes the "QR for deleted registration" edge
  case. Keeping a tombstoned row preserves counts without re-identification.
- **Alternatives considered**: Hard-delete rows (loses aggregates); soft-delete
  retaining PII (violates the retention requirement).

## D10. Frontend framework (unstated by spec/constitution)

- **Decision**: React 18 + Vite + TypeScript SPA; mobile scanner uses a
  browser-camera QR component. The frontend is typed against the OpenAPI contract.
- **Rationale**: The constitution governs the backend only; React+Vite is a
  widely-supported, TypeScript-strict-friendly default that cleanly delivers the
  three surfaces (registration form, organizer console, mobile scanner) with a
  camera API available in mobile browsers. Independent deploy from the API.
- **Alternatives considered**: Server-rendered templates (couples UI to API,
  weaker for an offline-ish mobile scanner); Angular/Vue (equally viable; React
  chosen as the common default — revisit if the team has a standard).

## D11. Time zones & the 24-hour window (spec Assumption)

- **Decision**: Store all timestamps in UTC; interpret/display event date-time
  and compute the 24-hour offer window relative to the event's stored time zone.
- **Rationale**: Unambiguous storage with correct local presentation; the offer
  deadline is computed server-side from UTC to avoid client clock issues.

---

## Resolved unknowns

All Technical Context items are concrete; **no `NEEDS CLARIFICATION` remain**.
Items deferred to product (not blocking design): the legal text of the
data-processing terms (D9 — supplied by organizer/business) and the exact email
provider (D6 — selected via config, adapter-isolated).

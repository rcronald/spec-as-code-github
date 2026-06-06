# Phase 1 Data Model: Attendee Registration

**Feature**: 001-attendee-registration | **Date**: 2026-06-06

Derived from the spec's Key Entities and Functional Requirements. Field types are
conceptual; persistence is PostgreSQL via Prisma. All timestamps stored in UTC.

---

## Entity: Organizer

Authenticated user who creates and manages events.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID (PK) | |
| email | string | Unique (global, for login) |
| passwordHash | string | Never logged (Principle IV) |
| displayName | string | |
| createdAt / updatedAt | timestamp | |

**Relationships**: 1 Organizer → many Events (owner).

**Rules**: Login email unique. An organizer may only act on events they own (FR-005, FR-018, US5 access denial).

---

## Entity: Event

A technology event open for registration.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID (PK) | |
| organizerId | UUID (FK → Organizer) | owner |
| name | string | required |
| type | enum: CONFERENCE \| MEETUP \| WORKSHOP | FR-002 |
| startsAt / endsAt | timestamp | date + time |
| timeZone | string (IANA) | for local display + 24h window (D11) |
| location | string | |
| agenda | text/structured | FR-002, included in confirmation email |
| totalCapacity | int (>0) | hard ceiling (FR-004) |
| status | enum: DRAFT \| OPEN \| CLOSED \| CONCLUDED | gates registration & anonymization |
| createdAt / updatedAt | timestamp | |

**Relationships**: 1 Event → many TicketTypes; 1 Event → many Registrations.

**Rules**:
- Sum of TicketType.quota MUST be ≤ totalCapacity (FR-004, edge case).
- Confirmed registrations across all types MUST NOT exceed totalCapacity (SC-003).
- Registration only allowed when status = OPEN and now < endsAt (edge case: register after conclusion).

**State transitions**: DRAFT → OPEN → CLOSED → CONCLUDED. Reaching CONCLUDED triggers anonymization (FR-026).

---

## Entity: TicketType

A category of admission within an event.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID (PK) | |
| eventId | UUID (FK → Event) | |
| category | enum: GENERAL \| STUDENT \| SPEAKER \| SPONSOR | FR-003 |
| name | string | display label |
| quota | int (≥0) | per-type limit (FR-004) |
| requiresStudentId | bool | true for STUDENT (FR-010) |

**Relationships**: 1 TicketType → many Registrations; 1 TicketType → many WaitlistEntries.

**Rules**: quota ≤ remaining event capacity allocation; STUDENT type sets requiresStudentId = true.

**Derived**: `confirmedCount`, `availableSlots = quota − confirmedCount − heldOffers − pendingStudentHolds`.

---

## Entity: Registration

A person's registration for a specific event. Central entity.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID (PK) | |
| eventId | UUID (FK → Event) | |
| ticketTypeId | UUID (FK → TicketType) | selected type (FR-009) |
| fullName | string | required (FR-006) — PII |
| email | string | required, valid format — PII |
| company | string | required (FR-006) |
| jobTitle | string | required (FR-006) |
| city | string | required (FR-006) |
| experienceLevel | enum: JUNIOR \| MID \| SENIOR | required (FR-006) |
| dietaryRestrictions | string? | optional (FR-007) — PII |
| tshirtSize | enum? (XS…XXL) | optional (FR-007) |
| accessibilityNeeds | string? | optional (FR-007) — PII |
| universityIdRef | string? | required when ticket requiresStudentId (FR-010) — PII |
| status | enum: PENDING_VALIDATION \| CONFIRMED \| WAITLISTED \| OFFER_PENDING \| CANCELLED \| CHECKED_IN | see transitions |
| ticketToken | string (opaque, random)? | set on confirmation; encoded in QR (D5); cleared on cancel/delete |
| checkedInAt | timestamp? | set on first valid scan (FR-016) |
| consentAcceptedAt | timestamp | explicit data-processing consent (FR-008) — required to create |
| requestedAt | timestamp | used for waitlist ordering (FR-021) |
| anonymizedAt | timestamp? | set when PII stripped (FR-026/027) |
| createdAt / updatedAt | timestamp | |

**Relationships**: belongs to Event and TicketType; 0..1 WaitlistEntry; 0..1 ConsentRecord (or inline consent fields).

**Rules**:
- **Unique (eventId, email)** among non-cancelled registrations (FR-011, SC-004); same email allowed across different events.
- Cannot be created without `consentAcceptedAt` (FR-008).
- STUDENT ticket → starts PENDING_VALIDATION, slot held (D8).
- `ticketToken` is random/opaque, unique, invalidated (nulled) on CANCELLED or anonymization (FR-027).
- PII fields cleared on deletion/anonymization; row retained for aggregates (D9).

**State transitions**:
```
(new, student)      → PENDING_VALIDATION ──approve──► CONFIRMED
(new, has capacity) → CONFIRMED                       │
(new, full)         → WAITLISTED                      │
PENDING_VALIDATION  ──reject──► CANCELLED             │
WAITLISTED ──offer──► OFFER_PENDING ──confirm(≤24h)──► CONFIRMED
OFFER_PENDING ──expire(>24h)──► CANCELLED (offer cascades to next)
CONFIRMED ──scan──► CHECKED_IN
CONFIRMED/any ──cancel──► CANCELLED (frees a spot → waitlist offer)
any ──delete/anonymize──► PII cleared, token invalidated
```

---

## Entity: WaitlistEntry

A position awaiting a spot in a specific ticket type.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID (PK) | |
| ticketTypeId | UUID (FK → TicketType) | scope of the waitlist (D7) |
| registrationId | UUID (FK → Registration) | the waiting person |
| position | int / ordered by requestedAt | FR-021 ordering |
| offerSentAt | timestamp? | when offer issued (FR-022) |
| offerExpiresAt | timestamp? | offerSentAt + 24h (FR-022, SC-006) |
| status | enum: WAITING \| OFFERED \| CONFIRMED \| EXPIRED \| RELEASED | |

**Rules**:
- Ordered strictly by `requestedAt` per ticket type (FR-021).
- Only the head entry can hold an active OFFERED state at a time per freed spot; the held spot is reserved (FR-024).
- Expiry cascades the offer to the next WAITING entry (FR-023). Deletion of a waiting/offered person releases and cascades (edge case).

---

## Entity: ConsentRecord *(may be inlined on Registration)*

Explicit acceptance of data-processing terms.

| Field | Type | Notes |
|-------|------|-------|
| registrationId | UUID (FK) | |
| acceptedAt | timestamp | FR-008 |
| termsVersion | string | which terms text was accepted |

**Note**: For v1 this can be the `consentAcceptedAt` + a terms-version field on Registration; modeled separately here for clarity/auditability.

---

## Entity: Communication (bulk email)

A message an organizer sends to a set of attendees.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID (PK) | |
| eventId | UUID (FK → Event) | |
| organizerId | UUID (FK → Organizer) | sender |
| subject / body | string / text | |
| recipientFilter | json | the filter snapshot used (FR-020) |
| sentAt | timestamp | |

---

## Entity: EventStatistic (anonymized aggregate)

Non-identifying aggregates retained after conclusion or deletion.

| Field | Type | Notes |
|-------|------|-------|
| eventId | UUID (FK → Event) | |
| dimension | enum: TICKET_TYPE \| EXPERIENCE_LEVEL \| COMPANY \| ATTENDANCE | |
| key | string | e.g. "SENIOR", "GENERAL" |
| count | int | aggregate count (SC-008) |

**Rules**: Counts MUST remain accurate after deletion/anonymization without exposing identity (FR-027, SC-008/009).

---

## Cross-cutting integrity rules (summary)

1. **Per-event email uniqueness** — composite unique index on `(eventId, email)` excluding CANCELLED (FR-011, SC-004).
2. **Capacity & quota** — confirmation transaction checks both ticket-type quota and event total capacity atomically (FR-004, SC-003).
3. **Held slots** — PENDING_VALIDATION (student) and OFFER_PENDING (waitlist) count against availability so they cannot be oversold (D7/D8).
4. **Token integrity** — `ticketToken` opaque, unique, invalidated on cancel/delete (D5, FR-017/027).
5. **PII isolation** — PII fields separable/clearable while aggregates persist (D9, FR-026/027).
6. **Time** — UTC storage; event-local interpretation for display and the 24h window (D11).

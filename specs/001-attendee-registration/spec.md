# Feature Specification: Attendee Registration for Technology Events

**Feature Branch**: `001-attendee-registration`

**Created**: 2026-06-06

**Status**: Draft

**Input**: User description: "Create a web application for attendee registration for technology events (conferences, meetups, workshops) that supports multiple simultaneous events, with attendee self-registration, configurable per-event ticket types and quotas, QR-based confirmation and check-in, authenticated organizer management, a waitlist, and data-protection (deletion + anonymization) capabilities."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Organizer creates and configures an event (Priority: P1)

An authenticated organizer creates a new technology event, sets its details (name, type, date, time, location, agenda), defines the total capacity, and configures the available ticket types (general admission, student, speaker pass, sponsor pass) each with its own quota. The event becomes open for registration.

**Why this priority**: No attendee can register until at least one event with ticket types exists. This is the foundational slice that everything else depends on.

**Independent Test**: Sign in as an organizer, create an event with a total capacity and two ticket types each with a quota, and verify the event is listed as open with the configured ticket types and remaining availability.

**Acceptance Scenarios**:

1. **Given** an authenticated organizer, **When** they submit a valid event with capacity 100 and ticket types (General: 80, Speaker: 20), **Then** the event is created and shows 100 total slots with the two ticket types and their quotas.
2. **Given** an existing event, **When** the organizer edits the agenda or increases a ticket-type quota within total capacity, **Then** the changes are saved and reflected immediately.
3. **Given** an organizer configures ticket-type quotas that sum to more than the event's total capacity, **When** they try to save, **Then** the system rejects the change and explains the quota/capacity conflict.
4. **Given** an unauthenticated visitor, **When** they attempt to create or edit an event, **Then** access is denied.

---

### User Story 2 - Attendee registers and receives a confirmation with QR code (Priority: P1)

A prospective attendee opens an event's public registration form, completes the required information, optionally provides accessibility/dietary/t-shirt preferences, selects a ticket type, accepts the data-processing terms, and submits. On success they receive a unique QR code and a confirmation email containing the event details and the QR code.

**Why this priority**: This is the core value of the product — letting people register for an event and receive a verifiable ticket. Together with US1 it forms the MVP.

**Independent Test**: For an open event with availability, submit a complete valid registration and verify a unique QR code is generated, the registration is recorded, and a confirmation email containing the event details and QR is sent.

**Acceptance Scenarios**:

1. **Given** an open event with an available general-admission slot, **When** an attendee submits the form with all required fields and accepts the terms, **Then** the registration is confirmed, a unique QR code is generated, and a confirmation email with event details and the QR is sent.
2. **Given** an attendee who does not accept the data-processing terms, **When** they attempt to submit, **Then** submission is blocked and the missing consent is indicated.
3. **Given** an email already registered for this event, **When** the same email is used again for the same event, **Then** registration is rejected as a duplicate for that event.
4. **Given** an email already registered for a different event, **When** that email registers for this event, **Then** registration is allowed (uniqueness is per event, not global).
5. **Given** a student ticket type, **When** an attendee selects it, **Then** they must provide a university ID for validation before the registration can be confirmed.
6. **Given** required fields are missing or the email format is invalid, **When** the attendee submits, **Then** the form is rejected with field-level guidance and no registration is created.

---

### User Story 3 - Organizer checks attendees in by scanning QR codes (Priority: P2)

On the event day, an organizer uses a mobile interface to scan attendees' QR codes. A valid first scan marks the attendee as present and records the check-in time. Repeated scans of the same code are recognized and do not create a second check-in.

**Why this priority**: Check-in is the on-site payoff of registration, but it depends on registrations (US2) already existing. High value, but not part of the minimal "can people register?" slice.

**Independent Test**: Scan a valid registered QR once and confirm attendance is marked with a timestamp; scan the same QR again and confirm the system reports an already-checked-in state without duplicating the record.

**Acceptance Scenarios**:

1. **Given** a valid QR for a confirmed registration, **When** an organizer scans it for the first time, **Then** the attendee is marked present and the check-in time is recorded.
2. **Given** an attendee already checked in, **When** their QR is scanned again, **Then** the system indicates they are already checked in and does not record a second check-in.
3. **Given** a QR that is invalid, unknown, or belongs to a different event, **When** it is scanned, **Then** the system rejects it with a clear message and records no check-in.

---

### User Story 4 - Waitlist fills cancelled spots automatically (Priority: P2)

When a ticket type reaches its quota, further registrations for that ticket type join a waitlist ordered by request time. When a confirmed registration is cancelled and frees a spot, the first person on the waitlist for that ticket type is automatically notified and given a 24-hour window to confirm. If they do not confirm in time, the offer passes to the next person on the list.

**Why this priority**: Improves utilization and attendee experience for popular events, but the product is usable without it (registrations simply close when full).

**Independent Test**: Fill a ticket type to its quota, add one more registration (which joins the waitlist), cancel a confirmed registration, and verify the first waitlisted person receives a confirmation offer with a 24-hour deadline.

**Acceptance Scenarios**:

1. **Given** a ticket type at full quota, **When** a new person registers for it, **Then** they are placed on the waitlist with a position based on request time and informed they are waitlisted.
2. **Given** a non-empty waitlist for a ticket type, **When** a confirmed registration for that ticket type is cancelled, **Then** the first waitlisted person is notified with a 24-hour window to confirm and the freed spot is held for them.
3. **Given** a waitlisted person who received an offer, **When** they confirm within 24 hours, **Then** they become a confirmed registrant and receive their QR and confirmation email.
4. **Given** a waitlisted person who received an offer, **When** the 24-hour window passes without confirmation, **Then** the offer expires and the next person on the waitlist is offered the spot.

---

### User Story 5 - Organizer manages the attendee list (Priority: P3)

An authenticated organizer views the attendee list for an event, filters it (by ticket type, company, experience level, and attendance status), exports the filtered results to CSV, and sends bulk email communications to attendees.

**Why this priority**: Valuable operational tooling for organizers, but registrations and check-in can function without it.

**Independent Test**: With several registrations on an event, apply a combination of filters, verify only matching attendees are shown, export to CSV and confirm the file contents match the filtered view, and send a bulk email to the filtered set.

**Acceptance Scenarios**:

1. **Given** an event with attendees across multiple ticket types and levels, **When** the organizer filters by ticket type and attendance status, **Then** only matching attendees are listed.
2. **Given** a filtered attendee list, **When** the organizer exports to CSV, **Then** the downloaded file contains exactly the filtered attendees and their relevant fields.
3. **Given** a filtered attendee list, **When** the organizer sends a bulk email, **Then** the message is delivered to each attendee in the current filtered set.
4. **Given** an organizer, **When** they access an event they do not manage, **Then** access is denied.

---

### User Story 6 - Attendee data protection: deletion and post-event anonymization (Priority: P2)

An attendee can request deletion of their personal data at any time. After an event has concluded, the system retains only anonymized statistical data, removing personally identifying information.

**Why this priority**: Legally and ethically important for handling personal data; not part of the minimal registration loop but required before processing real personal data at scale.

**Independent Test**: Submit a deletion request for a registered attendee and confirm their personal data is removed while aggregate event statistics remain; conclude an event and confirm remaining records are anonymized.

**Acceptance Scenarios**:

1. **Given** a registered attendee, **When** they request deletion of their data, **Then** their personal data is removed and they can no longer be personally identified in the system.
2. **Given** an attendee whose data was deleted, **When** event statistics are computed, **Then** their participation still counts in anonymized aggregates without exposing their identity.
3. **Given** an event that has concluded, **When** post-event retention runs, **Then** only anonymized statistical data is retained and personally identifying attendee details are removed.

---

### Edge Cases

- **Concurrent last-slot registrations**: Two attendees submit for the final remaining slot of a ticket type at the same time — only one is confirmed; the other is either waitlisted or rejected as full, never double-counted.
- **Total capacity vs. ticket quotas**: A ticket type still has quota but the event's total capacity is already reached, or quotas are reduced below current registrations — the system must define and enforce which limit governs and never confirm beyond total capacity.
- **Email delivery failure**: The confirmation or waitlist-offer email fails to send — the registration/offer state must remain consistent and the attendee must have a way to retrieve their QR/details.
- **QR for a cancelled or deleted registration**: A previously valid QR is scanned after cancellation or data deletion — it must be rejected.
- **Waitlist offer race with manual changes**: A spot frees up while the organizer simultaneously reduces the quota, or multiple cancellations free multiple spots — offers must respect remaining real availability and waitlist order.
- **Deletion request mid-waitlist**: An attendee on the waitlist (or holding an active offer) requests data deletion — they are removed from the waitlist and any held offer is released to the next person.
- **Registration after event start/conclusion**: An attendee attempts to register for an event that has already concluded or is closed — registration is rejected.
- **Student ID validation pending**: A student-ticket registration is submitted but the university ID has not yet been validated — the slot handling (held vs. not counted) must be clearly defined.

## Requirements *(mandatory)*

### Functional Requirements

**Events & Organizers**

- **FR-001**: System MUST allow authenticated organizers to create, edit, and manage multiple events that can run simultaneously.
- **FR-002**: System MUST allow organizers to define per event: name, event type (conference/meetup/workshop), date, time, location, and agenda.
- **FR-003**: System MUST allow organizers to set a total capacity per event and to configure the available ticket types from: general admission, student, speaker pass, sponsor pass.
- **FR-004**: System MUST allow each ticket type to have its own quota, and MUST prevent the sum of confirmed registrations from exceeding the event's total capacity and each ticket type's quota.
- **FR-005**: System MUST restrict event creation, editing, attendee-list access, and bulk communication to authenticated organizers, and MUST deny these actions to unauthenticated users.

**Attendee Registration**

- **FR-006**: System MUST provide a registration form per event collecting required fields: full name, email address, company/organization, job title/role, city of origin, and technical experience level (junior, mid, senior).
- **FR-007**: System MUST allow attendees to optionally provide dietary restrictions, t-shirt size, and accessibility needs.
- **FR-008**: System MUST require the attendee to explicitly accept the personal-data-processing terms before the registration can be submitted, and MUST record that consent.
- **FR-009**: System MUST allow the attendee to select one ticket type that is configured and available for the event.
- **FR-010**: System MUST require a university ID for student-ticket registrations and MUST validate it before confirming the registration.
- **FR-011**: System MUST enforce that an attendee's email is unique per event (no two confirmed/waitlisted registrations for the same event share an email), while allowing the same email to register across different events.
- **FR-012**: System MUST validate input (required fields present, valid email format) and reject invalid submissions with field-level guidance without creating a registration.

**Confirmation & Check-in**

- **FR-013**: On successful registration, System MUST generate a unique QR code tied to that registration.
- **FR-014**: System MUST send a confirmation email containing the event details (date, time, location, agenda) and the QR code.
- **FR-015**: System MUST provide a mobile-friendly interface for organizers to scan attendee QR codes to mark attendance.
- **FR-016**: System MUST record the check-in time on the first valid scan and MUST prevent duplicate check-ins for the same registration.
- **FR-017**: System MUST reject scans of invalid, unknown, cancelled, or cross-event QR codes without recording a check-in.

**Attendee List Management**

- **FR-018**: System MUST let organizers view the attendee list for their events and filter by ticket type, company, experience level, and attendance status.
- **FR-019**: System MUST let organizers export the (filtered) attendee list to CSV.
- **FR-020**: System MUST let organizers send bulk email communications to the (filtered) set of attendees.

**Waitlist**

- **FR-021**: When a ticket type reaches its quota, System MUST place subsequent registrations for that ticket type on a waitlist ordered by request date/time, and MUST inform the registrant they are waitlisted.
- **FR-022**: When a spot for a ticket type becomes available (e.g., via cancellation), System MUST automatically notify the first eligible person on that ticket type's waitlist and grant a 24-hour window to confirm.
- **FR-023**: System MUST confirm a waitlisted person (issuing QR and confirmation email) if they accept within the 24-hour window, and MUST pass the offer to the next person if the window expires without confirmation.
- **FR-024**: System MUST hold the freed spot for the person currently holding an active offer so it is not given to anyone else during their window.

**Data Protection**

- **FR-025**: System MUST allow an attendee to request deletion of their personal data at any time and MUST remove their personally identifying information upon such request.
- **FR-026**: After an event has concluded, System MUST retain only anonymized statistical data and MUST remove personally identifying attendee details.
- **FR-027**: System MUST ensure deleted/anonymized attendees still contribute to aggregate statistics without being personally identifiable, and MUST invalidate any QR codes tied to deleted registrations.

### Key Entities *(include if feature involves data)*

- **Event**: A technology event open for registration. Attributes: name, type (conference/meetup/workshop), date, time, location, agenda, total capacity, status (open/closed/concluded). Owns ticket types and registrations.
- **Ticket Type**: A category of admission within an event (general admission, student, speaker pass, sponsor pass). Attributes: name/category, quota, special requirements (e.g., student ID required). Belongs to one event.
- **Organizer**: An authenticated user who creates and manages events and their attendees. Related to the events they manage.
- **Attendee / Registration**: A person's registration for a specific event. Attributes: full name, email, company/organization, job title/role, city of origin, experience level, optional dietary restrictions / t-shirt size / accessibility needs, consent record, selected ticket type, status (confirmed/waitlisted/offer-pending/cancelled/checked-in), QR code reference, check-in time, request date/time. Email unique per event.
- **University ID Validation**: Evidence/record supporting a student-ticket registration, with a validation outcome.
- **Waitlist Entry**: A position for a person awaiting a spot in a specific ticket type, ordered by request time, with optional active offer state and a confirmation deadline.
- **QR Code / Ticket**: A unique token tied to a confirmed registration, used for check-in; invalidated on cancellation/deletion.
- **Consent Record**: The attendee's explicit acceptance of data-processing terms, with timestamp.
- **Communication / Bulk Email**: A message an organizer sends to a set of attendees.
- **Anonymized Statistic**: Aggregate, non-identifying data retained after an event concludes or after a deletion request.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An attendee can complete a registration (from opening the form to receiving confirmation) in under 3 minutes.
- **SC-002**: 100% of confirmed registrations result in a unique QR code and a confirmation email containing the event details and QR.
- **SC-003**: The system never confirms more attendees than the event's total capacity or any ticket type's quota, even under simultaneous last-slot registrations (0 overbookings).
- **SC-004**: Email uniqueness is enforced per event with 0 duplicate confirmed registrations for the same email on the same event, while the same email can register across multiple events.
- **SC-005**: At check-in, a valid QR is processed and attendance recorded in under 5 seconds per scan, and duplicate scans never produce a second check-in.
- **SC-006**: When a spot frees up, the first eligible waitlisted person is notified within 5 minutes and is given exactly a 24-hour confirmation window before the offer passes on.
- **SC-007**: An organizer can produce a filtered attendee list and export it to CSV in under 1 minute, with the CSV matching the on-screen filtered set exactly.
- **SC-008**: 100% of data-deletion requests result in removal of personally identifying information, while aggregate event statistics remain available and non-identifying.
- **SC-009**: After an event concludes, no personally identifying attendee data remains beyond what the attendee has been told is retained; only anonymized statistics persist.
- **SC-010**: The platform supports multiple events running on the same dates concurrently without registrations or check-ins from one event affecting another.

## Assumptions

- **Organizer identity & scope**: Organizers authenticate with the application (standard email/password session or equivalent). Each organizer manages their own events; organizers cannot view or modify events they do not own unless explicitly granted. A super-admin/role hierarchy beyond "organizer" is out of scope for v1.
- **Self-service onboarding**: How organizer accounts are created/provisioned (self sign-up vs. invitation) is out of scope for this feature; organizer accounts are assumed to exist.
- **Student ID validation**: University ID validation is treated as an organizer-reviewed (manual) step by default — the attendee submits identifying ID information and the registration is confirmed once validated. Automated/third-party verification is out of scope for v1.
- **Capacity governance**: The event's total capacity is the hard ceiling; the sum of ticket-type quotas may be configured up to (not exceeding) the total capacity. Confirmed registrations are bounded by both the per-type quota and the total capacity.
- **Cancellation**: Spots are freed for the waitlist via cancellation (by the attendee or organizer); the exact cancellation UI/flow is assumed to be a simple cancel action and is in scope only insofar as it triggers waitlist offers.
- **Waitlist scope**: The waitlist operates per ticket type within an event. Offers cascade strictly in request-time order.
- **Notifications**: Confirmation, waitlist offers, and bulk communications are delivered by email. SMS/push channels are out of scope for v1.
- **Time zones**: Event date/time and the 24-hour confirmation window are interpreted in the event's local time zone; the system records timestamps unambiguously.
- **Data-processing terms**: The legal text of the data-processing terms is provided by the organizer/business; this feature only requires explicit acceptance and recording of consent.
- **Anonymized statistics**: "Anonymized statistical data" means non-identifying aggregates (e.g., counts by ticket type, experience level, company, attendance rate) that cannot be traced back to an individual.
- **Platform**: Attendee registration and organizer management are web-based; the check-in/scan interface is mobile-friendly (usable from a phone browser or mobile device camera).

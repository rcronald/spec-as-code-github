## /speckit.specify
```
/speckit.specify Create a web application for attendee registration for technology events (conferences, meetups, workshops) that supports multiple simultaneous events.

ATTENDEE REGISTRATION:
Attendees register by completing: full name, email address, company or organization, job title or role, city of origin, and technical experience level (junior, mid, senior). They optionally indicate dietary restrictions, t-shirt size, and accessibility needs. They must explicitly accept the personal data processing terms before submitting the form.

TICKET TYPES:
Registration must allow choosing between ticket types configurable per event: general admission, student (requires university ID validation), speaker pass, sponsor pass. Each type has its own quota within the event's total capacity.

CONFIRMATION AND CHECK-IN:
Upon successful registration, the system generates a unique QR code and sends a confirmation email with the event details(date, time, location, agenda, attached QR code). The attendee's email must be unique per event. An attendee can be registered for multiple events with the same email.

On the day of the event, organizers scan the QR code from a mobile interface to mark attendance. The system prevents duplicate scans and records the check-in time.

ORGANIZER MANAGEMENT:
Authenticated organizers can: create and edit events, configure capacity and ticket types, view the attendee list with filters (ticket type, company, level, attendance status) export to CSV and send bulk email communications.

WAITLIST:
When a ticket type reaches its quota, new registrations enter a waitlist ordered by request date. If a spot becomes available (through cancellation), the first attendee on the list receives an automatic notification with a 24-hour window to confirm.

DATA PROTECTION:
Attendees can request deletion of their data at any time. The system retains only anonymized statistical data after the event has concluded.
```
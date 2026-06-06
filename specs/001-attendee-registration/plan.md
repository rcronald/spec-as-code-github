# Implementation Plan: Attendee Registration for Technology Events

**Branch**: `001-attendee-registration` | **Date**: 2026-06-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-attendee-registration/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

A web platform that lets authenticated organizers run multiple simultaneous technology events and lets attendees self-register for them. Core flow: organizer configures an event with a total capacity and per-type ticket quotas → attendee registers (with explicit data-processing consent) → system issues a unique QR code and a confirmation email → organizers scan QR codes on a mobile interface to record check-in. Supporting flows: per-ticket-type waitlist with automatic 24-hour confirmation offers, organizer attendee-list management (filters, CSV export, bulk email), and data protection (on-demand deletion and post-event anonymization).

**Technical approach**: A NestJS (TypeScript) modular backend exposing a REST API documented with OpenAPI/Swagger, backed by PostgreSQL via Prisma. Each domain is an isolated feature module (Auth, Events, TicketTypes, Registrations, CheckIn, Waitlist, Notifications, DataProtection). A separate TypeScript SPA frontend (React + Vite) provides the public registration form, the organizer console, and the mobile-friendly QR scanner. Email and QR generation are encapsulated behind provider-agnostic services. Background processing handles waitlist offer expiry and post-event anonymization.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js 22 LTS (pinned via `.nvmrc` + `engines`)

**Primary Dependencies**: NestJS 11 (backend); Prisma ORM; `class-validator`/`class-transformer` (DTO validation); `@nestjs/swagger` (OpenAPI); `@nestjs/passport` + JWT (organizer auth); `nestjs-pino` (structured logging); `@nestjs/terminus` (health); `helmet` + `@nestjs/throttler` (security); a QR generation library; an email transport behind a provider-agnostic interface (SMTP/provider); React 18 + Vite + TypeScript (frontend) with a QR-scanning component.

**Storage**: PostgreSQL (relational; enforces per-event email uniqueness, quotas/capacity, and ordered waitlist via transactional constraints). Prisma migrations are versioned.

**Testing**: Jest for unit tests; `@nestjs/testing` + Supertest for integration/e2e; Prisma against a disposable Postgres (test container / ephemeral schema) for deterministic data tests. Frontend: Vitest + Testing Library. Coverage gate ≥ 80%.

**Target Platform**: Linux server (containerized) for the API; modern web browsers for the organizer console and registration form; mobile browser (phone camera) for the check-in scanner.

**Project Type**: Web application (frontend + backend).

**Performance Goals**: Registration completes end-to-end in < 3 min (SC-001); QR check-in processed in < 5 s/scan (SC-005); waitlist offer dispatched within 5 min of a freed spot (SC-006); CSV export in < 1 min (SC-007). Target sustained API latency well under these limits (p95 < 300 ms for interactive endpoints).

**Constraints**: Zero overbooking under concurrent last-slot registrations (SC-003) — enforced with DB-level transactions/atomic quota checks. Email uniqueness scoped per event (SC-004). 24-hour waitlist confirmation window enforced server-side. No personally identifying data in logs (constitution IV); deletion/anonymization must be irreversible while preserving aggregates (SC-008/009).

**Scale/Scope**: Multiple concurrent events; design target on the order of dozens of simultaneous events and thousands of registrations per event without cross-event interference (SC-010). 6 user stories, 27 functional requirements, ~10 core entities.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Derived from `.specify/memory/constitution.md` v1.0.0:

| Principle | Gate | Plan compliance |
|-----------|------|-----------------|
| **I. Modular Architecture & Separation of Concerns** | Cohesive feature modules; Controller→Service→Repository; DI; explicit imports/exports; no circular deps | ✅ One NestJS module per domain (Auth, Events, TicketTypes, Registrations, CheckIn, Waitlist, Notifications, DataProtection, Health). Controllers hold no business logic; services own logic; Prisma access wrapped in repository providers. Cross-module use via exported providers only. |
| **II. Code Quality & Strict Typing** | TS `strict`; no unjustified `any`; ESLint+Prettier CI gate; typed DTOs; consistent naming | ✅ `strict: true`; ESLint+Prettier as CI gate; every endpoint has request/response DTOs; kebab-case files, PascalCase classes. |
| **III. Rigorous Testing (NON-NEGOTIABLE)** | Unit tests for logic; integration/e2e for endpoints/contracts; ≥80% coverage, non-decreasing; deterministic | ✅ Jest unit tests per service; Supertest e2e per controller/contract; disposable Postgres for data tests; coverage gate ≥80% in CI. |
| **IV. Security by Design** | `ValidationPipe` whitelist; env config validated at startup; Guards for authz; no sensitive data in logs; `npm audit`; Helmet/CORS/rate-limit | ✅ Global `ValidationPipe` (whitelist + forbidNonWhitelisted); `@nestjs/config` with validated schema (fail-fast); JWT Guards on organizer routes; Helmet, explicit CORS, `@nestjs/throttler`; logger redaction of PII; `npm audit` in CI. |
| **V. Observability & Error Handling** | Structured logging + correlation id; centralized Exception Filters; no stack-trace leakage; health checks | ✅ `nestjs-pino` JSON logs with request-scoped correlation id (PII redacted); global exception filter → consistent error contract; `@nestjs/terminus` `/health` (DB readiness). |

**Technology Constraints check**: Node LTS pinned ✅; NestJS latest stable ✅; single package manager + committed lockfile ✅; `@nestjs/config` validated schema ✅; Prisma with versioned migrations ✅; OpenAPI/Swagger ✅.

**Result**: PASS — no violations. Complexity Tracking section intentionally omitted (nothing to justify).

## Project Structure

### Documentation (this feature)

```text
specs/001-attendee-registration/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── openapi.yaml      # REST API contract
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
backend/                          # NestJS API
├── src/
│   ├── main.ts                   # bootstrap: ValidationPipe, Helmet, CORS, Swagger, Pino
│   ├── app.module.ts
│   ├── config/                   # @nestjs/config + validated env schema
│   ├── common/                   # exception filters, interceptors, guards, decorators, logger
│   ├── prisma/                   # PrismaService + module
│   └── modules/
│       ├── auth/                 # organizer authentication (JWT, guards)
│       ├── events/               # event CRUD, capacity
│       ├── ticket-types/         # per-event ticket types + quotas
│       ├── registrations/        # attendee registration, consent, QR issuance, uniqueness
│       ├── check-in/             # QR scan + attendance, duplicate prevention
│       ├── waitlist/             # waitlist entries, offers, 24h expiry
│       ├── notifications/        # email + QR generation (provider-agnostic)
│       ├── attendees-admin/      # list filters, CSV export, bulk email
│       ├── data-protection/      # deletion requests + post-event anonymization
│       └── health/               # @nestjs/terminus
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── test/                         # e2e (Supertest)
└── package.json

frontend/                         # React + Vite SPA (TypeScript)
├── src/
│   ├── components/
│   ├── pages/
│   │   ├── register/             # public registration form
│   │   ├── organizer/            # console: events, attendees, filters/export/email
│   │   └── checkin/              # mobile-friendly QR scanner
│   ├── services/                 # API client (typed against the OpenAPI contract)
│   └── lib/
└── tests/                        # Vitest + Testing Library
```

**Structure Decision**: Web application (Option 2). The constitution mandates a NestJS/TypeScript backend, so the backend is the primary, fully-specified surface (feature modules under `backend/src/modules`). A separate React + Vite TypeScript SPA in `frontend/` delivers the three UI surfaces (registration form, organizer console, mobile scanner) and consumes the backend's OpenAPI contract. The two deploy independently; the contract in `contracts/openapi.yaml` is the boundary.

## Complexity Tracking

> No constitution violations — section intentionally left empty.

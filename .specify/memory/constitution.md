<!--
SYNC IMPACT REPORT
==================
Version change: (template, unversioned) → 1.0.0
Bump rationale: MAJOR — initial ratification of a concrete constitution from the
  template placeholders (first governed version).

Principles defined:
  I.   Modular Architecture and Separation of Concerns
  II.  Code Quality and Strict Typing
  III. Rigorous Testing (NON-NEGOTIABLE)
  IV.  Security by Design
  V.   Observability and Error Handling

Sections defined:
  - Technology Constraints (Tech Stack & Constraints)
  - Development Workflow (Development Workflow & Quality Gates)
  - Governance

Templates reviewed:
  ✅ .specify/templates/plan-template.md  — "Constitution Check" gate is constitution-driven
       (no hard-coded principles); no edit required.
  ✅ .specify/templates/spec-template.md  — no mandatory sections affected; no edit required.
  ✅ .specify/templates/tasks-template.md — task categories are generic; no edit required.

Deferred TODOs: none.
-->

# Spec-as-Code (Node.js + NestJS) Constitution

## Core Principles

### I. Modular Architecture and Separation of Concerns

Code MUST be organized into cohesive NestJS modules, each with a single
responsibility and a clear boundary (feature module). Layers MUST be separated:
**Controllers** (entry/HTTP, no business logic) → **Services** (business logic)
→ **Repositories/Providers** (data access). NestJS dependency injection MUST be
used instead of manual instantiation or global singletons. Dependencies between
modules MUST be explicit via `imports/exports`; circular dependencies are
prohibited.

**Rationale**: Modularity keeps the system testable, replaceable, and scalable;
mixing layers or creating hidden coupling degrades maintainability.

### II. Code Quality and Strict Typing

TypeScript MUST run in `strict` mode (`strict: true`); the explicit `any` type
is prohibited except with a justification documented in the PR. ESLint and
Prettier MUST pass without errors before any merge (CI gate). DTOs MUST type all
inputs/outputs; naming conventions MUST be consistent (PascalCase for classes,
camelCase for variables/methods, kebab-case for files). Functions and modules
MUST be small and focused; unnecessary complexity MUST be justified (YAGNI
principle).

**Rationale**: Strict typing and automated linting eliminate an entire class of
errors at compile time and guarantee a uniform style.

### III. Rigorous Testing (NON-NEGOTIABLE)

All business logic MUST have unit tests (Jest). Endpoints and contracts MUST
have integration/e2e tests (`@nestjs/testing` + Supertest). Overall coverage
MUST be ≥ 80% and MUST NOT decrease relative to the base branch. Tests MUST be
deterministic (no real network/time dependencies; use mocks/test containers). A
PR that reduces coverage or introduces flaky tests MUST be rejected.

**Rationale**: Automated tests are the safety net that allows refactoring and
deploying with confidence; without them, regression is inevitable.

### IV. Security by Design

All external input MUST be validated and sanitized with `class-validator` +
`ValidationPipe` (whitelist + `forbidNonWhitelisted`). Secrets (keys, DB,
tokens) MUST come from environment variables validated at startup and MUST NEVER
be in the repository. Authentication/authorization MUST be applied via Guards;
sensitive data MUST NOT be written to logs. Dependencies MUST be audited
(`npm audit`) and OWASP Top 10 practices MUST be observed (rate limiting, secure
headers with Helmet, explicit CORS).

**Rationale**: Security must be built in from the design, not added afterward;
the most common breaches come from validation gaps and secret injection.

### V. Observability and Error Handling

Logging MUST be structured (JSON, e.g. Pino/Nest Logger) and include a
correlation identifier per request. Errors MUST be handled through centralized
Exception Filters that return consistent responses; unhandled exceptions MUST
NOT leak stack traces to the client. Services MUST expose a health check
endpoint (`@nestjs/terminus`). Every critical operation (failures, anomalous
latencies) MUST be observable via logs or metrics.

**Rationale**: A system that cannot be observed cannot be operated or debugged;
consistent error handling protects both the client and diagnostics.

## Technology Constraints

- **Runtime**: Node.js on an active LTS version; the version MUST be pinned in
  `.nvmrc`/`engines` in `package.json`.
- **Framework**: NestJS (latest supported stable major) with TypeScript.
- **Package manager**: a single one per project (npm or pnpm), with a versioned
  and committed lockfile.
- **Configuration**: managed with `@nestjs/config` and a validated schema (Joi or
  `class-validator`); fail at startup if required configuration is missing.
- **Persistence**: data access via a typed ORM/Query Builder (e.g. Prisma or
  TypeORM); migrations MUST be versioned and applied reproducibly.
- **API**: contracts documented with OpenAPI/Swagger (`@nestjs/swagger`).

## Development Workflow

- **Branches**: work on feature branches; merge to `main` only via Pull Request.
- **Quality Gates (CI)**: every PR MUST pass — build, lint, typecheck, tests, and
  the coverage threshold — before it can be merged.
- **Code Review**: at least one approval; the reviewer MUST verify compliance
  with this constitution, not just functional correctness.
- **Commits**: conventional messages (Conventional Commits) recommended to
  enable automated versioning and changelog.
- **Documentation**: any change affecting the API or configuration MUST update
  the corresponding documentation in the same PR.

## Governance

This constitution **supersedes** any other practice or individual preference.
Amendments MUST be documented in this file via a PR that includes the rationale,
the version change, and, if applicable, a migration plan.

**Versioning policy (SemVer)**:
- **MAJOR**: removal or backward-incompatible redefinition of
  principles/governance.
- **MINOR**: addition of a new principle or section, or material expansion of
  existing guidance.
- **PATCH**: clarifications, wording, and non-semantic corrections.

**Compliance**: all PRs and reviews MUST verify conformance with these
principles. Any deviation or added complexity MUST be explicitly justified in
the PR; whatever cannot be justified must be rejected. Automated tooling (lint,
tests, audit, coverage) is the preferred enforcement mechanism over manual
inspection.

**Version**: 1.0.0 | **Ratified**: 2026-06-06 | **Last Amended**: 2026-06-06

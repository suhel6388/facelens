# Technical Stack & Architecture

## AI Face Similarity Search SaaS --- pnpm Monorepo

**Document version:** 1.0\
**Package manager:** pnpm\
**Monorepo:** Turborepo\
**Frontend:** Next.js + React + TypeScript\
**API:** Node.js + Express + TypeScript\
**AI service:** Python + FastAPI\
**Database:** PostgreSQL
**Orm** Prisma V07

---

## 1. Architecture overview

Use a pnpm workspace managed by Turborepo. Keep the web application,
API, and AI service independently deployable.

```text
face-similarity-platform/
├── apps/
│   ├── web/                 # Next.js App Router
│   ├── api/                 # Express REST API
│   └── ai-service/          # Python FastAPI service
├── packages/
│   ├── ui/                  # Shared React UI components
│   ├── types/               # Shared TypeScript types
│   ├── validation/          # Shared Zod schemas
│   ├── database/            # Prisma schema and client
│   ├── eslint-config/
│   └── typescript-config/
├── infrastructure/
│   ├── docker/
│   └── nginx/
├── docs/
├── docker-compose.yml
├── pnpm-workspace.yaml
├── turbo.json
├── package.json
├── pnpm-lock.yaml
└── .env.example
```

## 2. Package manager and workspace rules

Use pnpm exclusively. Do not use npm or Yarn. Commit `pnpm-lock.yaml`.
Do not commit `node_modules`, build output, secrets, or local
environment files.

### `pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### Root `package.json`

```json
{
  "name": "face-similarity-platform",
  "private": true,
  "packageManager": "pnpm@10",
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "lint": "turbo lint",
    "typecheck": "turbo typecheck",
    "test": "turbo test",
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  },
  "devDependencies": {
    "prettier": "^3",
    "turbo": "^2",
    "typescript": "^5"
  }
}
```

Pin the exact pnpm version approved for the project and keep it
consistent in CI and Docker.

### `turbo.json`

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "dev": {
      "cache": false,
      "persistent": true
    },
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**"]
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "typecheck": {
      "dependsOn": ["^typecheck"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    }
  }
}
```

## 3. Frontend stack --- `apps/web`

Concern Technology

---

Framework Next.js App Router
UI library React
Language TypeScript
Styling Tailwind CSS
Components shadcn/ui
Icons Lucide React
Animation Framer Motion
Forms React Hook Form
Validation Zod
Server state TanStack Query
Client state Zustand (only where needed)
Tables TanStack Table
Charts Recharts
Notifications Sonner
Testing Vitest + Testing Library
E2E Playwright

### Frontend conventions

- Use Server Components by default.
- Add `"use client"` only for interactive components.
- Keep API calls in a dedicated service/client layer.
- Validate form input with shared schemas where practical.
- Do not expose secrets through `NEXT_PUBLIC_` variables.
- Do not place authorization logic only in client components.
- Use server-side route protection and enforce permissions again in
  the API.

## 4. Backend stack --- `apps/api`

---

Concern Technology

---

Runtime Node.js LTS

Framework Express

Language TypeScript

ORM Prisma

Database PostgreSQL

Validation Zod

Authentication Secure session or short-lived
access token + refresh strategy

Password hashing Argon2id or bcrypt

Queue BullMQ

Cache Redis

Logging Pino or Winston

API documentation OpenAPI

Testing Jest or Vitest + Supertest
-----------------------------------------------------------------------

### Backend architecture

```text
apps/api/src/
├── config/
├── modules/
│   ├── auth/
│   ├── users/
│   ├── workspaces/
│   ├── collections/
│   ├── consent/
│   ├── uploads/
│   ├── searches/
│   ├── billing/
│   └── admin/
├── middleware/
├── queues/
├── workers/
├── services/
├── lib/
├── app.ts
└── server.ts
```

Each business module should contain: - Route definitions. -
Controller. - Service/use-case layer. - Repository/data access where
useful. - Validation schemas. - Unit and integration tests.

Keep controllers thin. Put business rules in services. Keep tenant
authorization in the server-side request path.

## 5. AI service --- `apps/ai-service`

Concern Technology

---

Runtime Python
API FastAPI
Validation Pydantic
Image handling Pillow
Image processing OpenCV
Task execution Worker process / queue consumer
Similarity index FAISS, only for approved private collections
Testing Pytest

The AI service is an internal processing component, not a public
endpoint.

Requirements: - Accept jobs only from authenticated backend workers. -
Verify collection authorization before processing. - Process only
eligible, consented images. - Isolate each workspace's index and
access. - Avoid logging image payloads or biometric representations. -
Support deletion and index rebuild. - Return candidate references and
similarity estimates, not identity claims. - Never connect to public-web
crawlers or social media scraping systems.

Before selecting a face-analysis model or library, review its license,
training-data terms, security posture, and applicable legal
requirements.

## 6. Database and data access

Use PostgreSQL with Prisma.

Core entities: - User - Workspace - WorkspaceMember - Session -
Collection - CollectionImage - ConsentRecord - Search - SearchResult -
Subscription - Payment - AuditLog

Database conventions: - UUID primary keys. - `createdAt` and `updatedAt`
timestamps. - Foreign keys and appropriate indexes. - Tenant/workspace
ID on tenant-owned records. - Unique constraints for account
identifiers. - Explicit cascade/restrict behavior. - Migrations
committed to source control.

Do not store original image files directly in PostgreSQL. Store private
object-storage keys and metadata. Treat face-derived
templates/embeddings as highly sensitive data and apply strict access,
retention, and deletion controls.

## 7. File storage

Use private S3-compatible object storage or a provider with private
buckets and short-lived signed URLs.

Requirements: - No public bucket access. - Validate MIME type and file
signature. - Set file-size and image-dimension limits. - Generate random
storage keys. - Strip EXIF metadata when appropriate. - Scan uploads
where supported. - Use short-lived signed URLs. - Delete original files,
previews, and derived data under the retention policy. - Never trust the
client-provided filename or content type.

## 8. Background processing

Use Redis + BullMQ for orchestration.

Example job lifecycle:

```text
queued
  -> validating
  -> processing
  -> completed

Any active state
  -> failed
  -> cancelled
  -> deleted
```

Job requirements: - Idempotent job identifiers. - Bounded retries with
backoff. - Dead-letter handling. - Timeouts. - Cancellation support. -
Progress updates. - No sensitive image content in queue payloads; pass
opaque storage references. - Verify consent and authorization again when
the worker executes. - Invalidate queued jobs when consent is withdrawn.

## 9. API design

Base path: `/api/v1`

Use REST conventions, JSON responses, consistent error envelopes,
pagination, request IDs, and OpenAPI documentation.

Example success response:

```json
{
  "data": {
    "id": "search_uuid",
    "status": "queued"
  },
  "meta": {
    "requestId": "request_uuid"
  }
}
```

Example error response:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The uploaded file is not supported."
  },
  "meta": {
    "requestId": "request_uuid"
  }
}
```

Never return internal storage paths, secrets, raw biometric templates,
or cross-tenant data.

## 10. Authentication and authorization

- Prefer secure, HttpOnly, Secure, SameSite cookies for browser
  sessions.
- Protect state-changing cookie-authenticated endpoints against CSRF.
- Hash passwords with Argon2id or bcrypt using current recommended
  settings.
- Rotate and revoke sessions.
- Implement email verification and password reset.
- Apply role-based permissions.
- Check workspace membership and resource ownership on every relevant
  request.
- Rate-limit authentication and upload endpoints.
- Log security-sensitive actions without logging secrets or biometric
  payloads.

## 11. Security and privacy

- HTTPS in all deployed environments.
- Secrets stored in deployment secret management.
- Strict CORS allowlist.
- Security headers.
- Request body and upload limits.
- Input validation on the server.
- Dependency and container vulnerability scanning.
- Private storage and least-privilege credentials.
- Encryption at rest and in transit.
- Data retention and deletion automation.
- Consent withdrawal propagation to files, derived data, caches, and
  jobs.
- Auditable privileged access.
- No public-web search, crawling, or indexing.
- No processing of minors.
- No use in consequential eligibility decisions.

Obtain qualified legal and privacy review before production processing
of face images or derived biometric data. Applicable obligations depend
on the jurisdictions, users, data subjects, and use case.

## 12. Testing strategy

### Frontend

- Component tests with Vitest and Testing Library.
- Form validation tests.
- Accessibility checks.
- Playwright E2E for registration, collection creation, upload, search
  status, results, and deletion.

### Backend

- Unit tests for services and policies.
- Supertest integration tests.
- Tenant-isolation tests.
- Authentication and authorization tests.
- Upload validation tests.
- Consent withdrawal and deletion tests.
- Queue retry and cancellation tests.

### AI service

- Pytest.
- Input validation tests.
- Synthetic test fixtures.
- Collection isolation tests.
- Deletion and index rebuild tests.
- Performance tests on approved datasets.

Do not use real people's face images as test fixtures unless the project
has a documented lawful basis and authorization. Prefer synthetic or
appropriately licensed test assets.

## 13. Local development

Prerequisites: - Node.js LTS. - Corepack. - pnpm (pinned version). -
Python supported by the AI service dependencies. - Docker Desktop.

Example commands:

```bash
# Enable Corepack
corepack enable

# Install dependencies
pnpm install

# Start infrastructure
docker compose up -d postgres redis

# Run database migrations
pnpm --filter @app/api exec prisma migrate dev

# Start all workspace apps
pnpm dev

# Build all apps
pnpm build

# Run checks
pnpm lint
pnpm typecheck
pnpm test
```

Use workspace-specific scripts for the Python service or run it through
Docker Compose. Do not pretend pnpm manages Python dependencies.

## 14. Environment variables

Root `.env.example` should document required variables without real
secrets.

```env
NODE_ENV=development

DATABASE_URL=
REDIS_URL=

SESSION_SECRET=
ACCESS_TOKEN_SECRET=
REFRESH_TOKEN_SECRET=

WEB_ORIGIN=http://localhost:3000
API_PORT=4000
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_INTERNAL_TOKEN=

OBJECT_STORAGE_ENDPOINT=
OBJECT_STORAGE_BUCKET=
OBJECT_STORAGE_REGION=
OBJECT_STORAGE_ACCESS_KEY=
OBJECT_STORAGE_SECRET_KEY=

EMAIL_FROM=
EMAIL_PROVIDER_API_KEY=

PAYMENT_PROVIDER_KEY=
PAYMENT_PROVIDER_SECRET=
```

Use separate environment files and secret stores for local, staging, and
production. Never expose server secrets through Next.js public
variables.

## 15. Deployment

Recommended independently deployable services: - Next.js web
application. - Express API. - Python AI service/worker. - PostgreSQL. -
Redis. - Private object storage.

Use Docker multi-stage builds. Run database migrations as a controlled
deployment step. Add health checks, structured logs, error monitoring,
backups, and restore tests.

Do not expose PostgreSQL, Redis, or the internal AI service directly to
the public internet.

## 16. CI/CD

Pipeline: 1. Install using frozen pnpm lockfile. 2. Format check. 3.
Lint. 4. Typecheck. 5. Unit tests. 6. Integration tests with service
containers. 7. Build affected apps/packages. 8. Container scan. 9.
Deploy to staging. 10. Run smoke tests. 11. Promote to production with
approval.

## 17. Engineering standards

- Strict TypeScript.
- ESLint and Prettier.
- Shared types and validation packages where beneficial.
- No duplicated business logic.
- No giant route/controller files.
- No secrets in Git.
- No untyped API responses.
- No `any` without documented justification.
- No client-only authorization.
- No mock results presented as real AI results.
- Every feature includes loading, empty, error, and success states.
- Every sensitive workflow includes tests.

## 18. Technical definition of done

- All pnpm workspaces install with a frozen lockfile.
- Turborepo tasks run successfully.
- Web, API, and AI services run independently.
- Database migrations are reproducible.
- Tenant isolation is verified.
- Uploads remain private.
- Consent is rechecked by background workers.
- Deletion reaches original and derived data.
- Logs contain no secrets or biometric payloads.
- Unit, integration, and E2E tests pass.
- Docker images build and health checks pass.
- Deployment and recovery instructions are documented.

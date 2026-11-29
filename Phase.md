Phase 1 — Project foundation
Start here
Goal: Create the complete monorepo architecture.

Tasks:

- Initialize pnpm workspace.
- Configure Turborepo.
- Create Next.js application.
- Create Express API application.
- Create Python FastAPI service.
- Configure shared packages.
- Configure TypeScript, ESLint and Prettier.
- Configure environment variables.
- Create Docker Compose for PostgreSQL and Redis.
  Deliverables:
- Working monorepo.
- All applications start independently.
- Shared packages resolve correctly.
- Root development scripts work.
  Phase 2 — Design system and UI foundation
  Goal: Establish consistent UI components before developing pages.

Tasks:

- Configure Tailwind CSS.
- Install shadcn/ui.
- Configure dark theme.
- Define design tokens from DESIGN.md.
- Configure typography.
- Create reusable buttons, inputs, cards and dialogs.
- Create sidebar and navbar.
- Create responsive layout.
- Add toast notifications.
  Deliverables:
- Reusable component library.
- Responsive application shell.
- Consistent design system.
  Phase 3 — Marketing website
  Goal: Build the public-facing website inspired by FaceCheck.ID's simple image-upload experience.

Pages:

- Landing page.
- Features.
- How it works.
- Pricing.
- FAQ.
- Contact.
- Privacy policy.
- Terms and conditions.
  Tasks:
- Hero section.
- Image upload preview component.
- Feature cards.
- Pricing cards.
- Responsive navigation.
- SEO metadata.
- Footer.
  Deliverables:
- Complete responsive landing page.
- Working navigation and CTAs.
  Phase 4 — Authentication system
  Goal: Implement secure user authentication.

Tasks:

- Registration.
- Login.
- Logout.
- Email verification.
- Forgot password.
- Reset password.
- Session management.
- Protected routes.
- Role-based access control.
  Roles:
- User.
- Workspace Owner.
- Admin.
  Deliverables:
- Working authentication.
- Secure sessions.
- Protected dashboard.
  Phase 5 — Database and backend foundation
  Goal: Build the Express backend architecture.

Tasks:

- Configure PostgreSQL.
- Configure Prisma.
- Create database schema.
- Create migrations.
- Configure Express middleware.
- Centralized error handling.
- Zod request validation.
- API response structure.
- Winston or Pino logging.
- Swagger/OpenAPI documentation.
  Core modules:
- Auth.
- Users.
- Workspaces.
- Collections.
- Consent.
- Uploads.
- Searches.
- Billing.
- Admin.
  Deliverables:
- Fully working API foundation.
- Database relationships.
- API documentation.
  Phase 6 — User dashboard
  Goal: Develop the main authenticated application.

Pages:

- Overview.
- New Search.
- Search History.
- Collections.
- Billing.
- Settings.
- Profile.
  Dashboard components:
- Search statistics.
- Active collections.
- Monthly usage.
- Recent activity.
- Subscription status.
- Usage chart.
  Deliverables:
- Functional dashboard.
- API-integrated widgets.
- Responsive sidebar.
  Phase 7 — Private collection management
  Goal: Allow users to manage authorized image collections.

Tasks:

- Create collection.
- Update collection.
- Delete collection.
- Collection listing.
- Collection details.
- Member permissions.
- Image enrollment.
- Authorization records.
- Consent withdrawal.
  Important: Only enroll images when the user has documented permission and the processing purpose is authorized.

Deliverables:

- Working private collections.
- Workspace-level data isolation.
- Consent management.
  Phase 8 — Image upload system
  Goal: Build a reliable and secure image upload pipeline.

Tasks:

- Drag-and-drop upload.
- Image preview.
- File validation.
- File size restrictions.
- MIME and file-signature validation.
- Image dimension validation.
- Private storage integration.
- Signed upload URLs.
- Upload progress.
- Image deletion.
- Metadata stripping where appropriate.
  Deliverables:
- Working upload system.
- Private image storage.
- Secure file management.
  Phase 9 — Search engine and background jobs
  Goal: Build the search workflow and job infrastructure.

Tasks:

- Create search API.
- Select authorized collection.
- Verify consent.
- Create search job.
- Configure Redis.
- Configure BullMQ.
- Implement worker.
- Job retry mechanism.
- Job cancellation.
- Job status updates.
  Job states:
  QUEUED
  ↓
  VALIDATING
  ↓
  PROCESSING
  ↓
  COMPLETED

FAILED / CANCELLED / DELETED

Deliverables:

- Working asynchronous processing pipeline.
- Search status tracking.
  Phase 10 — AI service integration
  Goal: Integrate the Python AI microservice.

Tasks:

- Configure FastAPI.
- Configure OpenCV.
- Implement image quality checks.
- Implement face detection.
- Implement authorized private-collection comparison.
- Configure isolated collection indexes.
- Implement similarity ranking.
- Integrate with Express workers.
- Add processing error handling.
- Implement deletion of derived data.
  Deliverables:
- Working AI processing service.
- Comparison results limited to authorized private collections.
  Use synthetic test data initially. Select and validate any face-analysis model only after reviewing its licensing, security, and privacy implications.
  Phase 11 — Search results and history
  Goal: Build the complete results experience.

Tasks:

- Search progress UI.
- Results grid.
- Similarity score display.
- Candidate image preview.
- Collection metadata.
- Sorting.
- Pagination.
- Search history.
- Search deletion.
- Empty and error states.
  Important UI wording:

"Similarity estimate" rather than "Identity confidence."

Deliverables:

- Complete search results page.
- Search history.
- Working deletion controls.
  Phase 12 — Subscription and billing
  Goal: Implement SaaS monetization.

Tasks:

- Free plan.
- Pro plan.
- Business plan.
- Subscription management.
- Usage tracking.
- Monthly limits.
- Payment integration.
- Payment verification.
- Webhook handling.
- Invoice history.
  You can integrate Razorpay when the subscription workflow is ready.

Deliverables:

- Working billing architecture.
- Backend-enforced subscription limits.
  Phase 13 — Admin dashboard
  Goal: Build platform administration.

Pages:

- Admin overview.
- Users.
- Workspaces.
- Subscriptions.
- Payments.
- Analytics.
- Audit logs.
- System health.
- Deletion requests.
  Deliverables:
- Admin dashboard.
- Role-protected administration APIs.
- Audit trail.
  Phase 14 — Testing and security
  Goal: Make the application production-ready.

Tasks:

- Unit testing.
- Integration testing.
- Playwright E2E testing.
- API testing.
- Authentication testing.
- Tenant isolation testing.
- Upload security testing.
- Consent withdrawal testing.
- Deletion verification.
- Rate limiting.
- CSRF protection.
- Security headers.
- Dependency scanning.
- Performance testing.
  Deliverables:
- Tested application.
- Security review.
- Bug-free critical workflows.
  Phase 15 — Deployment and production
  Goal: Deploy the complete SaaS.

Tasks:

- Create production Dockerfiles.
- Configure Docker Compose or production orchestration.
- Configure Nginx.
- Configure domain and SSL.
- Deploy Next.js.
- Deploy Express API.
- Deploy Python AI service and workers.
- Configure PostgreSQL backups.
- Configure Redis.
- Configure private storage.
- Configure CI/CD.
- Configure monitoring.
- Configure logging.
- Configure production environment variables.
  Deliverables:
- Production deployment.
- Monitoring and backups.
- Deployment documentation.

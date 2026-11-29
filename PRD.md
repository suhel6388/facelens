# Product Requirements Document (PRD)

## AI-Powered Face Similarity Search SaaS

**Document version:** 1.0\
**Status:** Product specification\
**Architecture:** pnpm + Turborepo monorepo\
**Frontend:** Next.js (React)\
**Backend:** Node.js + Express\
**AI service:** Python + FastAPI

---

## 1. Product overview

Build a polished SaaS application inspired by the upload-and-results
interaction patterns of FaceCheck.ID - https://facecheck.id/, but with an original brand,
interface, and product scope.

The product enables an authorized user to compare a submitted image
against an explicitly enrolled, private image collection for which the
uploader has documented permission. It returns candidate
visual-similarity results for human review. It is **not** an
identity-verification product and must not search the public internet,
crawl social networks, identify unknown people, or track individuals.

The initial release should use synthetic/demo data until the private
collection, consent, deletion, security, and AI workflows have been
reviewed and tested.

## 2. Problem statement

Organizations and individuals may need to find visually similar images
within image collections they own or are authorized to process. Existing
manual review can be slow. The product provides a controlled workflow to
upload an image, choose an authorized collection, run a similarity
comparison, and review candidate images with clear limitations.

## 3. Goals

- Provide a clear, accessible image-upload and search workflow.
- Support private, tenant-isolated collections.
- Require documented authorization before an image can be enrolled or
  searched.
- Show candidate similarity scores as estimates, never as proof of
  identity.
- Give users control over search history, uploads, consent records,
  and deletion.
- Provide account, usage, billing, and administration capabilities.
- Keep frontend, API, and AI processing independently deployable.

## 4. Non-goals

- Public-web or cross-platform face search.
- Crawling, scraping, or indexing social media or third-party
  websites.
- Identifying an unknown person from a photograph.
- Searching for or processing minors.
- Stalking, surveillance, doxxing, harassment, or covert monitoring.
- Employment, housing, credit, insurance, law-enforcement, or other
  consequential eligibility decisions.
- Claiming that a similarity score establishes identity, relationship,
  character, or wrongdoing.

## 5. Target users and roles

### User

- Creates an account and manages their own workspace.
- Creates private collections.
- Enrolls images only when authorized to do so.
- Runs comparisons against collections they can access.
- Reviews and deletes their own searches.

### Workspace owner

- Manages workspace members, collection permissions, retention
  settings, and billing.
- Reviews consent and audit records.

### Administrator

- Manages accounts, plans, system health, abuse reports, and
  operational settings.
- Access to image content should be restricted, logged, and granted
  only when necessary for support or security.

## 6. Core user journeys

### Journey A: Create account

1.  User registers with email and password.
2.  User verifies email.
3.  User accepts terms and privacy notice.
4.  User lands on the dashboard.

### Journey B: Create an authorized collection

1.  User creates a collection and provides its purpose.
2.  User confirms that they have the rights and authority to add its
    images.
3.  User uploads images and records the authorization basis for each
    image.
4.  The system validates files and stores them privately.
5.  The collection becomes searchable only after required checks pass.

### Journey C: Run a comparison

1.  User opens New Search.
2.  User uploads an image they are authorized to process.
3.  User confirms the permitted purpose and collection access.
4.  The system validates file type, size, and image quality.
5.  A background job processes the image and compares it only against
    the selected authorized collection.
6.  The UI displays job progress.
7.  The UI displays candidate images, similarity estimates, and
    permitted collection metadata.
8.  User can open details, report an issue, or delete the search.

### Journey D: Withdraw consent / delete

1.  An authorized person or workspace owner submits a removal request.
2.  The system disables the image from future comparisons immediately.
3.  Related image files, derived templates/embeddings, cached previews,
    and queued jobs are removed or invalidated according to the deletion
    policy.
4.  The system records a minimal audit event without retaining the
    deleted biometric content.
5.  The requester receives a status update.

## 7. Functional requirements

---

ID Requirement Priority

---

FR-01 Email registration, Must
login, logout, and  
verification

FR-02 Secure password reset Must
and session management

FR-03 Workspace and Must
role-based access  
control

FR-04 Create, update, Must
archive, and delete  
private collections

FR-05 Require documented Must
authorization before  
image enrollment

FR-06 Validate uploads by Must
MIME type, file  
signature, size, and  
dimensions

FR-07 Store images in private Must
object storage

FR-08 Run comparison only Must
against an explicitly  
selected authorized  
collection

FR-09 Process long-running Must
comparisons  
asynchronously

FR-10 Show job status and Must
candidate results

FR-11 Label scores as Must
similarity estimates,  
not identity confidence

FR-12 Search history with Must
pagination and deletion

FR-13 Support consent Must
withdrawal and data  
deletion workflows

FR-14 Provide audit logs for Must
sensitive actions

FR-15 Usage limits and Should
subscription  
entitlements

FR-16 Admin user, plan, and Should
system management

FR-17 Export workspace-level Could
usage reports without  
biometric data
-----------------------------------------------------------------------

## 8. Pages and routes

### Marketing

- `/` --- Landing page
- `/how-it-works` --- Product workflow and limitations
- `/features` --- Feature overview
- `/pricing` --- Plans and limits
- `/privacy` --- Privacy notice
- `/terms` --- Terms of use
- `/contact` --- Contact form

### Authentication

- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`

### Authenticated application

- `/dashboard`
- `/search/new`
- `/search/[searchId]`
- `/history`
- `/collections`
- `/collections/[collectionId]`
- `/billing`
- `/settings`
- `/settings/privacy`
- `/settings/security`

### Administration

- `/admin`
- `/admin/users`
- `/admin/workspaces`
- `/admin/plans`
- `/admin/audit-logs`
- `/admin/system`

## 9. Dashboard requirements

Show: - Search count for the selected period. - Number of active private
collections. - Images enrolled with valid authorization. - Current plan
and usage. - Recent searches and their statuses. - Clear notices about
privacy, retention, and score limitations.

Do not show user-level biometric analytics or expose one tenant's
activity to another tenant.

## 10. Search and results requirements

Each search must have: - Search ID. - Owner/workspace ID. - Selected
collection ID. - Processing status: queued, validating, processing,
completed, failed, cancelled, or deleted. - Created and completed
timestamps. - Retention expiry. - Result count.

Each result may show: - Private thumbnail or preview. - Similarity
estimate (clearly labelled). - Collection image reference. - Permitted
non-sensitive metadata. - Explanation that the score is not identity
confirmation.

Do not display inferred names, addresses, social profiles, criminal
records, or other sensitive personal information.

## 11. API requirements

Base path: `/api/v1`

### Authentication

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

### Workspaces and collections

- `GET /workspaces`
- `POST /workspaces`
- `GET /collections`
- `POST /collections`
- `GET /collections/:collectionId`
- `PATCH /collections/:collectionId`
- `DELETE /collections/:collectionId`

### Collection images and authorization

- `POST /collections/:collectionId/images`
- `GET /collections/:collectionId/images`
- `DELETE /collections/:collectionId/images/:imageId`
- `POST /collections/:collectionId/images/:imageId/withdraw-consent`

### Searches

- `POST /searches`
- `GET /searches/:searchId`
- `GET /searches`
- `POST /searches/:searchId/cancel`
- `DELETE /searches/:searchId`

### Account and administration

- `GET /billing`
- `GET /usage`
- `GET /admin/overview`
- `GET /admin/users`
- `GET /admin/audit-logs`

All endpoints must enforce authentication, authorization, tenant
scoping, validation, rate limits, and audit requirements.

## 12. Acceptance criteria

The MVP is acceptable when: - A user can register, verify email, and
sign in. - Users cannot access another workspace's collections or
searches. - An image cannot be enrolled without required authorization
details. - An upload is validated on the server, not only in the
browser. - A search can compare only against the selected authorized
collection. - Long-running jobs expose reliable status. - Results are
labelled as similarity estimates, not identity matches. - Deletion
disables future use and removes associated stored and derived data
according to policy. - Consent withdrawal is tested end-to-end. -
Sensitive operations are logged. - Automated unit, integration, and
end-to-end tests pass. - The app can be run locally using pnpm and
Docker Compose.

## 13. MVP delivery phases

1.  Monorepo foundation, linting, formatting, shared types.
2.  Design system, marketing pages, and responsive app shell.
3.  Authentication, workspace, and role-based access.
4.  Private collection and authorization records.
5.  Secure image upload and storage.
6.  Demo search workflow and background job status.
7.  AI service integration for approved private collections.
8.  Results, history, deletion, and consent withdrawal.
9.  Admin, usage limits, and billing foundation.
10. Security review, privacy review, testing, and deployment.

## 14. Product success measures

- Successful completion rate of authorized collection comparisons.
- Median time from submission to completed job.
- Upload validation failure rate.
- Search job failure rate.
- Time to process deletion and consent withdrawal.
- Tenant-isolation test pass rate.
- Support and abuse-report resolution time.

Do not optimize for the number of people identified or the breadth of
public surveillance.

# Design Specification

## AI Face Similarity Search SaaS

**Document version:** 1.0\
**Visual direction:** Premium, restrained dark SaaS\
**Frontend:** Next.js App Router + Tailwind CSS + shadcn/ui

---

## 1. Design principles

1.  **Trust before spectacle:** The interface should feel responsible,
    transparent, and professional.
2.  **Clear user control:** Consent, collection selection, retention,
    and deletion must be visible.
3.  **No identity claims:** Use "similarity result" and "candidate
    image," never "confirmed person."
4.  **Simple workflow:** Upload → choose authorized collection → review
    → results.
5.  **Accessible by default:** Keyboard support, visible focus, readable
    contrast, semantic labels.
6.  **Responsive:** Desktop-first dashboard that remains fully usable on
    tablets and phones.

## 2. Brand direction

Create an original product name and logo. Do not copy FaceCheck.ID's
logo, brand assets, text, or exact layout.

Suggested visual personality: - Precise and modern. - Calm, secure, and
credible. - Minimal decoration. - Soft gradients used sparingly. -
Strong information hierarchy.

## 3. Color tokens

Token Hex Usage

---

Background `#08090D` Main page background
Surface `#101218` Sidebar and sections
Card `#151821` Cards and panels
Elevated `#1B202B` Menus and hover surfaces
Border `#252A35` Dividers and outlines
Primary `#E94B78` Main action
Secondary `#6575FF` Secondary accent
Foreground `#FFFFFF` Main text
Muted `#9CA3AF` Supporting text
Success `#22C55E` Completed state
Warning `#F59E0B` Caution state
Danger `#EF4444` Destructive/error state

Use color with text and icons; never communicate status by color alone.

## 4. Typography

- Primary font: Geist or Inter.
- Display heading: 48--64px desktop, 36--44px mobile.
- Page heading: 28--36px.
- Section heading: 20--24px.
- Body: 14--16px.
- Supporting text: 12--14px.
- Use a consistent line-height and avoid overly thin font weights.

## 5. Spacing, radius, and elevation

- Base spacing unit: 4px.
- Common page padding: 24--32px desktop, 16px mobile.
- Card padding: 20--24px.
- Card radius: 12--16px.
- Input radius: 8--10px.
- Button height: 40--48px.
- Sidebar width: approximately 248px.
- Use subtle borders instead of heavy shadows.
- Use elevation only for overlays, popovers, and dialogs.

## 6. Component specifications

### Buttons

- Primary: pink accent background, white label.
- Secondary: dark surface, subtle border.
- Ghost: transparent with hover surface.
- Destructive: red treatment with clear confirmation.
- Include disabled, loading, hover, focus, and pressed states.

### Inputs

- Dark surface with visible border.
- Label above the field.
- Helpful text below when needed.
- Clear invalid state and inline error.
- Keyboard focus ring must be visible.

### Cards

- Dark card surface.
- 1px subtle border.
- Consistent padding and radius.
- Avoid excessive gradients and decorative icons.

### Badges

Use concise labels such as: - Queued - Processing - Completed - Failed -
Consent required - Archived

Always pair status color with text.

### Dialogs

Use dialogs for destructive actions, consent confirmation, and important
settings. State what data will be affected and whether the action can be
reversed.

## 7. Marketing website layout

### Navbar

- Original logo on the left.
- Links: Product, How it works, Pricing, Privacy.
- Login and primary CTA on the right.
- Sticky only if it improves navigation.
- Mobile menu with accessible open/close controls.

### Hero

- Headline: "Compare images across your private collections."
- Supporting copy: explain authorized private collection comparison.
- Main CTA: "Start a comparison."
- Secondary CTA: "See how it works."
- Upload panel may be previewed, but must not imply public internet
  search.
- Add a short privacy and score-limitations note close to the upload
  action.

### How it works

Use a simple three- or four-step visual: 1. Create an authorized private
collection. 2. Upload an image you are permitted to process. 3. Compare
against the selected collection. 4. Review candidate similarity results.

### Features

- Private collections.
- Secure uploads.
- Background processing.
- Similarity ranking.
- Consent and deletion controls.
- Workspace permissions.

### Trust and privacy section

Explain: - What is uploaded. - What is stored. - Who can access it. -
How long data is retained. - How to withdraw consent or request
deletion. - Why similarity does not establish identity.

### Pricing

Show plan limits and included features. Do not use fake countdowns,
fabricated customer logos, or unsupported performance claims.

## 8. Application shell

### Desktop

- Fixed or sticky left sidebar, approximately 248px.
- Top bar with page title, workspace selector, help, and profile menu.
- Main content with a max width around 1440px.
- Use a consistent page gutter and grid.

### Mobile

- Sidebar becomes a drawer.
- Top bar has menu and profile controls.
- Cards stack vertically.
- Tables become scrollable or transform into accessible stacked rows.
- Upload area remains touch-friendly.

## 9. Dashboard screen

Layout: - Page title: Overview. - Date range selector. - Four summary
cards: - Comparisons this month. - Active collections. - Enrolled
images. - Remaining plan usage. - Recent activity list. - Usage chart. -
Empty state for new accounts.

Do not display sensitive face-derived analytics.

## 10. Upload and comparison screen

Layout: 1. Page title and short instruction. 2. Upload dropzone. 3. File
requirements and privacy notice. 4. Image preview and remove action. 5.
Authorized collection selector. 6. Purpose/authorization confirmation. 7. Primary "Compare images" button. 8. Clear error and loading states.

States to design: - Empty. - Dragging file. - Uploading. - Invalid
file. - Authorization missing. - Ready. - Submitting. - Processing. -
Failed. - Completed.

Do not automatically submit an image when it is dropped.

## 11. Results screen

Layout: - Search status and creation time. - Query image preview,
visible only to authorized user. - Selected collection name. - Results
count. - Sort controls. - Candidate result grid. - Pagination or "load
more." - Clear explanatory text: "Similarity is an estimate, not
identity verification."

Each candidate card: - Private thumbnail. - Similarity estimate with
neutral wording. - Permitted collection metadata. - View details
action. - Report/remove action where appropriate.

Do not show inferred identities, public profile links, addresses,
criminal allegations, or sensitive personal details.

## 12. Collections screens

### Collection list

- Collection name.
- Description.
- Authorized image count.
- Owner.
- Last updated.
- Status.
- Create collection CTA.

### Collection details

- Collection purpose.
- Access permissions.
- Enrolled image grid.
- Authorization status.
- Enrollment date.
- Remove image action.
- Consent withdrawal workflow.

## 13. Search history

- Search ID.
- Collection.
- Date.
- Status.
- Result count.
- Retention expiry.
- Open details.
- Delete action.

Include a helpful empty state and clear pagination.

## 14. Admin screens

- Overview cards.
- User and workspace tables.
- Plan and usage management.
- System job status.
- Error monitoring summary.
- Audit log table.
- Data deletion request queue.

Admin access to image content must be exceptional,
permission-controlled, and audited.

## 15. Motion and interaction

Use Framer Motion sparingly: - Page transitions: subtle fade. - Cards:
small hover elevation. - Dialog: short fade/scale. - Upload: border and
background transition. - Progress: smooth status transitions.

Prefer 150--250ms interactions. Respect `prefers-reduced-motion`.

## 16. Accessibility requirements

- WCAG 2.2 AA target.
- Semantic headings and landmarks.
- Keyboard-accessible menus and dialogs.
- Visible focus indicators.
- Form labels and descriptive errors.
- Alt text for meaningful images.
- Sufficient contrast.
- No color-only status.
- Screen-reader announcements for upload and job status changes.

## 17. Responsive breakpoints

Use Tailwind defaults unless the project establishes a shared token
system: - Small: under 640px. - Medium: 640--767px. - Large:
768--1023px. - Extra large: 1024px and above.

Test at 375px, 768px, 1024px, and 1440px widths.

## 18. Design acceptance checklist

- [ ] Marketing and dashboard share consistent tokens.
- [ ] All interactive controls have hover, focus, disabled, and
      loading states.
- [ ] Upload workflow includes authorization confirmation.
- [ ] Results clearly communicate uncertainty.
- [ ] Consent withdrawal and deletion are discoverable.
- [ ] Empty, loading, error, and success states exist.
- [ ] Mobile navigation and grids work.
- [ ] Keyboard-only navigation works.
- [ ] No copied FaceCheck.ID logo, assets, or exact copy.

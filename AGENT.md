# Development Instructions

Read these project documents before writing any code:

- docs/PRD.md
- docs/DESIGN.md
- docs/TECHSTACK.md

We will develop this project phase by phase.

Rules:

1. Follow the approved monorepo architecture.
2. Use pnpm exclusively.
3. Use Next.js App Router for the frontend.
4. Use Express.js with TypeScript for the backend.
5. Use Python FastAPI for the AI service.
6. Follow the design system in DESIGN.md.
7. Follow the requirements in PRD.md.
8. Follow the architecture in TECHSTACK.md.
9. Do not skip phases.
10. Do not generate the entire application in one response.
11. Do not overwrite existing working code unnecessarily.
12. Use reusable components and modular architecture.
13. Write tests for every important feature.
14. Never use mock data as actual production AI results.
15. Implement only consent-based comparisons against authorized private collections.

For each phase:

- Inspect the existing codebase.
- Explain the implementation plan.
- List files to create or modify.
- Implement the complete phase.
- Run relevant tests.
- Fix errors.
- Update documentation.
- Summarize completed work.
- Wait for my approval before starting the next phase.

Start with Phase 1 only.

Do not begin Phase 2 until Phase 1 is completed, tested, and approved.

## 9. Immediate File-by-File Git Push (MANDATORY)

**IMPORTANT: Push every modified file to GitHub immediately before moving to another file.**

Follow this strict workflow:

1. Open and modify one file.
2. Complete all required changes in that file.
3. Review the changes made to that file.
4. Run relevant quick validation if applicable.
5. Stage ONLY that modified file.
6. Commit that file separately with a meaningful commit message.
7. Immediately push the commit to the current GitHub branch.
8. Verify that the push succeeds.
9. Only AFTER successful push, move to the next file.

### Example workflow

If you need to modify three files:

```bash
# First file
git add src/members.ts
git commit -m "fix: update member logic"
git push origin main

# Second file
git add src/payments.ts
git commit -m "feat: improve payment handling"
git push origin main

# Third file
git add src/dashboard.tsx
git commit -m "feat: update dashboard UI"
git push origin main
```

### Strict Rules

- Never accumulate multiple completed file changes before pushing.
- Never wait until the entire task is finished to push.
- Every independently completed file modification must have its own commit and push.
- Never stage unrelated files.
- Never include uncommitted changes belonging to the user.
- If a push fails, stop before moving to the next file and report the error.
- Never force push.
- If multiple files must change together to maintain a working application, prioritize safe, atomic commits rather than pushing broken intermediate states.
- Do not push secrets or environment files.
- At the end, provide a summary of all file commits and push statuses.

**Primary objective:** Every completed file modification should be saved to GitHub before the agent starts editing the next independent file.
<!-- END:nextjs-agent-rules -->

# Agent Instructions & Git Workflow

## Commit Cadence (Always Do)

- **Commit frequently:** Create small, atomic commits after completing each distinct subtask, bug fix, or passing test—do not wait until the entire feature is finished.
- **Stage selectively:** Review `git status` and `git diff` before committing to ensure no unrelated changes or temporary files are included.
- **Commit immediately after verification:** Once a logical unit of code passes tests and linting, commit it right away before moving to the next step.

## Verification Before Every Commit

Run these commands and ensure they pass before executing `git commit`:

- Test: `npm test` (replace with your test command, e.g., `pytest`)
- Lint/Typecheck: `npm run lint`

## Commit Message Format

Use [Conventional Commits](https://conventionalcommits.org):

- Format: `<type>(<scope>): <short imperative summary>`
- Allowed types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`
- Example: `feat(auth): add token refresh middleware`

## Boundaries

- **Never commit:** `.env` files, API keys, secrets, or large binary assets.
- **Never push:** Leave pushing to remote (`git push`) and opening PRs to the user unless explicitly instructed.

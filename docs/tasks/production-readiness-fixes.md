# Production readiness fixes (Q4.1 Launch Inspector)

## Intent

The first production-readiness audit (docs/production-readiness.html, main @ 38bd225) found three release blockers that the agent can fix locally. The owner approved this repair package on 2026-12-03. Deployment is out of scope (Q4.2).

1. **Two tabs overwrite each other.** The store reads localStorage only on start, so a stale tab silently overwrites changes saved in another tab (observed: a submitted application disappeared after saving the profile in an older tab).
2. **A render error leaves a blank page.** There is no error boundary; the user gets no message and cannot download their scenario.
3. **No post-release check list.** There is no written smoke plan for the first deployment.

## Acceptance criteria

- A tab adopts a valid scenario saved by another tab of the same browser before its next change, so later saves build on it. Unreadable or removed foreign values are ignored and never overwrite the current state. A tab with a blocked (unreadable) original save keeps its existing recovery behavior.
- A top-level error boundary shows a Polish message with "Odśwież stronę" and, when a save exists, "Pobierz kopię danych" (the raw saved scenario). Nothing is sent over the network; no private text is logged by the app.
- docs/release.md lists build/output, a smoke check list for the deployed address, and placeholders for the hosting-specific rollback/recovery steps that depend on the owner's hosting choice.
- Browser journeys cover the two-tab case and the error screen. SYS-09 in FEATURES.md and a new SYS entry describe the behavior.
- ./scripts/verify passes (or its failure is explained), followed by a refreshed audit.

## Status

Implemented locally on `main` (uncommitted, owner commits). Not deployed.

## Verification (2026-12-03)

- `./scripts/verify`: formatting, design-system check, lint, types, 31 unit tests, baseline packet and production build passed. The e2e step could not start because the Playwright Chromium 1243 binary is not installed on this machine (CI installs it); nothing was installed.
- The same e2e suite ran against the fresh production build with the locally installed Chromium 1217 (temporary config in the ignored `artifacts/` folder): 39 of 39 passed, including the two new journeys.
- New journeys: a tab opened before another tab submits an application saves its profile and the application count stays intact; an injected render failure shows the recovery screen and its download equals the stored scenario.
- Error screen reviewed at 1280px and 375px with visible keyboard focus; it reuses the existing 404 anatomy (`ct-page`, `ct-label`, `ct-name`, `ct-two-tone`, `ct-btn`).
- `docs/production-readiness.html` is a generated report and was added to `.prettierignore`.

## Separate review pass

Reviewed the diff after the gate. The listener depends on `blocked`, so a blocked tab keeps the existing recovery flow. Known limit: if this tab's own save already failed (for example storage quota), a later valid save from another tab replaces this tab's unsaved in-memory changes; the existing export guidance remains the recovery path. Hosting-specific rollback steps in docs/release.md wait for the hosting decision (Q4.2).

## Follow-up: hosting decision

The owner chose Vercel (Hobby) on 2026-12-03. docs/release.md now contains Vercel project settings, Hobby limits, Instant Rollback steps (previous deployment only on Hobby), recovery and failure-notification facts checked against the Vercel documentation that day. The owner then confirmed the audience (course participants, instructors and usability testers) and that they respond to outages via Vercel failure e-mails; both are recorded in docs/release.md. Only the Hobby fair-use fit remains for the owner to confirm (a recommendation, not a release blocker). The final audit rates the preparation stage 20/20, "Gotowe do wdrożenia"; deployment checks wait for Q4.2.

## Follow-up: flaky employer list test

CI on PR #3 failed in `./scripts/verify`. Locally with CI settings (`CI=1`: 2 workers, 1 retry) only `employer candidate list … keeps the view after the detail` failed, 3 of 3 runs, also on the unchanged 38bd225 code. The test clicked "Kandydaci" before the candidate detail rendered, so `.last()` resolved to the navigation link on the list, which drops the view parameters. The app keeps them (row link `workspace.tsx:714`, back link `application-record.tsx:48`). The test now waits for the detail heading first. Verification: 20 of 20 repeats with `CI=1 --retries=0`, then the full suite 39/39 in 3 of 3 CI-mode runs; the rest of `./scripts/verify` passed (e2e there still needs Chromium 1243 locally).

# Whole-app redesign in Ciepły terminal (AIPH3 Q3.3)

## Intent and acceptance

The participant asked for the entire prototype to use their own design system, Ciepły terminal (skill `cieply-terminal-ui`), so the app looks consistent: before this change only the two screening screens did, and the rest used Poster People. Decision note in the participant's vault: `decisions/2026-11-30-q3.3-cala-aplikacja-cieply-terminal.md`. Choices made by the participant on 2026-11-30: dark theme everywhere, one top app bar instead of the sidebar, no illustrations, H1 40px on public pages only, Geist fonts served locally.

Acceptance:

- All 23 routes (public, candidate, employer, operator, settings, 404) render in Ciepły terminal at 1440px and 375px with no horizontal scroll.
- Design-system rules hold on every screen: signal colour only for "wkład opisany", decision colours only on decision chips, Match Score muted mono "(pomocniczo)", at most one filled button, no paragraph in mono, nothing above 28px outside the public H1.
- Existing journeys, state, routes and Base UI composition keep working; e2e expectations that encoded Poster People styling are rewritten for Ciepły terminal.

## Implementation

- `src/app/ct/`: byte-for-byte copy of the skill's `tokens.css`, `components.css`, `layout.css` (v1.32), imported in `layer(components)` and excluded from Prettier. `<html class="ct">` carries the tokens.
- `tokens.css` (host): every `--gui-*` role maps onto a `--ct-*` token; Match Score bands all map to muted text. Marketplace `--pp-*` were mapped too, then the Poster People stylesheets were removed (`workspace.css`, `poster-people.css`, `marketplace*.css`, `records.css`, `application.css`, `interactions.css`).
- `src/app/ct-host.css`: page layouts only (job board, offer grid, application record, apply page, forms in panels, filter dialog, map), plus React-primitive adaptations (`.ct-btn` without span children, Base UI select/checkbox/dialog). No new colours.
- Components: Button → `.ct-btn` (`destructive` is outlined, rule 2b), Badge → `.ct-chip`, Input/Textarea → `.ct-input`/`.ct-textarea`; Shell → `.ct-topbar` + `.ct-menu` + `.ct-footer`; JobCard → `.ct-offer`; CompanyLogo → initials `.ct-avatar` (no coloured logos); MatchScore → `.ct-score`; new shared `StageChip`; `pl()` moved to `src/lib/plural.ts`.
- Removed: confetti burst (rule 10), people illustration, Geist Serif loading, `BrandMark`, `CompanyLogoImage`.
- Skill v1.32 gained what the app needed: `--ct-size-display`, `.ct-hero`, `.ct-avatar`, `.ct-offer`/`.ct-pay`, `.ct-crumbs`, `.ct-prose`, `.ct-file`, `.ct-tag`, `.ct-btn--icon`, `.ct-footer`, segmented links; fixes for stacked `.ct-cols` overflow, `.ct-quote` wrapping and crumb separators leaking into link names.
- Fix found while testing: offer section deep links scrolled before the local fonts loaded, so the section ended under the sticky app bar; scrolling now waits for `document.fonts.ready`.

## Deviation

`AGENTS.md`, `CLAUDE.md` and `GUI.md` require Poster People for every screen. This fork deliberately uses Ciepły terminal everywhere; the Poster People kit in `docs/design-system/` stays immutable but is no longer applied. `docs/design-system/` host documentation (IMPLEMENTATION, HOST-COMPONENTS, RECORDS) describes the previous adaptation and was not rewritten.

## Executed validation (2026-11-30)

- Format check, lint, typecheck, 30 unit tests, immutable design-system check, participant packet and build passed.
- e2e on system Google Chrome (bundled Chromium not provisioned; temporary config in the ignored `test-results/`): 33 of 35 passed. The 2 failures are the `same local PDF` tests, which fail on system Chrome because its PDF viewer extension makes `chrome-extension://` requests; they failed the same way before this change.
- Browser checks: all routes at 375px without horizontal scroll; primary-button count ≤ 1 on every route; signal colour only on screening; phone menu open/close with Escape and focus return; filter dialog on phones.
- Not checked: screen reader, real users, light theme (not offered).

# Screening view with contribution card (AIPH3 Q3.3, P1)

## Intent and acceptance

Problem (from the participant's discovery, DoRoboty.ai case): recruiters cannot tell candidates apart by Match Score or polished answers. In the case data, a stated own contribution in the raw answer predicted moving past the first interview better than Match Score (AUC 0.64–0.65 vs 0.46–0.53). The recruiter task tested here: review applications for one offer and decide whom to invite.

Acceptance:

- An employer reaches `/#/app/screening`, sees every company application with a contribution chip, opens one and reads: what the candidate did alone, what the team did, what the result was, plus the full answer.
- The recruiter can invite, hold or reject from the card; the decision persists across reload and appears in the existing `/#/app/kandydaci` views (shared EMP-09 stage machine).
- Six prepared Plain Sight applications (Machine Learning Engineer, persona Joanna Lis) cover described and unclear contribution states. Card quotes are verbatim answer fragments, enforced by the state schema.
- Existing candidate and employer journeys keep working.

## Design system exception

The participant chose the Ciepły terminal direction (own design system, accepted v1.6) for these two screens instead of Poster People. The styles are copied byte-for-byte from the `cieply-terminal-ui` skill into `src/features/screening/ct/` (excluded from Prettier) and every rule is scoped to the `.ct` wrapper, so other screens are unaffected. Fonts fall back to the system stack because the app loads no remote fonts. This is a conscious deviation from AGENTS.md for this prototype and must be stated when the prototype is shown.

## Simulation boundaries

- Contribution cards are prepared scenario data, not AI output. Applications submitted live (Anna, Marek) have no card and show “brak karty”.
- Match Score stays the fixed scenario value, labelled “pomocniczo”.

## Executed validation (2026-11-29)

- Format check, lint, typecheck, 30 unit tests (3 new: scenario quotes, invalid quote rejected, invite through review), immutable design-system check, participant packet and build passed.
- Bundled Playwright Chromium (1243) is not provisioned on this machine and was not installed. The e2e suite was run on system Google Chrome through a temporary config: 33 of 35 passed, including the new screening journey with an axe scan of the screening scope (no serious/critical findings). The 2 failures (`same local PDF` for Anna and Marek) also fail on the unmodified baseline in system Chrome.
- Manual browser checks at 1440×900 and 375×812: list, detail, invite and hold decisions, consistency with `/#/app/kandydaci`, no horizontal scroll on mobile.

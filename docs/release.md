# Release plan

The prototype is a static site: Vite builds HTML, JavaScript, CSS, fonts, PDFs and images into `dist/`. It has no server, database, accounts or secrets. Every visitor's scenario stays in their own browser (localStorage). The only requests outside the site are PostHog analytics, and only after the visitor agrees in the consent banner (FEATURES SYS-03).

## Build a specific version

1. Check out the commit to release (`git checkout <commit>`); the tree must be clean.
2. Use Node.js 24 (`.nvmrc`) and run `npm ci`.
3. Run `./scripts/verify` (CI does the same on every push to `main`).
4. Run `npm run build`. Publish the contents of `dist/` as static files.

Hosting settings: build command `npm run build`, output directory `dist`. Environment variables (read at build time, so a change needs a new deployment): `VITE_POSTHOG_KEY`, the PostHog project API key (`phc_…`, public by design), and optionally `VITE_POSTHOG_HOST` (default `https://eu.i.posthog.com`). Without the key the build has no analytics and no consent banner. Routes use `#`, so no server rewrite rules are needed. `vite.config.ts` uses `base: "./"`, so the site also works under a sub-path (for example GitHub Pages).

## Smoke check right after publishing

Open the deployed address in a private browser window and record the address, commit and date. Pass when all of these hold:

1. The home page `/#/` loads; the browser console shows no errors.
2. `/#/oferty` lists offers; search and a category filter change the list.
3. A copied deep link, for example `/#/oferty/ai-product-manager`, opens the offer directly after a reload.
4. "Wejdź jako Anna Kowalska" → apply to an offer → "Aplikacja została wysłana." → reload: the application remains under "Moje aplikacje".
5. The CV PDF in the profile downloads and opens.
6. "Wejdź jako Tomasz Zieliński" → "Kandydaci" lists candidates and a candidate detail opens.
7. Settings → "Eksportuj dane" downloads a JSON file.
8. Before answering the consent banner, the network panel shows requests only to the deployed address. After "Zgadzam się", the only other hosts are `eu.i.posthog.com` and `eu-assets.i.posthog.com`. After "Wycofaj zgodę" on the privacy page, no further PostHog requests appear.
9. The address uses HTTPS and the certificate is valid.
10. With consent given, PostHog → Activity → Live shows a `Pageview` and an `Autocapture` click from the deployed address.

If any step fails, roll back (below) and record what failed.

## Hosting: Vercel (Hobby plan)

Chosen by the owner on 2026-12-03. Facts below were checked against the Vercel documentation on that date ([Instant Rollback](https://vercel.com/docs/instant-rollback), [Hobby plan](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits), [notifications](https://vercel.com/docs/notifications)).

- Project settings: Framework Preset Vite, Build Command `npm run build`, Output Directory `dist`, environment variable `VITE_POSTHOG_KEY` for Production only (see "Analytics" below). Set them explicitly rather than relying on detection, and confirm the Node.js version setting is 24.x.
- Do not add a rewrite to `/index.html`: routes use `#`, so every address is served by `index.html` already.
- Production deploys come from the `main` branch; pull requests get preview addresses.
- Hobby includes 100 GB Fast Data Transfer and 1,000,000 CDN requests per month and allows 100 MB per static upload. The build is about 15 MB and a first visit downloads about 1 MB. When a Hobby limit is exceeded, the feature stops until the 30-day cycle ends; the Hobby pages list no overage charges.
- Who may use Hobby (checked 2026-12-03): the [Terms of Service](https://vercel.com/legal/terms), section 4 "Hobby Plan" (last updated 2026-10-19), limit Hobby to "personal or non-commercial use" and let Vercel disable or remove Hobby deployments at its discretion. The [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) (last updated 2026-11-12) list static sites and single page applications as examples of fair use. This prototype is a free, non-commercial course project with no ads or payments; its only data collection is consented, anonymous product analytics (SYS-03). It fits Hobby. Revisit this if the site starts serving a business (paid use, a client, promotion of a company).

## Deployments

| Date       | Address                              | Commit             | Smoke check                                                        |
| ---------- | ------------------------------------ | ------------------ | ------------------------------------------------------------------ |
| 2026-12-03 | https://doroboty-ai-seven.vercel.app | `33d45d7` (`main`) | 9/9 passed                                                         |
| 2026-12-04 | https://doroboty-ai-seven.vercel.app | `098deea` (`main`) | Analytics checks (points 8 and 10) passed; other points not re-run |

The Vercel project `doroboty-ai` (account "pablopk-5910's projects", Hobby) is linked to `pablopk-lang/doroboty-ai`: pushes to `main` deploy to production and pull requests get preview addresses. Settings were set explicitly: Framework Preset Vite, Build Command `npm run build`, Output Directory `dist`, Node.js 24.x, no environment variables, no `vercel.json` and no rewrites. The build log shows the clone of `main` @ `33d45d7`, `tsc --noEmit && vite build` and no errors.

Deployment Protection is Vercel's standard setting ("Vercel Authentication", all deployments except production domains). The production address returns 200 without logging in. Deployment-specific, branch and preview addresses (`*-ideye.vercel.app`) redirect to the Vercel login. The name `doroboty-ai.vercel.app` was already taken, so Vercel assigned `doroboty-ai-seven.vercel.app`.

Smoke check of 2026-12-03 (22:36–22:38 UTC) in a fresh browser session with empty localStorage, sessionStorage and cookies:

1. Pass. `/#/` loads and the console is empty.
2. Pass. `/#/oferty` shows 18 offers; the search "Junior" gives 1 and the category "twórz AI" gives 6.
3. Pass. `/#/oferty/ai-product-manager` opens the offer after a reload.
4. Pass. As Anna Kowalska, the application to "AI Product Manager" shows "Aplikacja została wysłana." and stays in "Moje aplikacje" after a reload.
5. Pass. `cv/anna-kowalska-cv-v1.pdf` is served as `application/pdf`, is byte-identical to `public/cv/anna-kowalska-cv-v1.pdf` and renders as a one-page CV.
6. Pass. As Tomasz Zieliński, "Kandydaci" lists 12 candidates and the detail of Igor Baran opens.
7. Pass. "Eksportuj dane" produces `doroboty-scenariusz.json` (`application/json`, about 100 KB, valid JSON that includes the test application). The check captured the file in the page rather than saving it to disk.
8. Pass. Every request and every loaded resource used `https://doroboty-ai-seven.vercel.app`; there were no external hosts.
9. Pass. HTTPS with a valid `*.vercel.app` certificate (Google Trust Services, valid until 2027-01-29); plain HTTP redirects to HTTPS with 308.

Analytics check of 2026-12-04 (Q4.3) on `098deea`, with `VITE_POSTHOG_KEY` set for Production only, in a fresh browser session:

- Before answering the banner: no requests outside the deployed address.
- 20:54:32 Europe/Warsaw (19:54:32 UTC): "Zgadzam się", then "Zobacz oferty" on `/#/`. PostHog answered 200 to `eu-assets.i.posthog.com/array/<key>/config`, `eu.i.posthog.com/e/`, `/i/v0/e/` and `/s/` (replay); no other hosts.
- The owner confirmed `Pageview` and `Autocapture` from `https://doroboty-ai-seven.vercel.app` in PostHog → Activity → Live.
- The first analytics deployment (`ec820e0`, 2026-12-04 19:23 UTC) sent events that PostHog rejected with 400 (the event timestamp was broken by the URL scrub); `098deea` fixed it.

## Roll back to the previous version

On Vercel Hobby, Instant Rollback returns only to the deployment directly before the current production one:

1. Open the project in the Vercel dashboard.
2. In the "Production Deployment" tile choose **Instant Rollback** (or Deployments → ⋮ on the row → **Instant Rollback**).
3. Select the previous deployment, choose **Continue**, check the listed domains and choose **Confirm Rollback**.
4. Run the smoke check above on the production address.

After a rollback Vercel stops assigning the production domain to new pushes from `main`. When a fixed version is ready, open **Manage** on the production tile and promote it, which turns automatic assignment back on.

To go back further than one deployment on Hobby, revert the broken commit on `main` (`git revert <commit>`) and push; Vercel builds and publishes that state. Independent of the provider: any earlier commit can be built with the steps above and its `dist/` published again.

Visitors' saved scenarios stay in their browsers; a rollback does not delete them, and the save format (`doroboty.prototype.v1`) has not changed in this release.

## Recovery when the site is down

1. Confirm from another network or device that the address is unreachable or broken.
2. Check the Vercel status page and the project's Deployments list for a failed or recent deployment.
3. If the last deployment broke it, roll back as above. If Vercel itself is down, wait, or publish `dist/` to another static host.
4. Users who see the "Coś poszło nie tak" screen can download their saved scenario and import it later in Settings.

## Errors and monitoring

PostHog analytics (FEATURES SYS-03) record consented usage, not errors: exception capture is off. Errors are found through the post-release smoke check, the Vercel deployment list and build logs, and reports from testers. Vercel emails the deployment's creator about failed deployments by default (My Notifications → Deployment Failures). A static site has no runtime function logs, so a broken page after a successful deployment is found only by the smoke check or by testers. The project owner responds to outages (decided 2026-12-03) and learns about failed deployments from Vercel's e-mail; keep Deployment Failures e-mails enabled for the owner's Vercel account.

## Analytics (PostHog)

Added in Q4.3 (owner decisions 2026-12-04): PostHog Cloud EU, consent banner, session replay with full masking. Details and limits are in FEATURES SYS-03 and on the privacy page.

- PostHog project in the EU region (`eu.posthog.com`). Copy the project API key from Settings → Project → General.
- Vercel → Project → Settings → Environment Variables: `VITE_POSTHOG_KEY` = the `phc_…` key, environment **Production** only, so preview deployments have no analytics. Then redeploy production (Deployments → ⋮ → Redeploy) because Vite reads the key at build time.
- Session replay starts only when it is also enabled in PostHog (Settings → Session replay). The app's masking settings (all inputs, all text, media blocked) take precedence over the project's "Privacy and masking" settings.
- PostHog project settings: "Discard client IP data" is on (owner, 2026-12-05), so IP addresses are not stored with events. PostHog still receives the IP and its GeoIP step derives country and city before the IP is dropped; the privacy page says exactly this. To drop location as well, disable the GeoIP transformation in the PostHog project (its transformations list) and update the privacy page.
- To turn analytics off: delete `VITE_POSTHOG_KEY` in Vercel and redeploy. The banner and the library disappear; stored consent choices stay harmless.

## Audience

Course participants and instructors plus usability testers (owner decision, 2026-12-03). The site is not promoted publicly; `index.html` sets `noindex`, but anyone with the address can open it. Revisit the limits above before any public promotion.

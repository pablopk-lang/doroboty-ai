# Release plan

The prototype is a static site: Vite builds HTML, JavaScript, CSS, fonts, PDFs and images into `dist/`. It has no server, database, accounts, secrets or runtime requests. Every visitor's scenario stays in their own browser (localStorage).

## Build a specific version

1. Check out the commit to release (`git checkout <commit>`); the tree must be clean.
2. Use Node.js 24 (`.nvmrc`) and run `npm ci`.
3. Run `./scripts/verify` (CI does the same on every push to `main`).
4. Run `npm run build`. Publish the contents of `dist/` as static files.

Hosting settings: build command `npm run build`, output directory `dist`, no environment variables. Routes use `#`, so no server rewrite rules are needed. `vite.config.ts` uses `base: "./"`, so the site also works under a sub-path (for example GitHub Pages).

## Smoke check right after publishing

Open the deployed address in a private browser window and record the address, commit and date. Pass when all of these hold:

1. The home page `/#/` loads; the browser console shows no errors.
2. `/#/oferty` lists offers; search and a category filter change the list.
3. A copied deep link, for example `/#/oferty/ai-product-manager`, opens the offer directly after a reload.
4. "Wejdź jako Anna Kowalska" → apply to an offer → "Aplikacja została wysłana." → reload: the application remains under "Moje aplikacje".
5. The CV PDF in the profile downloads and opens.
6. "Wejdź jako Tomasz Zieliński" → "Kandydaci" lists candidates and a candidate detail opens.
7. Settings → "Eksportuj dane" downloads a JSON file.
8. The network panel shows requests only to the deployed address (no external hosts).
9. The address uses HTTPS and the certificate is valid.

If any step fails, roll back (below) and record what failed.

## Hosting: Vercel (Hobby plan)

Chosen by the owner on 2026-12-03. Facts below were checked against the Vercel documentation on that date ([Instant Rollback](https://vercel.com/docs/instant-rollback), [Hobby plan](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits), [notifications](https://vercel.com/docs/notifications)).

- Project settings: Framework Preset Vite, Build Command `npm run build`, Output Directory `dist`, no environment variables. Set them explicitly rather than relying on detection, and confirm the Node.js version setting is 24.x.
- Do not add a rewrite to `/index.html`: routes use `#`, so every address is served by `index.html` already.
- Production deploys come from the `main` branch; pull requests get preview addresses.
- Hobby includes 100 GB Fast Data Transfer and 1,000,000 CDN requests per month and allows 100 MB per static upload. The build is about 15 MB and a first visit downloads about 1 MB. When a Hobby limit is exceeded, the feature stops until the 30-day cycle ends; the Hobby pages list no overage charges.
- The pages above do not state who may use Hobby. Before publishing, read Vercel's fair-use guidelines and confirm a course prototype fits the Hobby plan (not checked in this pass).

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

The app sends no telemetry by design (privacy page, FEATURES SYS-03). Errors are found through the post-release smoke check, the Vercel deployment list and build logs, and reports from testers. Vercel emails the deployment's creator about failed deployments by default (My Notifications → Deployment Failures). A static site has no runtime function logs, so a broken page after a successful deployment is found only by the smoke check or by testers. The project owner responds to outages (decided 2026-12-03) and learns about failed deployments from Vercel's e-mail; keep Deployment Failures e-mails enabled for the owner's Vercel account.

## Audience

Course participants and instructors plus usability testers (owner decision, 2026-12-03). The site is not promoted publicly; `index.html` sets `noindex`, but anyone with the address can open it. Revisit the limits above before any public promotion.

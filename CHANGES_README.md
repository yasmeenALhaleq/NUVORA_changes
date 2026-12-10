# NUVORA changes

New and changed files for the NUVORA web app + PWA, to be copied into the project repo with the same paths.

## New files
- `src/lib/neon.ts`, `src/lib/data.ts`, `src/lib/metrics.ts`, `src/lib/format.ts`, `src/lib/types.ts`, `src/lib/theme.tsx`, `src/lib/app-context.tsx`
- `src/components/` Shell, AuthScreen, Logo, Icon, ui, charts
- `src/pages/` Dashboard, Analytics, Products, Expenses
- `public/manifest.webmanifest`, `public/sw.js`, `public/favicon.ico`, `public/icons/*` (NUVORA Fold logo, PNG/SVG)
- `db/001_schema.sql` (documentation of the Neon schema, already applied)

## Changed files
`index.html`, `package.json`, `pnpm-lock.yaml`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `public/favicon.png`, `.figma/make/favicon.png`, `.figma/make/site.json`

## Backend
Neon Auth (sign-in) + Neon Data API with Row Level Security. No secrets in the repo: the two URLs in `src/lib/neon.ts` are public endpoints.
After publishing, add the published site URL as a trusted domain in Neon Auth (Neon Console, Auth settings).

## Update 2: forgot password, Arabic (RTL), horizontal logo, logo guide
- **Forgot password**: `src/components/AuthScreen.tsx` (request link, "check your email", set new password, expired-link state). Uses Neon Auth `requestPasswordReset` / `resetPassword`. The emailed link returns to the site root with `?reset=1&token=...`, handled in `src/App.tsx`.
- **Arabic + English**: `src/lib/i18n.tsx` (provider, `t()`, `tv()`), `src/lib/ar.ts` (all Arabic strings), `src/components/LangSwitch.tsx`. Language is saved in the browser; the page switches to RTL (`dir="rtl"`) and uses logical Tailwind classes (`start/end`, `ps/pe`).
- `src/lib/format.ts`: numbers keep Western digits, dates and currency (JOD shown as د.أ) follow the language.
- Arabic font: Noto Sans Arabic added in `index.html` and `src/index.css`.
- Changed files: `index.html`, `src/App.tsx`, `src/index.css`, `src/components/{AuthScreen,Shell,ui,charts}.tsx`, `src/lib/{format,metrics}.ts`.
- New files: `src/components/LangSwitch.tsx`, `src/lib/i18n.tsx`, `src/lib/ar.ts`.
- **Brand**: `brand/lockup/svg` + `brand/lockup/png` (horizontal logo: on dark, on light, mono white, mono black) and `brand/NUVORA-logo-guide.pdf` (Arabic usage guide).
- Neon note: password-reset emails go out through Neon's shared email sender (English template). The site URL must stay in Neon Auth trusted domains.

## Update 3: Arabic translation of the four pages
- `src/pages/{Dashboard,Analytics,Products,Expenses}.tsx` now use `useI18n()` (`t()` / `tv()`) for all labels, chips, confirmations and chart names, so the pages switch fully between English and Arabic (RTL). Previous commit only had the Arabic wiring in the shell, auth and shared components.


## Security hardening (December 2026)
- `db/002_restrict_function_execute.sql`: revoke default PUBLIC/anonymous execution on `public.uid()` and `public.seed_demo_data()`, then grant execution to the signed-in `authenticated` role only. Both functions remain SECURITY INVOKER.
- Apply this migration to the NUVORA Neon database after reviewing it. It is included in this repository but has **not** been applied to the live database.
- Data loading now adds explicit `store_id` filters (and constrains order items to this store's order IDs); RLS remains the actual security boundary.
- Date/month calculations use local calendar keys and exclude future-dated traffic/expenses from period summaries.


## Same-store relational integrity (December 2026)
- `db/003_enforce_same_store_references.sql` adds a `store_id` to `order_items`, backfills it from each parent order, and maintains it with a database trigger so existing browser inserts do not need to send it.
- Replaces the customer, order-item/order, and order-item/product single-column foreign keys with composite foreign keys that require matching `store_id` values. Deleting a customer or product still nulls only the optional reference column; deleting an order still cascades its items.
- The migration checks for existing cross-store or orphan references before changing constraints and aborts if any are found.
- This migration is committed to the branch but has **not** been run against Neon. Review and test it on a disposable/test branch before applying it to the live database.

## Update 4 — Guest browsing

- Visitors who are not signed in now see the app with a built-in sample shop (`src/lib/guest.ts`, browser-only, never touches the database).
- Any main action (add / edit / delete product or expense, set goal, load demo data) opens the sign-in screen over the page; "Keep browsing" closes it.
- After signing in, the real shop loads and the sample data disappears.
- Files: `src/App.tsx`, `src/lib/guest.ts`, `src/lib/app-context.tsx`, `src/components/{AuthScreen,Shell}.tsx`, `src/pages/{Dashboard,Products,Expenses}.tsx`, `src/lib/ar.ts`.

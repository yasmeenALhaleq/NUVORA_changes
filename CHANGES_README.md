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

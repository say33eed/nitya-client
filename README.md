# nitya client

everyday needs, simplified.

Next.js App Router frontend for a Bangladesh-first grocery marketplace. The temporary smoke page at / and the /api/health rewrite are the only application routes in this milestone. Assignment 10 category 07 calls the project GreenBasket. The approved product name is nitya.

Live URL pending deployment approval.

## Local development

Use Node 24 and npm 11. On Windows open nitya.code-workspace to keep caches on D:. From this repository run the following commands, skipping npm ci when dependencies are already installed.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:3000. Start nitya-server on port 4000 for /api/health. To override API_ORIGIN, copy .env.example to .env.local and use a bare origin without a trailing slash. Rebuild after changes.

Run npm.cmd run lint, npm.cmd run typecheck, npm.cmd test and npm.cmd run build. Use npm.cmd start after building. Tests use Node 24 and the same test cases are configured for Vitest.

## Packages and layout

Next.js, React, React DOM, Zod, Lucide React, Tailwind CSS and PostCSS. src/app holds layout, global CSS and smoke page. src/config contains validation. tests covers configuration and e2e holds Playwright checks. TypeScript and ESLint are local dev tools. See package.json and package-lock.json for exact versions.

## Pending network setup

Prettier and Vitest plus Playwright are configured but missing from the offline installation. With registry access, install them locally and review the resulting manifest and lockfile changes.

```powershell
npm.cmd install -D -E --strict-peer-deps --engine-strict vitest@5 prettier@3 @playwright/test@1.64.1
npm.cmd run test:vitest
npm.cmd run format:check
npm.cmd exec -- playwright install chromium
npm.cmd run test:e2e
```

Never commit local environment files, generated builds or secrets. See AGENTS.md before editing.

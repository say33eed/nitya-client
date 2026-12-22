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

Run npm.cmd run lint, npm.cmd run typecheck, npm.cmd test and npm.cmd run build. Production builds and startup both require API_ORIGIN. In PowerShell set $env:API_ORIGIN = 'http://127.0.0.1:4000' for the real local API before npm.cmd run build and keep it set for npm.cmd start. Rebuild whenever the origin changes. Tests use Node 24 and the same test cases are configured for Vitest.

## Packages and layout

Next.js, React, React DOM, Zod, Lucide React, Tailwind CSS and PostCSS. src/app holds layout, global CSS and smoke page. src/config contains validation. tests covers configuration and e2e holds Playwright checks. TypeScript and ESLint are local dev tools. See package.json and package-lock.json for exact versions.

## Quality checks

Run npm.cmd run test:vitest and npm.cmd run format:check after npm.cmd ci. Use npm.cmd run format to apply formatting.

Install the headless Chromium shell once with npm.cmd exec -- playwright install chromium --only-shell. For browser tests use the isolated fixture instead. Leave ports 3417 and 4417 free.

```powershell
$env:API_ORIGIN = 'http://127.0.0.1:4417'
npm.cmd run build
npm.cmd run test:e2e
```

Restore the real API origin and rebuild before normal use. On Vercel supply a bare HTTPS API_ORIGIN. Responses disable MIME sniffing and framing and limit cross-origin referrers to the origin on secure requests.

Never commit local environment files, generated builds or secrets. See AGENTS.md before editing.

### Patch 002

Better Auth client and same-origin cookie-preserving proxy routes are available at /api/auth and /api/account/access. The smoke page remains until the auth UI patch. See shared docs/PATCH_002.md.

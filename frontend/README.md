# Frontend

`/admin/players` lists registrations with search, pagination, a duplicate-name/DOB filter, category links, and confirmed delete controls. Access it through All players in the dashboard header. `npm run test:players` covers the list and category popup with mocked API responses; use the local server on port 5174.

## Registration checks

With the local server running on port 5174, `npm run test:delete` checks the Delete player confirmation, successful callback, and error/retry behavior using mocked Supabase requests. It never deletes live player records.

Use Node.js 22.18+ or newer for the native TypeScript unit tests. `npm run test` checks name cleanup and duplicate-error handling. For the browser checks, start the dev server on port 5174, then run `npm run test:browser`. The tests use the installed Edge browser, a 390×650 viewport, and mock all Supabase requests, so no live player records are created.

Set `PPL_TEST_URL` for another local server URL, or `PPL_BROWSER_CHANNEL` to another installed Playwright-supported browser channel. Browser screenshots are saved under the ignored `test-results/` folder.

Before publishing the new registration flow, apply `../backend/supabase/migrations/20261224_registration_guard.sql` in Supabase. The public duplicate lookup must exist before the frontend deploys.

React + TypeScript + Vite. Run `npm run dev` here, or use the forwarding commands in the repository root.

Keep screen markup in `src/pages`, reusable UI in `src/components`, stateful workflows in `src/hooks`, and Supabase access in `src/services`. `src/app/AppRouter.tsx` is the route table. `src/config/routes.ts` defines route paths and link helpers; `src/config/league.ts` defines league branding.

Place the Supabase environment configuration in this folder's `.env`, using `.env.example` as a template. Vite embeds frontend environment values during the build. The backend schema is maintained separately at `../backend/supabase/schema.sql`.

Images in `public/` use Vite's `BASE_URL`, so they work locally and under the existing GitHub Pages prefix.

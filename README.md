# PPL 2027

Cricket league player registration and auction preparation, built with React, TypeScript, Vite and Supabase.

## Repository layout

```text
frontend/
  public/                 League artwork and static assets
  src/
    app/                  Routing and GitHub Pages redirects
    pages/                Registration and admin screens
    components/           Reusable UI, authentication guard and layout
    hooks/                Dashboard and registration state/actions
    services/             Supabase queries, auth and photo preparation
    config/               Supabase client, routes and league identity
    types/                Domain types
    utils/                Shared helpers
  .env                    Local Supabase configuration (ignored by Git)
backend/
  supabase/               Database schema and permission repair SQL
  legacy/firebase/        Archived Firebase rules/setup
docs/
  DEPLOYMENT.md           Hosting and deployment instructions
  legacy/                 Previous documentation retained for reference
```

Supabase hosts the database, authentication and photo storage. There is no separate Python or Node backend process to start. Browser-side Supabase SDK calls belong in `frontend/src/services`; database SQL belongs in `backend/supabase`.

## Start locally

From `PPL2026`, the repository root:

```powershell
npm run setup
npm run dev
```

If dependencies are already installed, run only `npm run dev`. Existing dependencies and the local `.env` were moved into `frontend/` during the reorganization.

For a fresh checkout, copy `frontend/.env.example` to `frontend/.env` and enter the Supabase Project URL and publishable/anon key. Keep service-role secrets out of frontend code.

For a new Supabase project, run `backend/supabase/schema.sql` in the SQL Editor once. Existing configured projects do not need to rerun setup because of this folder change. If an existing project lacks table grants, use `backend/supabase/fix-permissions.sql`.

Create admin credentials under Supabase Authentication → Users. Current policies allow every authenticated user to manage league data; keep public sign-ups disabled when only manually created admin accounts should exist.

## Commands

```powershell
npm run dev
npm run build
npm run lint
npm run preview
npm run deploy
```

These commands forward to the frontend package. You can also run them inside `frontend/`.

## Pages

- `/`: Public player registration
- `/admin/login`: Admin sign in
- `/admin/home`: League artwork and dashboard link
- `/admin/dashboard`: Player search and category management
- `/admin/players`: All registrations, duplicate filter and delete controls
- `/admin/categories/:categoryId`: Dynamic category roster with player photos
- `/admin/players/:playerId`: Player details
- `/admin/players/:playerId/edit`: Edit a player or photo

The existing GitHub Pages deployment prefix `/PPL2026/` is preserved. League branding is PPL 2027.

The unslop design skill is by Damir Sokolovsky: https://github.com/heydamir/unslop (CC BY 4.0).

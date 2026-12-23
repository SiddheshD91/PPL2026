# Frontend

React + TypeScript + Vite. Run `npm run dev` here, or use the forwarding commands in the repository root.

Keep screen markup in `src/pages`, reusable UI in `src/components`, stateful workflows in `src/hooks`, and Supabase access in `src/services`. `src/app/AppRouter.tsx` is the route table. `src/config/routes.ts` defines route paths and link helpers; `src/config/league.ts` defines league branding.

Place the Supabase environment configuration in this folder's `.env`, using `.env.example` as a template. Vite embeds frontend environment values during the build. The backend schema is maintained separately at `../backend/supabase/schema.sql`.

Images in `public/` use Vite's `BASE_URL`, so they work locally and under the existing GitHub Pages prefix.

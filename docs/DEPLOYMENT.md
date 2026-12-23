# Deployment

The folder split preserves GitHub Pages hosting and its `/PPL2026/` URL prefix.

## Build

From the repository root, run `npm run setup` for a fresh installation, then `npm run build`. Production files are written to `frontend/dist/`.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env` locally or as build-environment variables in your hosting provider. Values must be present when Vite builds the app.

## GitHub Pages

Run `npm run deploy` from the repository root. This forwards to the frontend package, builds it and publishes `frontend/dist/` using gh-pages. `frontend/public/404.html` and the redirect handler support direct route navigation.

For CI, install using `npm --prefix frontend ci` and upload `frontend/dist/`, not the old root `dist/`.

## Other hosts

Use `frontend` as the build root, `npm run build` as the build command, and `dist` as the publish directory. Set `base` in `frontend/vite.config.ts` to the hosting path (`/` for a root-domain deployment). The router reads the same Vite base. Configure SPA rewrites to `index.html`.

Configure the deployment URL in Supabase's authentication settings. Database migrations are separate from frontend deployment; moving folders does not change the live database.

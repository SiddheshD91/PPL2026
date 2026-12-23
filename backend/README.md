# Backend

The backend is hosted by Supabase: PostgreSQL, Authentication and Storage. No local backend service or Conda environment is required.

- `supabase/schema.sql`: Initial players/categories schema, table grants, row-level policies and photo bucket.
- `supabase/fix-permissions.sql`: Re-runnable table-grant repair for an existing project.
- `legacy/firebase/`: Preserved Firebase files from the previous implementation; not active.

Run SQL files using the Supabase Dashboard SQL Editor. The folder move does not alter the live database. Do not rerun the initial schema on an already configured database: its named policy creation statements are intended for initial setup.

Player photographs are stored in the `player-photos` bucket; the database stores their URLs. Public registrations can insert players. Authenticated users can read/update players and manage categories. Category capacity is enforced by a database check of at most eight IDs.

For future schema changes, add dated SQL files in `supabase/migrations/`, document the order here, and apply them deliberately in the SQL Editor. The frontend communicates directly with Supabase using its anon/publishable key and authenticated session; row-level security enforces access.

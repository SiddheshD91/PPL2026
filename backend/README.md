# Backend

## Registration duplicate guard

Before deploying the updated registration form, run `supabase/migrations/20261224_registration_guard.sql` in the Supabase SQL Editor. It preserves all existing player records, seeds a private registration-key table, and atomically rejects future registrations sharing the same normalized name and DOB. Capitalization and repeated whitespace are ignored; different DOBs remain distinct. Updates and deletions keep the keys in sync.

The public `player_registration_exists` function returns only a boolean, so the frontend can reject duplicates before uploading another photo without exposing player records. A database primary key and trigger enforce the check even for simultaneous requests. Do not manually modify the private key table.

Use `supabase/check_duplicate_registrations.sql` for a read-only report of existing duplicates. No records are automatically deleted or merged. Optional database checks in `supabase/tests/registration_guard.sql` run in a transaction that is rolled back; these require the migration first.

The backend is hosted by Supabase: PostgreSQL, Authentication and Storage. No local backend service or Conda environment is required.

- `supabase/schema.sql`: Initial players/categories schema, table grants, row-level policies and photo bucket.
- `supabase/fix-permissions.sql`: Re-runnable table-grant repair for an existing project.
- `legacy/firebase/`: Preserved Firebase files from the previous implementation; not active.

Run SQL files using the Supabase Dashboard SQL Editor. The folder move does not alter the live database. Do not rerun the initial schema on an already configured database: its named policy creation statements are intended for initial setup.

Player photographs are stored in the `player-photos` bucket; the database stores their URLs. Public registrations can insert players. Authenticated users can read/update players and manage categories. Category capacity is enforced by a database check of at most eight IDs.

For future schema changes, add dated SQL files in `supabase/migrations/`, document the order here, and apply them deliberately in the SQL Editor. The frontend communicates directly with Supabase using its anon/publishable key and authenticated session; row-level security enforces access.

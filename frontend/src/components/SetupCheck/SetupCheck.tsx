import type { ReactNode } from 'react';

const SetupCheck = ({ children }: { children: ReactNode }) => {
  const missing = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'].filter(
    (name) => !import.meta.env[name],
  );
  if (missing.length === 0) return <>{children}</>;

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        fontFamily: 'system-ui',
      }}
    >
      <section
        style={{ maxWidth: 680, padding: 32, borderRadius: 12, boxShadow: '0 8px 30px #0002' }}
      >
        <h1>Supabase Configuration Missing</h1>
        <p>
          Create <code>.env</code> in the <code>frontend</code> folder and add:
        </p>
        <pre
          style={{ padding: 16, overflow: 'auto', background: '#f4f4f4' }}
        >{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key`}</pre>
        <p>
          Run <code>backend/supabase/schema.sql</code> in the Supabase SQL Editor, then restart{' '}
          <code>npm run dev</code> from the repository root.
        </p>
        <p>Missing: {missing.join(', ')}</p>
      </section>
    </main>
  );
};

export default SetupCheck;

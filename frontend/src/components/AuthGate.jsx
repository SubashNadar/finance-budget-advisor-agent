import { useAuth0 } from '@auth0/auth0-react';

export default function AuthGate() {
  const { loginWithRedirect, isLoading } = useAuth0();

  return (
    <div style={styles.wrap}>
      <div style={styles.card}>
        <span style={styles.eyebrow}>Ledger</span>
        <h1 style={styles.title}>Your money, laid out plainly.</h1>
        <p style={styles.sub}>
          Sign in to track spending, get categorized insights, and plan savings goals with an agent
          that keeps context for the session.
        </p>
        <button style={styles.btn} onClick={() => loginWithRedirect()} disabled={isLoading}>
          {isLoading ? 'Loading…' : 'Sign in to continue'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    maxWidth: 400,
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    padding: '32px 28px',
  },
  eyebrow: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'var(--teal)',
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: 24,
    fontWeight: 600,
    margin: '8px 0 12px',
    color: 'var(--text-hi)',
  },
  sub: { fontSize: 14, color: 'var(--text-lo)', lineHeight: 1.6, marginBottom: 22 },
  btn: {
    width: '100%',
    background: 'var(--teal)',
    color: 'var(--ink)',
    border: 'none',
    borderRadius: 'var(--radius)',
    padding: '11px 0',
    fontSize: 14,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
  },
};

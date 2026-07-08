import { useAuth0 } from '@auth0/auth0-react';
import Spinner from './Spinner';

const TREND = [
  { month: 'Feb', pct: 42 },
  { month: 'Mar', pct: 58 },
  { month: 'Apr', pct: 50 },
  { month: 'May', pct: 74 },
  { month: 'Jun', pct: 64 },
  { month: 'Jul', pct: 88 },
];

export default function AuthGate() {
  const { loginWithRedirect, isLoading } = useAuth0();

  const handleSignIn = () => {
    loginWithRedirect().catch((err) => {
      console.error('[AuthGate] loginWithRedirect() failed:', err);
    });
  };

  return (
    <div style={styles.wrap}>
      <div className="authgate-grid" style={styles.grid}>
        <div style={styles.left}>
          <span style={styles.eyebrow}>Ledger</span>
          <h1 style={styles.headline}>Know where every rupee goes.</h1>
          <p style={styles.caption}>Spending trend, at a glance</p>
          <div style={styles.chart}>
            {TREND.map((t, i) => (
              <div key={t.month} style={styles.bar}>
                <div style={{ ...styles.barFill, height: `${t.pct}%`, opacity: i === TREND.length - 1 ? 1 : 0.55 }} />
              </div>
            ))}
          </div>
          <div style={styles.chartLabels}>
            {TREND.map((t) => (
              <span key={t.month} className="mono" style={styles.chartLabel}>{t.month}</span>
            ))}
          </div>
        </div>

        <div style={styles.right}>
          <span style={styles.word}>Welcome back</span>
          <p style={styles.sub}>
            Sign in to pick up where your ledger left off — spending, goals, and the advisor all in one place.
          </p>
          <button
            style={{ ...styles.btn, ...(isLoading ? styles.btnDisabled : {}) }}
            onClick={handleSignIn}
            disabled={isLoading}
          >
            {isLoading ? <Spinner size={15} color="var(--ink)" /> : 'Continue with Auth0 →'}
          </button>
          <p style={styles.fine}>No password stored by Ledger, ever.</p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    background: 'var(--ink)',
  },
  grid: {
    maxWidth: 1040,
    width: '100%',
    minHeight: 480,
    borderRadius: 'var(--radius)',
    overflow: 'hidden',
    boxShadow: 'var(--shadow-card)',
    border: '1px solid var(--ink-line)',
  },
  left: {
    padding: '56px 52px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    background:
      'repeating-linear-gradient(to bottom, transparent 0, transparent 27px, rgba(31,182,164,0.08) 27px, rgba(31,182,164,0.08) 28px), var(--ink)',
  },
  eyebrow: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11.5,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'var(--teal)',
    marginBottom: 16,
  },
  headline: {
    fontFamily: 'var(--font-display)',
    fontSize: 38,
    fontWeight: 600,
    lineHeight: 1.2,
    color: 'var(--text-hi)',
    margin: '0 0 40px',
    maxWidth: '15ch',
  },
  caption: {
    fontSize: 12,
    color: 'var(--text-lo)',
    margin: '0 0 12px',
  },
  chart: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 10,
    height: 84,
  },
  bar: {
    flex: 1,
    height: '100%',
    display: 'flex',
    alignItems: 'flex-end',
  },
  barFill: {
    width: '100%',
    background: 'var(--teal)',
    borderRadius: '3px 3px 0 0',
  },
  chartLabels: {
    display: 'flex',
    gap: 10,
    marginTop: 8,
  },
  chartLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 10.5,
    color: 'var(--text-lo)',
  },
  right: {
    padding: '56px 52px',
    background: 'var(--bone)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  word: {
    fontFamily: 'var(--font-display)',
    fontSize: 16,
    fontWeight: 700,
    color: 'var(--text-on-bone)',
    marginBottom: 10,
  },
  sub: { fontSize: 13.5, color: 'var(--text-on-bone-lo)', lineHeight: 1.65, marginBottom: 28 },
  btn: {
    width: '100%',
    background: 'var(--teal)',
    color: 'var(--ink)',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    padding: '13px 0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14.5,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
  },
  btnDisabled: {
    opacity: 0.75,
    cursor: 'wait',
  },
  fine: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10.5,
    color: 'var(--text-on-bone-lo)',
    textAlign: 'center',
    marginTop: 16,
  },
};

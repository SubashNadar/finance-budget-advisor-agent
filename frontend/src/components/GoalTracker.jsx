function monthsUntil(dateStr) {
  const now = new Date();
  const target = new Date(dateStr);
  const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(months, 1);
}

function symbolFor(currency) {
  return { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' }[currency] || currency;
}

export default function GoalTracker({ goals }) {
  if (!goals.length) {
    return <p style={styles.empty}>No savings goals yet — add one from the form above.</p>;
  }

  return (
    <div style={styles.wrap}>
      {goals.map((g) => {
        const sym = symbolFor(g.currency);
        const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
        const remaining = g.target - g.saved;
        const months = monthsUntil(g.targetDate);
        const perMonth = Math.ceil(remaining / months);
        return (
          <div key={g.id} style={styles.card}>
            <div style={styles.cardHeader}>
              <span style={styles.goalName}>{g.name}</span>
              <span className="mono" style={styles.goalPct}>~{pct}%</span>
            </div>
            <div style={styles.track}>
              <div style={{ ...styles.fill, width: `${pct}%` }} />
            </div>
            <div style={styles.cardFooter}>
              <span className="mono" style={styles.goalNums}>
                ~{sym}{g.saved.toLocaleString('en-IN')} / {sym}{g.target.toLocaleString('en-IN')} (estimated)
              </span>
              <span style={styles.goalHint}>
                {sym}{perMonth.toLocaleString('en-IN')}/mo to reach it by {g.targetDate}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const styles = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 12 },
  card: {
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-card)',
    padding: 16,
  },
  cardHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: 10 },
  goalName: { fontSize: 14, fontWeight: 600, color: 'var(--text-hi)' },
  goalPct: { fontSize: 13, color: 'var(--teal)', fontWeight: 600 },
  track: { height: 7, background: 'var(--ink-line)', borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', background: 'var(--teal)', transition: 'width 300ms ease' },
  cardFooter: { display: 'flex', flexDirection: 'column', gap: 3, marginTop: 8 },
  goalNums: { fontSize: 12.5, color: 'var(--text-hi)' },
  goalHint: { fontSize: 11.5, color: 'var(--text-lo)' },
  empty: { color: 'var(--text-lo)', fontSize: 13.5, padding: '20px 4px' },
};

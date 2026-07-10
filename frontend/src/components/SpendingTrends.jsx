export default function SpendingTrends({ insights }) {
  if (!insights) return null;

  const months = insights.monthly_spending || [];
  const recurring = insights.recurring_expenses || [];
  const maximum = Math.max(...months.map((month) => month.expenses), 1);
  const hasSpending = months.some((month) => month.expenses > 0);

  return (
    <section style={styles.panel} aria-label="Recent spending trends">
      <div style={styles.header}>
        <div>
          <span style={styles.eyebrow}>Recent patterns</span>
          <h2 style={styles.title}>Monthly spending</h2>
        </div>
        <span className="mono" style={styles.range}>
          {insights.months_analyzed} month view
        </span>
      </div>

      {hasSpending ? (
        <div style={styles.chart}>
          {months.map((month) => (
            <div key={month.period} style={styles.column}>
              <span className="mono" style={styles.amount}>
                {month.expenses.toLocaleString('en-IN')}
              </span>
              <div style={styles.track}>
                <div
                  style={{
                    ...styles.bar,
                    height: `${Math.max((month.expenses / maximum) * 100, month.expenses ? 4 : 0)}%`,
                  }}
                />
              </div>
              <span className="mono" style={styles.month}>
                {month.period.slice(5)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p style={styles.empty}>Add expenses across different dates to see a monthly trend.</p>
      )}

      {recurring.length > 0 && (
        <div style={styles.recurring}>
          <span style={styles.recurringLabel}>Recurring candidates</span>
          {recurring.slice(0, 3).map((item) => (
            <span key={`${item.merchant}-${item.category}`} style={styles.chip}>
              {item.merchant} · {item.average_amount.toLocaleString('en-IN')}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

const styles = {
  panel: {
    marginTop: 18,
    padding: '20px 24px',
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  eyebrow: {
    color: 'var(--teal)',
    fontFamily: 'var(--font-mono)',
    fontSize: 10.5,
    letterSpacing: '0.11em',
    textTransform: 'uppercase',
  },
  title: { margin: '4px 0 0', color: 'var(--text-hi)', fontSize: 16, fontWeight: 600 },
  range: { color: 'var(--text-lo)', fontSize: 10.5 },
  chart: { display: 'flex', alignItems: 'flex-end', gap: 12, height: 132, marginTop: 18 },
  column: { flex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  amount: { color: 'var(--text-lo)', fontSize: 9.5, minHeight: 16 },
  track: {
    flex: 1,
    width: '100%',
    display: 'flex',
    alignItems: 'flex-end',
    background: 'rgba(255,255,255,0.025)',
    borderRadius: '3px 3px 0 0',
  },
  bar: { width: '100%', background: 'var(--teal)', borderRadius: '3px 3px 0 0', minHeight: 0 },
  month: { color: 'var(--text-lo)', fontSize: 10, marginTop: 7 },
  empty: { color: 'var(--text-lo)', fontSize: 13, margin: '20px 0 4px' },
  recurring: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 18 },
  recurringLabel: { color: 'var(--text-lo)', fontSize: 11.5, marginRight: 2 },
  chip: {
    color: 'var(--text-hi)',
    background: 'rgba(31,182,164,0.1)',
    border: '1px solid rgba(31,182,164,0.25)',
    borderRadius: 999,
    padding: '5px 9px',
    fontSize: 11,
  },
};

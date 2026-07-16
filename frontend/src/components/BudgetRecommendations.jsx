function formatAmount(value, currency) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function BudgetRecommendations({ recommendation }) {
  if (!recommendation) return null;

  if (recommendation.status === 'insufficient_income_data') {
    return (
      <section style={styles.panel} aria-label="Budget recommendation">
        <span style={styles.eyebrow}>Suggested budget</span>
        <h2 style={styles.title}>Add income to build your plan</h2>
        <p style={styles.empty}>{recommendation.warnings[0]}</p>
      </section>
    );
  }

  const currency = recommendation.currency;
  const highlightedAllocations = recommendation.allocations
    .filter((item) => item.historical_average > 0)
    .slice(0, 4);

  return (
    <section style={styles.panel} aria-label="Budget recommendation">
      <div style={styles.header}>
        <div style={styles.headerText}>
          <span style={styles.eyebrow}>Suggested budget</span>
          <h2 style={styles.title}>Your monthly plan</h2>
        </div>
        <span className="mono" style={styles.method}>50 / 30 / 20 adjusted</span>
      </div>

      <div style={styles.pools}>
        {[
          ['Needs', recommendation.needs_budget],
          ['Wants', recommendation.wants_budget],
          ['Savings', recommendation.savings_target],
        ].map(([label, value]) => (
          <div key={label} style={styles.pool}>
            <span style={styles.poolLabel}>{label}</span>
            <strong className="mono" style={styles.poolValue}>
              {formatAmount(value, currency)}
            </strong>
          </div>
        ))}
      </div>

      {highlightedAllocations.length > 0 && (
        <div style={styles.allocations}>
          {highlightedAllocations.map((item) => (
            <div key={`${item.group}-${item.category}`} style={styles.allocationRow}>
              <div style={styles.allocationInfo}>
                <span style={styles.category}>{item.category}</span>
                <span style={styles.reason}>{item.reason}</span>
              </div>
              <strong className="mono" style={styles.allocationValue}>
                {formatAmount(item.recommended, currency)}
              </strong>
            </div>
          ))}
        </div>
      )}

      {recommendation.warnings.length > 0 && (
        <div style={styles.warnings}>
          {recommendation.warnings.map((warning) => (
            <p key={warning} style={styles.warning}>{warning}</p>
          ))}
        </div>
      )}
    </section>
  );
}

const styles = {
  panel: {
    padding: '16px clamp(12px, 5vw, 24px)',
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    minWidth: 0,
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  headerText: { minWidth: 0 },
  eyebrow: {
    color: 'var(--teal)',
    fontFamily: 'var(--font-mono)',
    fontSize: 10.5,
    letterSpacing: '0.11em',
    textTransform: 'uppercase',
  },
  title: { margin: '4px 0 0', color: 'var(--text-hi)', fontSize: 16, fontWeight: 600 },
  method: { color: 'var(--text-lo)', fontSize: 10.5, flex: '0 0 auto', whiteSpace: 'nowrap' },
  pools: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(84px, 1fr))',
    gap: 10,
    marginTop: 18,
  },
  pool: {
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
    padding: '10px 12px',
    background: 'rgba(255,255,255,0.025)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius-sm)',
    minWidth: 0,
  },
  poolLabel: { color: 'var(--text-lo)', fontSize: 11 },
  poolValue: { color: 'var(--text-hi)', fontSize: 14 },
  allocations: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 },
  allocationRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  allocationInfo: { flex: '1 1 0', minWidth: 0 },
  category: { display: 'block', color: 'var(--text-hi)', fontSize: 12.5 },
  reason: { display: 'block', color: 'var(--text-lo)', fontSize: 10.5, marginTop: 2 },
  allocationValue: { color: 'var(--teal)', fontSize: 12, flex: '0 0 auto', whiteSpace: 'nowrap' },
  warnings: { marginTop: 14, borderTop: '1px solid var(--ink-line)', paddingTop: 9 },
  warning: { color: 'var(--brick-dim)', fontSize: 11.5, margin: '5px 0' },
  empty: { color: 'var(--text-lo)', fontSize: 13, margin: '12px 0 0' },
};

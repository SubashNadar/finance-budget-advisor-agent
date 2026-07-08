const TABS = ['Transactions', 'Investments', 'Goals'];

export default function LedgerTabs({ active, onChange }) {
  return (
    <div style={styles.wrap}>
      {TABS.map((tab, i) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          style={{
            ...styles.tab,
            color: active === tab ? 'var(--text-hi)' : 'var(--text-lo)',
            borderBottom: active === tab ? '2px solid var(--teal)' : '2px solid transparent',
          }}
        >
          <span className="mono" style={styles.index}>0{i + 1}</span> {tab}
        </button>
      ))}
    </div>
  );
}

const styles = {
  wrap: { display: 'flex', gap: 4, borderBottom: '1px solid var(--ink-line)', marginBottom: 18 },
  tab: {
    background: 'none',
    border: 'none',
    padding: '8px 4px 12px',
    marginRight: 24,
    fontSize: 13.5,
    fontFamily: 'var(--font-display)',
    fontWeight: 500,
    transition: 'color 150ms ease',
  },
  index: { color: 'var(--teal)', marginRight: 4, fontSize: 11 },
};

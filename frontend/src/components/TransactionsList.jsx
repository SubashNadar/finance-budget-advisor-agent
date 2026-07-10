const _CATEGORY_MARK = {
  Food: '🄵',
  Rent: '🅁',
  Utilities: '🅄',
  Transport: '🅃',
  Shopping: '🅂',
  Entertainment: '🅴',
  Health: '🄷',
  Other: '🄾',
};

function symbolFor(currency) {
  return { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' }[currency] || currency;
}

export default function TransactionsList({ transactions }) {
  if (!transactions.length) {
    return <p style={styles.empty}>No transactions logged this session yet.</p>;
  }
  return (
    <div style={styles.stack}>
      {transactions.map((tx) => (
        <div key={tx.id} className="perf-edge" style={styles.stub}>
          <div style={styles.left}>
            <span style={styles.merchant}>{tx.merchant}</span>
            <span style={styles.meta}>
              {tx.category} · <span className="mono">{tx.date}</span>
            </span>
          </div>
          <div className="mono" style={styles.amount}>
            {symbolFor(tx.currency)}{Number(tx.amount).toLocaleString('en-IN')}
          </div>
        </div>
      ))}
    </div>
  );
}

const styles = {
  stack: { display: 'flex', flexDirection: 'column', gap: 8 },
  stub: {
    background: 'var(--bone)',
    color: 'var(--text-on-bone)',
    borderRadius: 'var(--radius-sm)',
    boxShadow: 'var(--shadow-card)',
    padding: '13px 16px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  left: { display: 'flex', flexDirection: 'column', gap: 3 },
  merchant: { fontSize: 14, fontWeight: 600 },
  meta: { fontSize: 12, color: 'var(--text-on-bone-lo)' },
  amount: { fontSize: 15, fontWeight: 600 },
  empty: { color: 'var(--text-lo)', fontSize: 13.5, padding: '20px 4px' },
};

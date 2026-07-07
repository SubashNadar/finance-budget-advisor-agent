import { useState } from 'react';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY'];

export default function TransactionForm({ onAdd }) {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [merchant, setMerchant] = useState('');
  const [tearing, setTearing] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!amount || !merchant) return;
    setTearing(true);
    await onAdd({ amount, currency, merchant });
    setTimeout(() => {
      setTearing(false);
      setAmount('');
      setMerchant('');
    }, 320);
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        ...styles.form,
        transform: tearing ? 'translateY(-14px) scale(0.98)' : 'none',
        opacity: tearing ? 0 : 1,
      }}
    >
      <div style={styles.row}>
        <input
          style={styles.merchantInput}
          placeholder="Where did the money go?"
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
        />
      </div>
      <div style={styles.row}>
        <input
          className="mono"
          style={styles.amountInput}
          type="number"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select style={styles.select} value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button type="submit" style={styles.addBtn}>Log it</button>
      </div>
    </form>
  );
}

const styles = {
  form: {
    background: 'var(--bone)',
    borderRadius: 'var(--radius)',
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    transition: 'transform 260ms ease, opacity 260ms ease',
  },
  row: { display: 'flex', gap: 8 },
  merchantInput: {
    flex: 1,
    border: 'none',
    background: 'transparent',
    color: 'var(--text-on-bone)',
    fontSize: 14.5,
    fontFamily: 'var(--font-body)',
    padding: '4px 2px',
  },
  amountInput: {
    width: 110,
    border: `1px solid ${'#C9BF9F'}`,
    borderRadius: 2,
    background: '#fff',
    color: 'var(--text-on-bone)',
    padding: '7px 8px',
    fontSize: 14,
  },
  select: {
    border: `1px solid #C9BF9F`,
    borderRadius: 2,
    background: '#fff',
    color: 'var(--text-on-bone)',
    fontSize: 13,
    padding: '0 6px',
  },
  addBtn: {
    background: 'var(--ink)',
    color: 'var(--bone)',
    border: 'none',
    borderRadius: 2,
    padding: '0 14px',
    fontSize: 13,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
  },
};

import { useState } from 'react';

function monthsUntil(dateStr) {
  const now = new Date();
  const target = new Date(dateStr);
  const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(months, 1);
}

function symbolFor(currency) {
  return { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' }[currency] || currency;
}

function GoalCard({ g, onContribute }) {
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const sym = symbolFor(g.currency);
  const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
  const remaining = Math.max(g.target - g.saved, 0);
  const months = monthsUntil(g.targetDate);
  const perMonth = Math.ceil(remaining / months);

  async function handleSubmit(e) {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0 || !onContribute) return;
    setSubmitting(true);
    try {
      await onContribute(g.id, value);
      setAmount('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <span style={styles.goalName}>{g.name}</span>
        <span className="mono" style={styles.goalPct}>{pct}%</span>
      </div>
      <div style={styles.track}>
        <div style={{ ...styles.fill, width: `${pct}%` }} />
      </div>
      <div style={styles.cardFooter}>
        <span className="mono" style={styles.goalNums}>
          {sym}{g.saved.toLocaleString('en-IN')} / {sym}{g.target.toLocaleString('en-IN')}
        </span>
        <span style={styles.goalHint}>
          {sym}{perMonth.toLocaleString('en-IN')}/mo to reach it by {g.targetDate}
        </span>
      </div>
      {onContribute && (
        <form style={styles.contributeRow} onSubmit={handleSubmit}>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder={`Add funds (${sym})`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={styles.contributeInput}
          />
          <button type="submit" style={styles.contributeBtn} disabled={submitting}>
            {submitting ? '…' : 'Add'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function GoalTracker({ goals, onContribute }) {
  if (!goals.length) {
    return <p style={styles.empty}>No savings goals yet — add one from the form above.</p>;
  }

  return (
    <div style={styles.wrap}>
      {goals.map((g) => (
        <GoalCard key={g.id} g={g} onContribute={onContribute} />
      ))}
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
  contributeRow: { display: 'flex', gap: 8, marginTop: 12 },
  contributeInput: {
    flex: 1,
    background: 'var(--ink)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-hi)',
    fontSize: 12.5,
    padding: '7px 10px',
  },
  contributeBtn: {
    background: 'var(--teal)',
    color: 'var(--ink)',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    fontSize: 12.5,
    fontWeight: 600,
    padding: '7px 14px',
  },
};

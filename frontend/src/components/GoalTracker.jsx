import { useState } from 'react';

function monthsUntil(dateStr) {
  const now = new Date();
  const target = new Date(dateStr);
  const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(months, 1);
}

export default function GoalTracker({ goals, onAdd }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name || !target || !targetDate) return;
    await onAdd({ name, target, targetDate });
    setName(''); setTarget(''); setTargetDate('');
    setShowForm(false);
  }

  return (
    <div style={styles.wrap}>
      {goals.map((g) => {
        const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
        const remaining = g.target - g.saved;
        const months = monthsUntil(g.targetDate);
        const perMonth = Math.ceil(remaining / months);
        return (
          <div key={g.id} style={styles.card}>
            <div style={styles.cardHeader}>
              <span style={styles.goalName}>{g.name}</span>
              <span className="mono" style={styles.goalPct}>{pct}%</span>
            </div>
            <div style={styles.track}>
              <div style={{ ...styles.fill, width: `${pct}%` }} />
            </div>
            <div style={styles.cardFooter}>
              <span className="mono" style={styles.goalNums}>
                ₹{g.saved.toLocaleString('en-IN')} / ₹{g.target.toLocaleString('en-IN')}
              </span>
              <span style={styles.goalHint}>
                ₹{perMonth.toLocaleString('en-IN')}/mo to reach it by {g.targetDate}
              </span>
            </div>
          </div>
        );
      })}

      {showForm ? (
        <form onSubmit={handleSubmit} style={styles.form}>
          <input style={styles.input} placeholder="Goal name" value={name} onChange={(e) => setName(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="mono" style={styles.input} type="number" placeholder="Target ₹" value={target} onChange={(e) => setTarget(e.target.value)} />
            <input className="mono" style={styles.input} type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
          <button type="submit" style={styles.saveBtn}>Set goal</button>
        </form>
      ) : (
        <button style={styles.newBtn} onClick={() => setShowForm(true)}>+ New savings goal</button>
      )}
    </div>
  );
}

const styles = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 12 },
  card: {
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    padding: 14,
  },
  cardHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: 8 },
  goalName: { fontSize: 14, fontWeight: 600, color: 'var(--text-hi)' },
  goalPct: { fontSize: 13, color: 'var(--teal)' },
  track: { height: 6, background: 'var(--ink-line)', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', background: 'var(--teal)' },
  cardFooter: { display: 'flex', flexDirection: 'column', gap: 3, marginTop: 8 },
  goalNums: { fontSize: 12.5, color: 'var(--text-hi)' },
  goalHint: { fontSize: 11.5, color: 'var(--text-lo)' },
  form: { display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--ink-raised)', border: '1px solid var(--ink-line)', borderRadius: 'var(--radius)', padding: 14 },
  input: { flex: 1, background: 'var(--ink)', border: '1px solid var(--ink-line)', borderRadius: 2, color: 'var(--text-hi)', padding: '7px 8px', fontSize: 13 },
  saveBtn: { background: 'var(--teal)', color: 'var(--ink)', border: 'none', borderRadius: 2, padding: '8px 0', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-display)' },
  newBtn: { background: 'transparent', border: '1px dashed var(--ink-line)', color: 'var(--text-lo)', borderRadius: 'var(--radius)', padding: '10px 0', fontSize: 13 },
};

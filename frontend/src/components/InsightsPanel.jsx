import { AlertTriangle } from 'lucide-react';

export default function InsightsPanel({ alerts }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div style={styles.alerts}>
      {alerts.map((a, i) => (
        <div key={i} style={styles.alertRow}>
          <AlertTriangle size={14} color="var(--brick-dim)" />
          <span style={styles.alertText}>{a}</span>
        </div>
      ))}
    </div>
  );
}

const styles = {
  alerts: { display: 'flex', flexDirection: 'column', gap: 6, marginTop: 14 },
  alertRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(229,72,77,0.12)',
    border: '1px solid rgba(229,72,77,0.35)',
    borderRadius: 'var(--radius-sm)',
    padding: '9px 12px',
  },
  alertText: { fontSize: 13, color: 'var(--brick-dim)' },
};

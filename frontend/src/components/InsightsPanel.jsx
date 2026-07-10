import { AlertTriangle } from 'lucide-react';

export default function InsightsPanel({ alerts }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div style={styles.alerts}>
      {alerts.map((alert, i) => (
        <div
          key={alert.code ? `${alert.code}-${alert.category || i}` : i}
          style={{
            ...styles.alertRow,
            ...(alert.severity === 'critical' ? styles.criticalRow : {}),
          }}
        >
          <AlertTriangle size={14} color="var(--brick-dim)" />
          <span style={styles.alertText}>{alert.message || alert}</span>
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
  criticalRow: {
    background: 'rgba(229,72,77,0.2)',
    borderColor: 'rgba(229,72,77,0.6)',
  },
};

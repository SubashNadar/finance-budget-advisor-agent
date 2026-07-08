import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertTriangle } from 'lucide-react';

const COLORS = ['#1FB6A4', '#F5A623', '#6C8EF5', '#E5484D', '#8B96B3', '#14887A', '#C084F5'];

export default function InsightsPanel({ insights }) {
  if (!insights) return null;
  const { byCategory, total, alerts } = insights;

  return (
    <div style={styles.wrap}>
      <div style={styles.chartCard}>
        <div style={styles.chartRow}>
          <div style={{ width: 160, height: 160 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="amount"
                  nameKey="category"
                  innerRadius={44}
                  outerRadius={70}
                  paddingAngle={2}
                  stroke="none"
                >
                  {byCategory.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
                  contentStyle={{ background: 'var(--ink-raised)', border: '1px solid var(--ink-line)', borderRadius: 3 }}
                  labelStyle={{ color: 'var(--text-hi)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={styles.legend}>
            {byCategory
              .sort((a, b) => b.amount - a.amount)
              .map((c, i) => (
                <div key={c.category} style={styles.legendRow}>
                  <span style={{ ...styles.dot, background: COLORS[i % COLORS.length] }} />
                  <span style={styles.legendLabel}>{c.category}</span>
                  <span className="mono" style={styles.legendAmount}>
                    ₹{Math.round(c.amount).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
          </div>
        </div>
        <div style={styles.totalRow}>
          <span style={styles.totalLabel}>Tracked this session</span>
          <span className="mono" style={styles.totalAmount}>₹{Math.round(total).toLocaleString('en-IN')}</span>
        </div>
      </div>

      {alerts?.length > 0 && (
        <div style={styles.alerts}>
          {alerts.map((a, i) => (
            <div key={i} style={styles.alertRow}>
              <AlertTriangle size={14} color="var(--brick-dim)" />
              <span style={styles.alertText}>{a}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 14, marginTop: 6 },
  chartCard: {
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-card)',
    padding: 18,
  },
  chartRow: { display: 'flex', gap: 16, alignItems: 'center' },
  legend: { flex: 1, display: 'flex', flexDirection: 'column', gap: 6 },
  legendRow: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 },
  dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  legendLabel: { flex: 1, color: 'var(--text-hi)' },
  legendAmount: { color: 'var(--text-lo)', fontSize: 12.5 },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTop: '1px solid var(--ink-line)',
  },
  totalLabel: { fontSize: 12.5, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  totalAmount: { fontSize: 15, fontWeight: 600, color: 'var(--text-hi)' },
  alerts: { display: 'flex', flexDirection: 'column', gap: 6 },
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

import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';

// Fixed color per bar (never cycled/reassigned by index), reusing the app's existing
// palette tokens as literal hex - same convention as IncomeBreakdownChart's SLICE_COLORS.
const BARS = [
  ['Balance', 'balance', '#2FA876'],
  ['Income', 'income', '#1F7A57'],
  ['Expenses', 'expenses', '#E5484D'],
  ['Investments', 'investments', '#F5A623'],
];

function formatCompact(value) {
  const abs = Math.abs(value);
  if (abs >= 100000) return `${(value / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return `${Math.round(value)}`;
}

export default function StatsChart({ summary }) {
  const data = BARS.map(([name, key, color]) => ({
    name,
    value: Math.max(summary?.[key] ?? 0, 0),
    color,
  }));

  return (
    <div style={styles.card}>
      <span style={styles.heading}>This month at a glance</span>
      <div style={styles.chartBox}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 18, right: 4, left: 4, bottom: 0 }}>
            <XAxis
              dataKey="name"
              interval={0}
              tick={{ fill: '#86A091', fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: '#1E2F24' }}
            />
            <Tooltip
              formatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
              contentStyle={{ background: 'var(--ink-raised)', border: '1px solid var(--ink-line)', borderRadius: 3 }}
              labelStyle={{ color: 'var(--text-hi)' }}
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
              <LabelList
                dataKey="value"
                position="top"
                formatter={formatCompact}
                style={{ fill: '#86A091', fontSize: 10 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const styles = {
  card: {
    background: 'var(--ink)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    padding: 14,
  },
  heading: {
    display: 'block',
    fontSize: 10.5,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-lo)',
    marginBottom: 4,
  },
  chartBox: { height: 130 },
};

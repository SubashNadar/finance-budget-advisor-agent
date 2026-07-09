import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

// Fixed hue per category (never cycled/reassigned by index) — validated for
// dark-surface contrast + CVD separation via the dataviz skill's palette validator.
const SLICE_COLORS = {
  Expenses: '#3987e5',
  Investments: '#199e70',
  Savings: '#c98500',
  'Remaining balance': '#008300',
};

export default function IncomeBreakdownChart({ data }) {
  if (!data || data.length === 0) return null;

  return (
    <div style={styles.chartCard}>
      <span style={styles.heading}>Where your income goes</span>
      <div style={styles.chartRow}>
        <div style={{ width: 140, height: 140, flexShrink: 0 }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={38}
                outerRadius={62}
                paddingAngle={2}
                stroke="none"
              >
                {data.map((slice) => (
                  <Cell key={slice.name} fill={SLICE_COLORS[slice.name]} />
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
          {data.map((slice) => (
            <div key={slice.name} style={styles.legendRow}>
              <span style={{ ...styles.dot, background: SLICE_COLORS[slice.name] }} />
              <span style={styles.legendLabel}>{slice.name}</span>
              <span className="mono" style={styles.legendAmount}>
                ₹{Math.round(slice.value).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const styles = {
  chartCard: {
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-card)',
    padding: 18,
    marginTop: 6,
  },
  heading: {
    display: 'block',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-lo)',
    marginBottom: 14,
  },
  chartRow: { display: 'flex', gap: 16, alignItems: 'center' },
  legend: { flex: 1, display: 'flex', flexDirection: 'column', gap: 6 },
  legendRow: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 },
  dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  legendLabel: { flex: 1, color: 'var(--text-hi)' },
  legendAmount: { color: 'var(--text-lo)', fontSize: 12.5 },
};

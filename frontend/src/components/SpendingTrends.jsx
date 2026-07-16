import { AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

function renderEndpointDot(props, lastIndex) {
  const { cx, cy, index } = props;
  if (index !== lastIndex) return null;
  return <circle key="endpoint" cx={cx} cy={cy} r={4} fill="#2FA876" stroke="#121D17" strokeWidth={2} />;
}

export default function SpendingTrends({ insights }) {
  if (!insights) return null;

  const months = insights.monthly_spending || [];
  const recurring = insights.recurring_expenses || [];
  const hasSpending = months.some((month) => month.expenses > 0);
  const chartData = months.map((month) => ({ period: month.period.slice(5), expenses: month.expenses }));
  const latest = months[months.length - 1]?.expenses;

  return (
    <section style={styles.panel} aria-label="Recent spending trends">
      <div style={styles.header}>
        <div>
          <span style={styles.eyebrow}>Recent patterns</span>
          <h2 style={styles.title}>Monthly spending</h2>
        </div>
        <span className="mono" style={styles.range}>
          {insights.months_analyzed} month view
        </span>
      </div>

      {hasSpending ? (
        <>
          <strong className="mono" style={styles.latest}>
            ₹{Math.round(latest).toLocaleString('en-IN')}
            <span style={styles.latestLabel}>this month</span>
          </strong>
          <div style={styles.chartBox}>
            <ResponsiveContainer>
              <AreaChart data={chartData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2FA876" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2FA876" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#1E2F24" strokeDasharray="3 3" />
                <XAxis
                  dataKey="period"
                  interval={0}
                  tick={{ fill: '#86A091', fontSize: 10 }}
                  tickLine={false}
                  axisLine={{ stroke: '#1E2F24' }}
                />
                <YAxis hide domain={[0, 'dataMax']} />
                <Tooltip
                  formatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
                  contentStyle={{ background: 'var(--ink-raised)', border: '1px solid var(--ink-line)', borderRadius: 3 }}
                  labelStyle={{ color: 'var(--text-hi)' }}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="#2FA876"
                  strokeWidth={2}
                  fill="url(#spendFill)"
                  dot={(props) => renderEndpointDot(props, chartData.length - 1)}
                  activeDot={{ r: 5, fill: '#2FA876', stroke: '#121D17', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <p style={styles.empty}>Add expenses across different dates to see a monthly trend.</p>
      )}

      {recurring.length > 0 && (
        <div style={styles.recurring}>
          <span style={styles.recurringLabel}>Recurring candidates</span>
          {recurring.slice(0, 3).map((item) => (
            <span key={`${item.merchant}-${item.category}`} style={styles.chip}>
              {item.merchant} · {item.average_amount.toLocaleString('en-IN')}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

const styles = {
  panel: {
    padding: '14px 16px',
    background: 'var(--ink)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  eyebrow: {
    color: 'var(--teal)',
    fontFamily: 'var(--font-mono)',
    fontSize: 10.5,
    letterSpacing: '0.11em',
    textTransform: 'uppercase',
  },
  title: { margin: '4px 0 0', color: 'var(--text-hi)', fontSize: 16, fontWeight: 600 },
  range: { color: 'var(--text-lo)', fontSize: 10.5 },
  latest: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 18,
    color: 'var(--text-hi)',
    fontSize: 20,
  },
  latestLabel: {
    fontFamily: 'var(--font-body)',
    fontWeight: 400,
    fontSize: 11.5,
    color: 'var(--text-lo)',
  },
  chartBox: { height: 132, marginTop: 6 },
  empty: { color: 'var(--text-lo)', fontSize: 13, margin: '20px 0 4px' },
  recurring: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 18 },
  recurringLabel: { color: 'var(--text-lo)', fontSize: 11.5, marginRight: 2 },
  chip: {
    color: 'var(--text-hi)',
    background: 'rgba(31,182,164,0.1)',
    border: '1px solid rgba(31,182,164,0.25)',
    borderRadius: 999,
    padding: '5px 9px',
    fontSize: 11,
  },
};

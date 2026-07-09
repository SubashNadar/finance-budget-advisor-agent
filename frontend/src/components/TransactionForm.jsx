import { useState } from 'react';
import Spinner from './Spinner';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY'];

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

const SUBMIT_LABELS = {
  expense: 'Log it',
  investment: 'Add investment',
  goal: 'Set goal',
};

export default function TransactionForm({ type, onAdd }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [intent, setIntent] = useState('expense');
  const [category, setCategory] = useState('');
  const [merchant, setMerchant] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayISO());

  const [investmentType, setInvestmentType] = useState('');
  const [assetName, setAssetName] = useState('');

  const [goalName, setGoalName] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [monthlyRequired, setMonthlyRequired] = useState('');
  const [priority, setPriority] = useState('medium');

  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');

  function resetFields() {
    setCategory('');
    setMerchant('');
    setExpenseDate(todayISO());
    setInvestmentType('');
    setAssetName('');
    setGoalName('');
    setTargetDate('');
    setMonthlyRequired('');
    setPriority('medium');
    setAmount('');
    setCurrency('INR');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!amount || submitting) return;
    if (type === 'expense' && !category) return;
    if (type === 'investment' && !investmentType) return;
    if (type === 'goal' && !targetDate) return;

    setSubmitting(true);
    setError(null);
    try {
      if (type === 'expense') {
        await onAdd({
          intent,
          amount: Number(amount),
          currency,
          category,
          date: expenseDate,
          merchant: merchant || undefined,
        });
      } else if (type === 'investment') {
        await onAdd({
          investment_type: investmentType,
          amount: Number(amount),
          currency,
          asset_name: assetName || undefined,
        });
      } else {
        await onAdd({
          goal_amount: Number(amount),
          currency,
          target_date: targetDate,
          monthly_required: monthlyRequired ? Number(monthlyRequired) : undefined,
          priority,
          notes: goalName || undefined,
        });
      }

      resetFields();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Something went wrong — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={styles.card}>
      {type === 'expense' && (
            <>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-flow">Flow</label>
                  <select id="tf-flow" style={styles.select} value={intent} onChange={(e) => setIntent(e.target.value)}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-category">Category</label>
                  <input
                    id="tf-category"
                    style={styles.input}
                    placeholder="Food, Rent, Salary…"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
              </div>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-merchant">Merchant (optional)</label>
                  <input
                    id="tf-merchant"
                    style={styles.input}
                    placeholder="Blue Tokai"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-date">Date</label>
                  <input
                    id="tf-date"
                    className="mono"
                    style={styles.input}
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {type === 'investment' && (
            <div style={styles.row}>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="tf-inv-type">Type</label>
                <input
                  id="tf-inv-type"
                  style={styles.input}
                  placeholder="Stock, Mutual Fund, Crypto…"
                  value={investmentType}
                  onChange={(e) => setInvestmentType(e.target.value)}
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="tf-asset">Asset (optional)</label>
                <input
                  id="tf-asset"
                  style={styles.input}
                  placeholder="NIFTYBEES"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                />
              </div>
            </div>
          )}

          {type === 'goal' && (
            <>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-goal-name">Goal name</label>
                  <input
                    id="tf-goal-name"
                    style={styles.input}
                    placeholder="Emergency fund"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-goal-date">Target date</label>
                  <input
                    id="tf-goal-date"
                    className="mono"
                    style={styles.input}
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </div>
              </div>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-monthly">Monthly (optional)</label>
                  <input
                    id="tf-monthly"
                    className="mono"
                    style={styles.input}
                    type="number"
                    inputMode="decimal"
                    placeholder="5,000"
                    value={monthlyRequired}
                    onChange={(e) => setMonthlyRequired(e.target.value)}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="tf-priority">Priority</label>
                  <select id="tf-priority" style={styles.select} value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div style={styles.field}>
            <label style={styles.label} htmlFor="tf-amount">{type === 'goal' ? 'Target amount' : 'Amount'}</label>
            <div style={styles.amountCombo}>
              <select
                className="mono"
                style={styles.currencySelect}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                id="tf-amount"
                className="mono"
                style={styles.amountInput}
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

      {error && <div style={styles.error}>{error}</div>}

      <button
        type="submit"
        style={{ ...styles.submitBtn, ...(submitting ? styles.submitBtnDisabled : {}) }}
        disabled={submitting}
      >
        {submitting ? <Spinner size={13} color="var(--ink)" /> : SUBMIT_LABELS[type]}
      </button>
    </form>
  );
}

const styles = {
  card: {
    background: 'var(--bone)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-card)',
    padding: '16px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginBottom: 16,
  },
  row: { display: 'flex', gap: 10, minWidth: 0 },
  field: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 },
  label: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10.5,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--text-on-bone-lo)',
  },
  input: {
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    border: '1px solid var(--bone-dim)',
    borderRadius: 'var(--radius-sm)',
    background: '#fff',
    color: 'var(--text-on-bone)',
    padding: '9px 10px',
    fontSize: 13.5,
    fontFamily: 'var(--font-body)',
  },
  select: {
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    border: '1px solid var(--bone-dim)',
    borderRadius: 'var(--radius-sm)',
    background: '#fff',
    color: 'var(--text-on-bone)',
    fontSize: 13.5,
    padding: '9px 6px',
  },
  amountCombo: {
    display: 'flex',
    minWidth: 0,
    border: '1px solid var(--bone-dim)',
    borderRadius: 'var(--radius-sm)',
    overflow: 'hidden',
    background: '#fff',
  },
  currencySelect: {
    flex: '0 0 auto',
    width: 62,
    border: 'none',
    borderRight: '1px solid var(--bone-dim)',
    borderRadius: 0,
    background: 'transparent',
    color: 'var(--text-on-bone-lo)',
    fontSize: 12.5,
    padding: '0 6px',
  },
  amountInput: {
    flex: '1 1 0',
    minWidth: 0,
    border: 'none',
    borderRadius: 0,
    background: 'transparent',
    color: 'var(--text-on-bone)',
    padding: '9px 10px',
    fontSize: 14.5,
  },
  submitBtn: {
    background: 'var(--ink)',
    color: 'var(--bone)',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    padding: '11px 0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13.5,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
  },
  submitBtnDisabled: {
    opacity: 0.7,
    cursor: 'wait',
  },
  error: {
    background: 'rgba(229,72,77,0.12)',
    border: '1px solid rgba(229,72,77,0.35)',
    borderRadius: 'var(--radius-sm)',
    color: '#B4373C',
    fontSize: 12.5,
    padding: '9px 12px',
  },
};

import { useState } from 'react';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY'];
const TYPES = ['Expense', 'Investment', 'Savings'];

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export default function TransactionForm({ onAddExpense, onAddInvestment, onAddSavingsGoal }) {
  const [type, setType] = useState('Expense');
  const [tearing, setTearing] = useState(false);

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
  const [notes, setNotes] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!amount) return;

    if (type === 'Expense') {
      if (!category) return;
      setTearing(true);
      await onAddExpense({
        intent,
        amount: Number(amount),
        currency,
        category,
        date: expenseDate,
        merchant: merchant || undefined,
        notes: notes || undefined,
      });
      setCategory('');
      setMerchant('');
    } else if (type === 'Investment') {
      if (!investmentType) return;
      setTearing(true);
      await onAddInvestment({
        investment_type: investmentType,
        amount: Number(amount),
        currency,
        asset_name: assetName || undefined,
        notes: notes || undefined,
      });
      setInvestmentType('');
      setAssetName('');
    } else {
      if (!targetDate) return;
      setTearing(true);
      await onAddSavingsGoal({
        goal_amount: Number(amount),
        currency,
        target_date: targetDate,
        monthly_required: monthlyRequired ? Number(monthlyRequired) : undefined,
        priority,
        notes: goalName || undefined,
      });
      setGoalName('');
      setTargetDate('');
      setMonthlyRequired('');
    }

    setTimeout(() => {
      setTearing(false);
      setAmount('');
      setNotes('');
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
      <div style={styles.typeRow}>
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            style={{ ...styles.typeBtn, ...(type === t ? styles.typeBtnActive : {}) }}
          >
            {t}
          </button>
        ))}
      </div>

      {type === 'Expense' && (
        <>
          <div style={styles.row}>
            <select style={styles.select} value={intent} onChange={(e) => setIntent(e.target.value)}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <input
              style={styles.merchantInput}
              placeholder="Category (Food, Rent, Salary…)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div style={styles.row}>
            <input
              style={styles.merchantInput}
              placeholder="Merchant / source (optional)"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
            />
            <input
              className="mono"
              style={styles.dateInput}
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>
        </>
      )}

      {type === 'Investment' && (
        <div style={styles.row}>
          <input
            style={styles.merchantInput}
            placeholder="Type (Stock, Mutual Fund, Crypto…)"
            value={investmentType}
            onChange={(e) => setInvestmentType(e.target.value)}
          />
          <input
            style={styles.merchantInput}
            placeholder="Asset name (optional)"
            value={assetName}
            onChange={(e) => setAssetName(e.target.value)}
          />
        </div>
      )}

      {type === 'Savings' && (
        <>
          <div style={styles.row}>
            <input
              style={styles.merchantInput}
              placeholder="Goal name"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
            />
            <input
              className="mono"
              style={styles.dateInput}
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div style={styles.row}>
            <input
              className="mono"
              style={styles.amountInput}
              type="number"
              inputMode="decimal"
              placeholder="Monthly (optional)"
              value={monthlyRequired}
              onChange={(e) => setMonthlyRequired(e.target.value)}
            />
            <select style={styles.select} value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </>
      )}

      <div style={styles.row}>
        <input
          className="mono"
          style={styles.amountInput}
          type="number"
          inputMode="decimal"
          placeholder={type === 'Savings' ? 'Target amount' : '0.00'}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select style={styles.select} value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button type="submit" style={styles.addBtn}>
          {type === 'Expense' ? 'Log it' : type === 'Investment' ? 'Add investment' : 'Set goal'}
        </button>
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
  typeRow: { display: 'flex', gap: 6, marginBottom: 2 },
  typeBtn: {
    flex: 1,
    background: 'transparent',
    border: '1px solid #C9BF9F',
    borderRadius: 2,
    color: 'var(--text-on-bone-lo)',
    fontSize: 12,
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    padding: '6px 0',
  },
  typeBtnActive: { background: 'var(--ink)', color: 'var(--bone)', border: '1px solid var(--ink)' },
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
  dateInput: {
    border: '1px solid #C9BF9F',
    borderRadius: 2,
    background: '#fff',
    color: 'var(--text-on-bone)',
    padding: '7px 8px',
    fontSize: 13,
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

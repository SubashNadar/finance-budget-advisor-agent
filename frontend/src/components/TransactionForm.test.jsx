import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TransactionForm from './TransactionForm';

function renderForm() {
  const onAddExpense = vi.fn().mockResolvedValue();
  const onAddInvestment = vi.fn().mockResolvedValue();
  const onAddSavingsGoal = vi.fn().mockResolvedValue();
  render(
    <TransactionForm
      onAddExpense={onAddExpense}
      onAddInvestment={onAddInvestment}
      onAddSavingsGoal={onAddSavingsGoal}
    />
  );
  return { onAddExpense, onAddInvestment, onAddSavingsGoal };
}

describe('TransactionForm', () => {
  it('defaults to the Expense tab with a category field visible', () => {
    renderForm();
    expect(screen.getByPlaceholderText(/category/i)).toBeInTheDocument();
  });

  it('switching to Investment shows investment-specific fields', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole('button', { name: 'Investment' }));
    expect(screen.getByPlaceholderText(/type \(stock/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/asset name/i)).toBeInTheDocument();
  });

  it('switching to Savings shows goal-specific fields', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole('button', { name: 'Savings' }));
    expect(screen.getByPlaceholderText(/goal name/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/monthly/i)).toBeInTheDocument();
  });

  it('submits an expense with the right payload shape', async () => {
    const user = userEvent.setup();
    const { onAddExpense } = renderForm();

    await user.type(screen.getByPlaceholderText(/category/i), 'Food');
    await user.type(screen.getByPlaceholderText('0.00'), '42.5');
    await user.click(screen.getByRole('button', { name: /log it/i }));

    expect(onAddExpense).toHaveBeenCalledTimes(1);
    const payload = onAddExpense.mock.calls[0][0];
    expect(payload.category).toBe('Food');
    expect(payload.amount).toBe(42.5);
    expect(payload.intent).toBe('expense');
    expect(payload.currency).toBe('INR');
  });

  it('does not submit an expense without a category', async () => {
    const user = userEvent.setup();
    const { onAddExpense } = renderForm();

    await user.type(screen.getByPlaceholderText('0.00'), '42.5');
    await user.click(screen.getByRole('button', { name: /log it/i }));

    expect(onAddExpense).not.toHaveBeenCalled();
  });

  it('submits an investment with the right payload shape', async () => {
    const user = userEvent.setup();
    const { onAddInvestment } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Investment' }));
    await user.type(screen.getByPlaceholderText(/type \(stock/i), 'Stock');
    await user.type(screen.getByPlaceholderText(/asset name/i), 'HDFC');
    await user.type(screen.getByPlaceholderText('0.00'), '120');
    await user.click(screen.getByRole('button', { name: /add investment/i }));

    expect(onAddInvestment).toHaveBeenCalledTimes(1);
    const payload = onAddInvestment.mock.calls[0][0];
    expect(payload.investment_type).toBe('Stock');
    expect(payload.asset_name).toBe('HDFC');
    expect(payload.amount).toBe(120);
  });

  it('does not submit a savings goal without a target date', async () => {
    const user = userEvent.setup();
    const { onAddSavingsGoal } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Savings' }));
    await user.type(screen.getByPlaceholderText(/goal name/i), 'Vacation');
    await user.type(screen.getByPlaceholderText(/target amount/i), '5000');
    await user.click(screen.getByRole('button', { name: /set goal/i }));

    expect(onAddSavingsGoal).not.toHaveBeenCalled();
  });

  it('submits a savings goal with the right payload shape once a target date is set', async () => {
    const user = userEvent.setup();
    const { onAddSavingsGoal } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Savings' }));
    await user.type(screen.getByPlaceholderText(/goal name/i), 'Vacation');
    await user.type(screen.getByPlaceholderText(/target amount/i), '5000');

    const dateInputs = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2027-01-01' } });

    await user.click(screen.getByRole('button', { name: /set goal/i }));

    expect(onAddSavingsGoal).toHaveBeenCalledTimes(1);
    const payload = onAddSavingsGoal.mock.calls[0][0];
    expect(payload.goal_amount).toBe(5000);
    expect(payload.notes).toBe('Vacation');
    expect(payload.target_date).toBe('2027-01-01');
  });
});

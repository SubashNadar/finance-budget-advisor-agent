import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TransactionForm from './TransactionForm';

describe('TransactionForm', () => {
  it('expense type shows expense-specific fields and no other type\'s fields', () => {
    render(<TransactionForm type="expense" onAdd={vi.fn()} />);
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/goal name/i)).not.toBeInTheDocument();
  });

  it('investment type shows investment-specific fields', () => {
    render(<TransactionForm type="investment" onAdd={vi.fn()} />);
    expect(screen.getByLabelText(/^type$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/asset/i)).toBeInTheDocument();
  });

  it('goal type shows goal-specific fields', () => {
    render(<TransactionForm type="goal" onAdd={vi.fn()} />);
    expect(screen.getByLabelText(/goal name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/monthly/i)).toBeInTheDocument();
  });

  it('submits an expense with the right payload shape', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue();
    render(<TransactionForm type="expense" onAdd={onAdd} />);

    await user.type(screen.getByLabelText(/category/i), 'Food');
    await user.type(screen.getByLabelText(/amount/i), '42.5');
    await user.click(screen.getByRole('button', { name: /log it/i }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    const payload = onAdd.mock.calls[0][0];
    expect(payload.category).toBe('Food');
    expect(payload.amount).toBe(42.5);
    expect(payload.intent).toBe('expense');
    expect(payload.currency).toBe('INR');
  });

  it('does not submit an expense without a category', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue();
    render(<TransactionForm type="expense" onAdd={onAdd} />);

    await user.type(screen.getByLabelText(/amount/i), '42.5');
    await user.click(screen.getByRole('button', { name: /log it/i }));

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('submits an investment with the right payload shape', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue();
    render(<TransactionForm type="investment" onAdd={onAdd} />);

    await user.type(screen.getByLabelText(/^type$/i), 'Stock');
    await user.type(screen.getByLabelText(/asset/i), 'HDFC');
    await user.type(screen.getByLabelText(/amount/i), '120');
    await user.click(screen.getByRole('button', { name: /add investment/i }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    const payload = onAdd.mock.calls[0][0];
    expect(payload.investment_type).toBe('Stock');
    expect(payload.asset_name).toBe('HDFC');
    expect(payload.amount).toBe(120);
  });

  it('does not submit a savings goal without a target date', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue();
    render(<TransactionForm type="goal" onAdd={onAdd} />);

    await user.type(screen.getByLabelText(/goal name/i), 'Vacation');
    await user.type(screen.getByLabelText(/target amount/i), '5000');
    await user.click(screen.getByRole('button', { name: /set goal/i }));

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('submits a savings goal with the right payload shape once a target date is set', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue();
    render(<TransactionForm type="goal" onAdd={onAdd} />);

    await user.type(screen.getByLabelText(/goal name/i), 'Vacation');
    await user.type(screen.getByLabelText(/target amount/i), '5000');

    fireEvent.change(screen.getByLabelText(/target date/i), { target: { value: '2027-01-01' } });

    await user.click(screen.getByRole('button', { name: /set goal/i }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    const payload = onAdd.mock.calls[0][0];
    expect(payload.goal_amount).toBe(5000);
    expect(payload.notes).toBe('Vacation');
    expect(payload.target_date).toBe('2027-01-01');
  });
});

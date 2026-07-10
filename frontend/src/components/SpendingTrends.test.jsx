import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SpendingTrends from './SpendingTrends';

describe('SpendingTrends', () => {
  it('renders monthly values and recurring candidates', () => {
    render(
      <SpendingTrends
        insights={{
          months_analyzed: 2,
          monthly_spending: [
            { period: '2026-06', expenses: 100, income: 500 },
            { period: '2026-07', expenses: 250, income: 500 },
          ],
          recurring_expenses: [
            { merchant: 'Cafe', category: 'Food', average_amount: 100 },
          ],
        }}
      />,
    );

    expect(screen.getByText('2 month view')).toBeInTheDocument();
    expect(screen.getByText(/Cafe · 100/)).toBeInTheDocument();
  });

  it('shows an empty-history message when all months are zero', () => {
    render(
      <SpendingTrends
        insights={{
          months_analyzed: 2,
          monthly_spending: [
            { period: '2026-06', expenses: 0, income: 0 },
            { period: '2026-07', expenses: 0, income: 0 },
          ],
          recurring_expenses: [],
        }}
      />,
    );

    expect(screen.getByText(/different dates/i)).toBeInTheDocument();
  });
});

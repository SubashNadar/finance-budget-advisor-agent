import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatsChart from './StatsChart';

const summary = { balance: 42180, income: 68000, expenses: 19340, investments: 6480 };

describe('StatsChart', () => {
  it('renders the heading and all four category labels', () => {
    render(<StatsChart summary={summary} />);

    expect(screen.getByText('This month at a glance')).toBeInTheDocument();
    expect(screen.getByText('Balance')).toBeInTheDocument();
    expect(screen.getByText('Income')).toBeInTheDocument();
    expect(screen.getByText('Expenses')).toBeInTheDocument();
    expect(screen.getByText('Investments')).toBeInTheDocument();
  });

  it('does not crash with a missing summary', () => {
    render(<StatsChart summary={null} />);
    expect(screen.getByText('Balance')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BudgetRecommendations from './BudgetRecommendations';

describe('BudgetRecommendations', () => {
  it('asks for income when a recommendation cannot be calculated', () => {
    render(
      <BudgetRecommendations
        recommendation={{
          status: 'insufficient_income_data',
          warnings: ['Record monthly income before generating a budget recommendation.'],
        }}
      />,
    );
    expect(screen.getByText(/Add income to build your plan/i)).toBeInTheDocument();
  });

  it('renders budget pools and category allocations', () => {
    render(
      <BudgetRecommendations
        recommendation={{
          status: 'ready',
          currency: 'INR',
          needs_budget: 5000,
          wants_budget: 3000,
          savings_target: 2000,
          warnings: [],
          allocations: [
            {
              group: 'needs',
              category: 'Rent',
              recommended: 3300,
              historical_average: 3000,
              reason: 'Recent monthly average plus a 10% buffer',
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Needs')).toBeInTheDocument();
    expect(screen.getByText('Rent')).toBeInTheDocument();
    expect(screen.getByText(/₹3,300/)).toBeInTheDocument();
  });
});

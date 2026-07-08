import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import InsightsPanel from './InsightsPanel';

describe('InsightsPanel', () => {
  it('renders nothing when there are no insights', () => {
    const { container } = render(<InsightsPanel insights={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the category legend and total', () => {
    const insights = {
      byCategory: [
        { category: 'Food', amount: 300 },
        { category: 'Rent', amount: 1200 },
      ],
      total: 1500,
      alerts: [],
    };
    render(<InsightsPanel insights={insights} />);

    expect(screen.getByText('Food')).toBeInTheDocument();
    expect(screen.getByText('Rent')).toBeInTheDocument();
    expect(screen.getByText(/1,500/)).toBeInTheDocument();
  });

  it('renders overspend alerts when present', () => {
    const insights = {
      byCategory: [{ category: 'Food', amount: 500 }],
      total: 500,
      alerts: ['Food is over 30% of your total spending — worth a closer look.'],
    };
    render(<InsightsPanel insights={insights} />);
    expect(screen.getByText(/worth a closer look/i)).toBeInTheDocument();
  });

  it('renders no alert rows when alerts is empty', () => {
    const insights = { byCategory: [{ category: 'Food', amount: 500 }], total: 500, alerts: [] };
    render(<InsightsPanel insights={insights} />);
    expect(screen.queryByText(/worth a closer look/i)).not.toBeInTheDocument();
  });
});

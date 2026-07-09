import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import InsightsPanel from './InsightsPanel';

describe('InsightsPanel', () => {
  it('renders nothing when there are no alerts', () => {
    const { container } = render(<InsightsPanel alerts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when alerts is null', () => {
    const { container } = render(<InsightsPanel alerts={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders overspend alerts when present', () => {
    const alerts = ['Food is over 30% of your income — worth a closer look.'];
    render(<InsightsPanel alerts={alerts} />);
    expect(screen.getByText(/worth a closer look/i)).toBeInTheDocument();
  });
});

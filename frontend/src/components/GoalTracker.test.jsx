import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GoalTracker from './GoalTracker';

describe('GoalTracker', () => {
  it('shows an empty-state message when there are no goals', () => {
    render(<GoalTracker goals={[]} />);
    expect(screen.getByText(/no savings goals yet/i)).toBeInTheDocument();
  });

  it('renders a goal card with its estimated progress percentage', () => {
    const goals = [
      { id: 1, name: 'Vacation fund', target: 1000, saved: 250, targetDate: '2027-01-01', currency: 'USD' },
    ];
    render(<GoalTracker goals={goals} />);

    expect(screen.getByText('Vacation fund')).toBeInTheDocument();
    expect(screen.getByText('~25%')).toBeInTheDocument();
    expect(screen.getByText(/estimated/i)).toBeInTheDocument();
  });

  it('caps progress at 100% even if saved exceeds target', () => {
    const goals = [
      { id: 1, name: 'Overfunded', target: 100, saved: 500, targetDate: '2027-01-01', currency: 'USD' },
    ];
    render(<GoalTracker goals={goals} />);
    expect(screen.getByText('~100%')).toBeInTheDocument();
  });

  it('renders one card per goal', () => {
    const goals = [
      { id: 1, name: 'Goal A', target: 100, saved: 10, targetDate: '2027-01-01', currency: 'USD' },
      { id: 2, name: 'Goal B', target: 200, saved: 20, targetDate: '2027-06-01', currency: 'EUR' },
    ];
    render(<GoalTracker goals={goals} />);
    expect(screen.getByText('Goal A')).toBeInTheDocument();
    expect(screen.getByText('Goal B')).toBeInTheDocument();
  });
});

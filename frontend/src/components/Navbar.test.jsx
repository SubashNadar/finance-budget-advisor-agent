import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Navbar from './Navbar';

describe('Navbar', () => {
  it('renders the brand name', () => {
    render(<Navbar alerts={[]} onSignOut={() => {}} />);
    expect(screen.getByText('AI-Finance-advisor')).toBeInTheDocument();
  });

  it('shows a badge with the alert count', () => {
    render(<Navbar alerts={[{ message: 'Dining over budget' }, { message: 'Low balance' }]} onSignOut={() => {}} />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows no badge when there are no alerts', () => {
    render(<Navbar alerts={[]} onSignOut={() => {}} />);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('opens the alerts dropdown and lists alerts on click', async () => {
    const user = userEvent.setup();
    render(<Navbar alerts={[{ message: 'Dining over budget' }]} onSignOut={() => {}} />);

    expect(screen.queryByText('Dining over budget')).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('View alerts'));
    expect(screen.getByText('Dining over budget')).toBeInTheDocument();
  });

  it('shows an empty state in the dropdown when there are no alerts', async () => {
    const user = userEvent.setup();
    render(<Navbar alerts={[]} onSignOut={() => {}} />);

    await user.click(screen.getByLabelText('View alerts'));
    expect(screen.getByText(/no alerts right now/i)).toBeInTheDocument();
  });

  it('calls onSignOut when the sign-out icon is clicked', async () => {
    const onSignOut = vi.fn();
    const user = userEvent.setup();
    render(<Navbar alerts={[]} onSignOut={onSignOut} />);

    await user.click(screen.getByLabelText('Sign out'));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});

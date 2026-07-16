import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import MobileTabBar from './MobileTabBar';

describe('MobileTabBar', () => {
  it('renders all three tabs', () => {
    render(<MobileTabBar active="chat" onChange={() => {}} />);
    expect(screen.getByLabelText('Ledger')).toBeInTheDocument();
    expect(screen.getByLabelText('Chat')).toBeInTheDocument();
    expect(screen.getByLabelText('Data')).toBeInTheDocument();
  });

  it('marks the active tab', () => {
    render(<MobileTabBar active="data" onChange={() => {}} />);
    expect(screen.getByLabelText('Data')).toHaveAttribute('aria-current', 'true');
    expect(screen.getByLabelText('Chat')).toHaveAttribute('aria-current', 'false');
  });

  it('calls onChange with the clicked tab id', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<MobileTabBar active="chat" onChange={onChange} />);

    await user.click(screen.getByLabelText('Ledger'));
    expect(onChange).toHaveBeenCalledWith('ledger');
  });
});

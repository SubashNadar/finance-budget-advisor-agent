import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import LedgerTabs from './LedgerTabs';

describe('LedgerTabs', () => {
  it('renders all three tabs', () => {
    render(<LedgerTabs active="Transactions" onChange={() => {}} />);
    expect(screen.getByText('Transactions')).toBeInTheDocument();
    expect(screen.getByText('Investments')).toBeInTheDocument();
    expect(screen.getByText('Goals')).toBeInTheDocument();
  });

  it('calls onChange with the clicked tab name', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<LedgerTabs active="Transactions" onChange={onChange} />);

    await user.click(screen.getByText('Investments'));
    expect(onChange).toHaveBeenCalledWith('Investments');
  });

  it('does not fire onChange just from rendering', () => {
    const onChange = vi.fn();
    render(<LedgerTabs active="Goals" onChange={onChange} />);
    expect(onChange).not.toHaveBeenCalled();
  });
});

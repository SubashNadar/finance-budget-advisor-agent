import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExpenseImport from './ExpenseImport';

const api = vi.hoisted(() => ({
  previewExpenseImport: vi.fn(),
  confirmExpenseImport: vi.fn(),
}));

vi.mock('../api/financeApi', () => api);

describe('ExpenseImport', () => {
  beforeEach(() => {
    api.previewExpenseImport.mockReset();
    api.confirmExpenseImport.mockReset();
  });

  it('previews row errors before confirmation', async () => {
    api.previewExpenseImport.mockResolvedValue({
      valid_rows: [{ source_row: 2, category: 'Food', currency: 'INR', amount: 250 }],
      errors: [{ row: 3, message: 'amount must be greater than 0' }],
    });
    render(<ExpenseImport />);

    const file = new File(['csv'], 'expenses.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText(/choose expense csv/i), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

    expect(await screen.findByText('1 valid · 1 invalid')).toBeInTheDocument();
    expect(screen.getByText(/Row 3:/)).toBeInTheDocument();
  });

  it('confirms only the validated rows and refreshes the dashboard', async () => {
    const onImported = vi.fn();
    const rows = [{ source_row: 2, category: 'Food', currency: 'INR', amount: 250 }];
    api.previewExpenseImport.mockResolvedValue({ valid_rows: rows, errors: [] });
    api.confirmExpenseImport.mockResolvedValue({ imported: 1, errors: [] });
    render(<ExpenseImport onImported={onImported} />);

    fireEvent.change(screen.getByLabelText(/choose expense csv/i), {
      target: { files: [new File(['csv'], 'expenses.csv', { type: 'text/csv' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.click(await screen.findByRole('button', { name: /Import 1 valid rows/i }));

    await waitFor(() => expect(api.confirmExpenseImport).toHaveBeenCalledWith(rows));
    expect(onImported).toHaveBeenCalledOnce();
  });

  it('removes the selected file and any preview before import', async () => {
    api.previewExpenseImport.mockResolvedValue({
      valid_rows: [{ source_row: 2, category: 'Food', currency: 'INR', amount: 250 }],
      errors: [],
    });
    render(<ExpenseImport />);

    const input = screen.getByLabelText(/choose expense csv/i);
    fireEvent.change(input, {
      target: { files: [new File(['csv'], 'expenses.csv', { type: 'text/csv' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(await screen.findByText('1 valid · 0 invalid')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /remove selected csv/i }));

    expect(screen.queryByText('1 valid · 0 invalid')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Import 1 valid rows/i })).not.toBeInTheDocument();
    expect(api.confirmExpenseImport).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });
});

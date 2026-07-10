import { useRef, useState } from 'react';
import { FileUp, X } from 'lucide-react';
import { confirmExpenseImport, previewExpenseImport } from '../api/financeApi';
import Spinner from './Spinner';

export default function ExpenseImport({ onImported }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  function clearSelection() {
    setFile(null);
    setPreview(null);
    setMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handlePreview() {
    if (!file || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      setPreview(await previewExpenseImport(file));
    } catch (error) {
      setPreview(null);
      setMessage(error?.response?.data?.detail || 'Could not preview this CSV.');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm() {
    if (!preview?.valid_rows?.length || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await confirmExpenseImport(preview.valid_rows);
      if (result.errors.length > 0) {
        setPreview((current) => ({ ...current, errors: result.errors }));
        setMessage('Nothing was imported. Resolve the duplicate rows and preview again.');
        return;
      }
      setMessage(`Imported ${result.imported} transactions.`);
      setFile(null);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onImported?.();
    } catch (error) {
      setMessage(error?.response?.data?.detail || 'The import could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={styles.panel} aria-label="Import expenses from CSV">
      <div style={styles.header}>
        <div>
          <span style={styles.eyebrow}>Bulk entry</span>
          <h3 style={styles.title}>Import a CSV</h3>
        </div>
        <FileUp size={17} color="var(--teal)" />
      </div>
      <p style={styles.help}>Required: intent, amount, currency, category, date. Maximum 500 rows.</p>

      <div style={styles.controls}>
        <input
          ref={fileInputRef}
          aria-label="Choose expense CSV"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            setFile(event.target.files?.[0] || null);
            setPreview(null);
            setMessage(null);
          }}
          style={styles.file}
        />
        <button type="button" onClick={handlePreview} disabled={!file || busy} style={styles.previewButton}>
          {busy && !preview ? <Spinner size={12} color="var(--ink)" /> : 'Preview'}
        </button>
        {file && (
          <button
            type="button"
            onClick={clearSelection}
            disabled={busy}
            style={styles.removeButton}
            aria-label="Remove selected CSV"
          >
            <X size={13} /> Remove
          </button>
        )}
      </div>

      {preview && (
        <div style={styles.results}>
          <p style={styles.summary}>
            {preview.valid_rows.length} valid · {preview.errors.length} invalid
          </p>
          {preview.valid_rows.slice(0, 5).map((row) => (
            <div key={row.source_row} style={styles.row}>
              <span>Row {row.source_row}: {row.category}</span>
              <span className="mono">{row.currency} {row.amount}</span>
            </div>
          ))}
          {preview.valid_rows.length > 5 && (
            <p style={styles.more}>+ {preview.valid_rows.length - 5} more valid rows</p>
          )}
          {preview.errors.map((error, index) => (
            <p key={`${error.row}-${index}`} style={styles.error}>
              {error.row ? `Row ${error.row}: ` : ''}{error.message}
            </p>
          ))}
          {preview.valid_rows.length > 0 && (
            <button type="button" onClick={handleConfirm} disabled={busy} style={styles.confirmButton}>
              {busy ? <Spinner size={12} color="var(--ink)" /> : `Import ${preview.valid_rows.length} valid rows`}
            </button>
          )}
        </div>
      )}

      {message && <p style={styles.message}>{message}</p>}
    </section>
  );
}

const styles = {
  panel: {
    marginTop: 12,
    padding: '16px',
    background: 'rgba(255,255,255,0.025)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  eyebrow: {
    color: 'var(--teal)', fontFamily: 'var(--font-mono)', fontSize: 9.5,
    letterSpacing: '0.1em', textTransform: 'uppercase',
  },
  title: { margin: '3px 0 0', color: 'var(--text-hi)', fontSize: 14 },
  help: { color: 'var(--text-lo)', fontSize: 10.5, lineHeight: 1.5, margin: '9px 0' },
  controls: { display: 'flex', gap: 8, alignItems: 'center' },
  file: { minWidth: 0, flex: 1, color: 'var(--text-lo)', fontSize: 10.5 },
  previewButton: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 70,
    border: 0, borderRadius: 'var(--radius-sm)', padding: '8px 11px',
    background: 'var(--teal)', color: 'var(--ink)', fontWeight: 600,
  },
  removeButton: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
    border: '1px solid var(--ink-line)', borderRadius: 'var(--radius-sm)', padding: '7px 9px',
    background: 'transparent', color: 'var(--text-lo)', fontSize: 10.5,
  },
  results: { marginTop: 12, borderTop: '1px solid var(--ink-line)', paddingTop: 10 },
  summary: { color: 'var(--text-hi)', fontSize: 11.5, margin: '0 0 7px' },
  row: { display: 'flex', justifyContent: 'space-between', color: 'var(--text-lo)', fontSize: 10.5, margin: '5px 0' },
  more: { color: 'var(--text-lo)', fontSize: 10, margin: '5px 0' },
  error: { color: 'var(--brick-dim)', fontSize: 10.5, lineHeight: 1.4, margin: '5px 0' },
  confirmButton: {
    width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center',
    border: 0, borderRadius: 'var(--radius-sm)', padding: '9px 10px', marginTop: 10,
    background: 'var(--teal)', color: 'var(--ink)', fontWeight: 650,
  },
  message: { color: 'var(--text-lo)', fontSize: 11, margin: '9px 0 0' },
};

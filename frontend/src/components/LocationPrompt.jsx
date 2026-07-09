import { useEffect, useState } from 'react';
import { updateProfileLocation } from '../api/financeApi';

const REVERSE_GEOCODE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

function dismissedKey(sub) {
  return `locationPromptSeen:${sub}`;
}

export default function LocationPrompt({ userSub, currentCountry, onApplied }) {
  const [detected, setDetected] = useState(null);
  const [applying, setApplying] = useState(false);
  const [appliedCurrency, setAppliedCurrency] = useState(null);

  useEffect(() => {
    if (!userSub || !currentCountry) return;
    if (!navigator.geolocation) return;
    if (localStorage.getItem(dismissedKey(userSub)) === 'true') return;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        console.log('[LocationPrompt] browser GPS coords:', { latitude, longitude });
        try {
          const res = await fetch(
            `${REVERSE_GEOCODE_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          const data = await res.json();
          console.log('[LocationPrompt] reverse geocode response:', data);
          const countryCode = data?.countryCode;
          if (countryCode && countryCode.toUpperCase() !== currentCountry.toUpperCase()) {
            console.log('[LocationPrompt] detected country differs from profile:', {
              detected: countryCode.toUpperCase(),
              currentCountry,
            });
            setDetected({ countryCode: countryCode.toUpperCase(), countryName: data.countryName || countryCode });
          } else {
            console.log('[LocationPrompt] detected country matches profile, no prompt shown:', countryCode);
          }
        } catch (error) {
          // Reverse geocoding failed - this is a nice-to-have prompt, stay silent to the user.
          console.error('[LocationPrompt] reverse geocode failed:', error);
        }
      },
      (error) => {
        // Permission denied or unavailable - stay silent to the user, no prompt.
        console.error('[LocationPrompt] getCurrentPosition failed:', error);
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  }, [userSub, currentCountry]);

  function dismiss() {
    if (userSub) localStorage.setItem(dismissedKey(userSub), 'true');
    setDetected(null);
  }

  async function handleApply() {
    if (!detected) return;
    setApplying(true);
    try {
      const updated = await updateProfileLocation(detected.countryCode);
      setAppliedCurrency(updated.preferred_currency);
      onApplied?.();
    } catch {
      // Drop the prompt rather than retry-looping on failure.
    } finally {
      setApplying(false);
      if (userSub) localStorage.setItem(dismissedKey(userSub), 'true');
    }
  }

  if (appliedCurrency) {
    return (
      <div style={styles.banner}>
        <span style={styles.text}>Currency updated to {appliedCurrency}.</span>
        <button style={styles.dismissBtn} onClick={() => setAppliedCurrency(null)}>Got it</button>
      </div>
    );
  }

  if (!detected) return null;

  return (
    <div style={styles.banner}>
      <span style={styles.text}>
        Looks like you're in {detected.countryName} — use its local currency for your budget?
      </span>
      <div style={styles.actions}>
        <button style={styles.applyBtn} onClick={handleApply} disabled={applying}>
          {applying ? 'Applying…' : 'Yes, switch'}
        </button>
        <button style={styles.dismissBtn} onClick={dismiss} disabled={applying}>
          No thanks
        </button>
      </div>
    </div>
  );
}

const styles = {
  banner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    background: 'var(--ink-raised)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-card)',
    padding: '12px 16px',
    marginBottom: 20,
  },
  text: { fontSize: 13.5, color: 'var(--text-hi)' },
  actions: { display: 'flex', gap: 8, flexShrink: 0 },
  applyBtn: {
    background: 'var(--teal)',
    color: 'var(--ink)',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    fontSize: 12.5,
    fontWeight: 600,
    padding: '7px 14px',
  },
  dismissBtn: {
    background: 'transparent',
    color: 'var(--text-lo)',
    border: '1px solid var(--ink-line)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 12.5,
    padding: '7px 14px',
  },
};

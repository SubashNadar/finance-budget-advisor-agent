import { useEffect, useRef, useState } from "react";
import { Bell, LogOut } from "lucide-react";
import InsightsPanel from "./InsightsPanel";

export default function Navbar({ alerts, onSignOut }) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef(null);
  const hasAlerts = alerts && alerts.length > 0;

  useEffect(() => {
    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <header style={styles.bar}>
      <span style={styles.brand}>AI-Finance-advisor</span>

      <div style={styles.actions}>
        <div style={styles.alertWrap} ref={popoverRef}>
          <button
            type="button"
            style={styles.iconBtn}
            onClick={() => setOpen((o) => !o)}
            aria-label="View alerts"
            aria-expanded={open}
          >
            <Bell size={17} />
            {hasAlerts && <span style={styles.badge}>{alerts.length}</span>}
          </button>
          {open && (
            <div style={styles.popover}>
              <span style={styles.popoverTitle}>Alerts</span>
              {hasAlerts ? (
                <InsightsPanel alerts={alerts} />
              ) : (
                <p style={styles.emptyAlerts}>No alerts right now.</p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          style={styles.iconBtn}
          onClick={onSignOut}
          aria-label="Sign out"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
}

const styles = {
  bar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 56,
    flex: "none",
    padding: "0 20px",
    background: "var(--ink)",
    borderBottom: "1px solid var(--ink-line)",
  },
  brand: {
    fontFamily: "var(--font-display)",
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: "-0.01em",
    color: "var(--text-hi)",
  },
  actions: { display: "flex", alignItems: "center", gap: 8 },
  alertWrap: { position: "relative" },
  iconBtn: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 34,
    height: 34,
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius-sm)",
    color: "var(--text-lo)",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    padding: "0 4px",
    borderRadius: 8,
    background: "var(--brick)",
    color: "var(--text-hi)",
    fontSize: 9.5,
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
  },
  popover: {
    position: "absolute",
    top: 42,
    right: 0,
    width: 320,
    maxWidth: "calc(100vw - 40px)",
    maxHeight: 360,
    overflowY: "auto",
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
    boxShadow: "var(--shadow-raised)",
    padding: 14,
    zIndex: 10,
  },
  popoverTitle: {
    display: "block",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "var(--text-lo)",
  },
  emptyAlerts: { color: "var(--text-lo)", fontSize: 12.5, margin: "10px 0 0" },
};

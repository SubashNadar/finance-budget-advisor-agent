import { Receipt, MessageCircle, BarChart3 } from "lucide-react";

const TABS = [
  { id: "ledger", label: "Ledger", icon: Receipt },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "data", label: "Data", icon: BarChart3 },
];

export default function MobileTabBar({ active, onChange }) {
  return (
    <nav style={styles.bar} aria-label="Primary">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          style={{ ...styles.tab, ...(active === id ? styles.tabActive : {}) }}
          onClick={() => onChange(id)}
          aria-label={label}
          aria-current={active === id}
        >
          <Icon size={19} />
          <span style={styles.label}>{label}</span>
        </button>
      ))}
    </nav>
  );
}

const styles = {
  bar: {
    flex: "none",
    display: "flex",
    background: "var(--ink-raised)",
    borderTop: "1px solid var(--ink-line)",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
  },
  tab: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    padding: "9px 0 8px",
    background: "none",
    border: "none",
    color: "var(--text-lo)",
  },
  tabActive: {
    color: "var(--teal)",
  },
  label: {
    fontSize: 10.5,
    letterSpacing: "0.02em",
  },
};

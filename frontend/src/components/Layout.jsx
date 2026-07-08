import { useState, useEffect, useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { MessageCircle, X, LogOut } from "lucide-react";
import ChatPanel from "./ChatPanel";
import LedgerTabs from "./LedgerTabs";
import TransactionForm from "./TransactionForm";
import TransactionsList from "./TransactionsList";
import InsightsPanel from "./InsightsPanel";
import GoalTracker from "./GoalTracker";
import AuthGate from "./AuthGate";
import {
  getDashboardSummary,
  getExpenses,
  getInvestments,
  getSavingsGoals,
  addExpense,
  addInvestment,
  addSavingsGoal,
  getChatGreeting,
} from "../api/financeApi";

function estimateSaved(goal) {
  const created = new Date(goal.created_at);
  const now = new Date();
  const monthsElapsed = Math.max(
    0,
    (now.getFullYear() - created.getFullYear()) * 12 + (now.getMonth() - created.getMonth())
  );
  const monthly = goal.monthly_required || 0;
  return Math.min(goal.goal_amount, monthly * monthsElapsed);
}

function computeAlerts(categories, totalExpenses) {
  if (!totalExpenses) return [];
  return categories
    .filter((c) => c.amount / totalExpenses > 0.3)
    .map((c) => `${c.category} is over 30% of your total spending — worth a closer look.`);
}

export default function Layout() {
  const { isAuthenticated, isLoading, user, logout } = useAuth0();
  const [tab, setTab] = useState("Transactions");
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [goals, setGoals] = useState([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [greeted, setGreeted] = useState(false);

  const refresh = useCallback(async () => {
    const [s, e, i, g] = await Promise.all([
      getDashboardSummary(),
      getExpenses(),
      getInvestments(),
      getSavingsGoals(),
    ]);
    setSummary(s);
    setExpenses(e);
    setInvestments(i);
    setGoals(g);
  }, []);

  useEffect(() => {
    if (isAuthenticated) refresh();
  }, [isAuthenticated, refresh]);

  useEffect(() => {
    if (isAuthenticated && user?.sub) {
      setGreeted(sessionStorage.getItem(`chatGreeted:${user.sub}`) === "true");
    }
  }, [isAuthenticated, user]);

  async function openChat() {
    setChatOpen(true);
    if (greeted) return;

    setChatMessages([{ id: "greeting-loading", role: "agent", content: "Pulling up your financial snapshot…" }]);
    try {
      const greeting = await getChatGreeting();
      setChatMessages([{ id: "greeting", role: "agent", content: greeting }]);
    } catch (error) {
      console.error("Greeting error:", error);
      setChatMessages([
        { id: "greeting-error", role: "agent", content: "Hi! I couldn't load your summary just now, but you can still chat with me." },
      ]);
    }
    sessionStorage.setItem(`chatGreeted:${user.sub}`, "true");
    setGreeted(true);
  }

  async function handleAddExpense(payload) {
    await addExpense(payload);
    await refresh();
  }

  async function handleAddInvestment(payload) {
    await addInvestment(payload);
    await refresh();
  }

  async function handleAddSavingsGoal(payload) {
    await addSavingsGoal(payload);
    await refresh();
  }

  if (isLoading) {
    return <div style={styles.loading}>Loading…</div>;
  }

  if (!isAuthenticated) {
    return <AuthGate />;
  }

  const mappedCategories = summary?.categories.map((c) => ({ category: c.name, amount: c.amount })) || [];
  const mappedInvestments = investments.map((i) => ({
    id: i.id,
    merchant: i.asset_name || i.investment_type,
    category: i.investment_type,
    date: i.date,
    amount: i.amount,
    currency: i.currency,
  }));
  const mappedGoals = goals.map((g) => ({
    id: g.id,
    name: g.notes || "Savings goal",
    target: g.goal_amount,
    saved: estimateSaved(g),
    targetDate: g.target_date,
    currency: g.currency,
  }));
  const insights = summary && {
    byCategory: mappedCategories,
    total: summary.expenses,
    alerts: computeAlerts(mappedCategories, summary.expenses),
  };

  return (
    <div style={styles.shell}>
      <div style={styles.dashboardCol}>
        <div style={styles.dashboardHeader}>
          <span style={styles.eyebrow}>Dashboard</span>
          <button
            style={styles.logoutBtn}
            onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>

        {summary && (
          <div style={styles.statsRow}>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Balance</span>
              <span className="mono" style={styles.statValue}>{summary.balance.toLocaleString("en-IN")}</span>
            </div>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Income</span>
              <span className="mono" style={styles.statValue}>{summary.income.toLocaleString("en-IN")}</span>
            </div>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Expenses</span>
              <span className="mono" style={styles.statValue}>{summary.expenses.toLocaleString("en-IN")}</span>
            </div>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Investments</span>
              <span className="mono" style={styles.statValue}>{summary.investments.toLocaleString("en-IN")}</span>
            </div>
          </div>
        )}

        {insights && insights.byCategory.length > 0 ? (
          <InsightsPanel insights={insights} />
        ) : (
          <p style={styles.empty}>Log an expense to see your spending breakdown here.</p>
        )}
      </div>

      <div className="perf-edge" style={styles.ledgerCol}>
        <TransactionForm
          onAddExpense={handleAddExpense}
          onAddInvestment={handleAddInvestment}
          onAddSavingsGoal={handleAddSavingsGoal}
        />

        <LedgerTabs active={tab} onChange={setTab} />

        {tab === "Transactions" && <TransactionsList transactions={expenses} />}
        {tab === "Investments" && <TransactionsList transactions={mappedInvestments} />}
        {tab === "Goals" && <GoalTracker goals={mappedGoals} />}
      </div>

      <button style={styles.chatFab} onClick={openChat} aria-label="Open chat with assistant">
        <MessageCircle size={22} />
      </button>

      {chatOpen && (
        <div style={styles.chatDrawer}>
          <button style={styles.chatCloseBtn} onClick={() => setChatOpen(false)} aria-label="Close chat">
            <X size={16} />
          </button>
          <ChatPanel messages={chatMessages} setMessages={setChatMessages} />
        </div>
      )}
    </div>
  );
}

const styles = {
  loading: {
    height: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "var(--text-lo)",
    fontFamily: "var(--font-mono)",
    fontSize: 13,
  },
  shell: {
    display: "grid",
    gridTemplateColumns: "minmax(0,1fr) 380px",
    height: "100vh",
  },
  dashboardCol: {
    padding: "28px 28px 20px",
    overflowY: "auto",
    minWidth: 0,
  },
  dashboardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  eyebrow: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--teal)",
  },
  logoutBtn: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    background: "none",
    border: "none",
    color: "var(--text-lo)",
    fontSize: 12,
  },
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
    padding: "12px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "var(--text-lo)",
  },
  statValue: { fontSize: 17, fontWeight: 600, color: "var(--text-hi)" },
  empty: { color: "var(--text-lo)", fontSize: 13.5, padding: "20px 4px" },
  ledgerCol: {
    padding: "28px 22px",
    overflowY: "auto",
    borderLeft: "1px solid var(--ink-line)",
  },
  chatFab: {
    position: "fixed",
    right: 28,
    bottom: 28,
    width: 52,
    height: 52,
    borderRadius: "50%",
    background: "var(--teal)",
    color: "var(--ink)",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 16px rgba(0,0,0,0.35)",
  },
  chatDrawer: {
    position: "fixed",
    right: 28,
    bottom: 92,
    width: 380,
    height: "min(560px, calc(100vh - 140px))",
    background: "var(--ink)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.45)",
    overflow: "hidden",
  },
  chatCloseBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "50%",
    width: 28,
    height: 28,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "var(--text-lo)",
    zIndex: 1,
  },
};

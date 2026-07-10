import { useState, useEffect, useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { MessageCircle, X, LogOut } from "lucide-react";
import ChatPanel from "./ChatPanel";
import LedgerTabs from "./LedgerTabs";
import TransactionForm from "./TransactionForm";
import TransactionsList from "./TransactionsList";
import InsightsPanel from "./InsightsPanel";
import IncomeBreakdownChart from "./IncomeBreakdownChart";
import GoalTracker from "./GoalTracker";
import AuthGate from "./AuthGate";
import LocationPrompt from "./LocationPrompt";
import Spinner, { SpinnerRow } from "./Spinner";
import SpendingTrends from "./SpendingTrends";
import BudgetRecommendations from "./BudgetRecommendations";
import ExpenseImport from "./ExpenseImport";
import {
  getDashboardSummary,
  getFinanceInsights,
  getBudgetRecommendations,
  getExpenses,
  getInvestments,
  getSavingsGoals,
  getProfile,
  addExpense,
  addInvestment,
  addSavingsGoal,
  contributeSavingsGoal,
  getChatGreeting,
  getAccessDeniedMessage,
} from "../api/financeApi";

export default function Layout() {
  const { isAuthenticated, isLoading, user, logout } = useAuth0();
  const [tab, setTab] = useState("Transactions");
  const [summary, setSummary] = useState(null);
  const [insights, setInsights] = useState(null);
  const [budgetRecommendation, setBudgetRecommendation] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [goals, setGoals] = useState([]);
  const [profile, setProfile] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [greeted, setGreeted] = useState(false);
  const [accessDenied, setAccessDenied] = useState(null);

  const [summaryLoading, setSummaryLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [budgetLoading, setBudgetLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [investmentsLoading, setInvestmentsLoading] = useState(true);
  const [goalsLoading, setGoalsLoading] = useState(true);

  function reportError(error) {
    const accessDeniedMessage = getAccessDeniedMessage(error);
    if (accessDeniedMessage) setAccessDenied(accessDeniedMessage);
    else console.error(error);
  }

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      setSummary(await getDashboardSummary());
    } catch (error) {
      reportError(error);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadInsights = useCallback(async () => {
    setInsightsLoading(true);
    try {
      setInsights(await getFinanceInsights());
    } catch (error) {
      reportError(error);
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  const loadBudgetRecommendation = useCallback(async () => {
    setBudgetLoading(true);
    try {
      setBudgetRecommendation(await getBudgetRecommendations());
    } catch (error) {
      reportError(error);
    } finally {
      setBudgetLoading(false);
    }
  }, []);

  const loadExpenses = useCallback(async () => {
    setExpensesLoading(true);
    try {
      setExpenses(await getExpenses());
    } catch (error) {
      reportError(error);
    } finally {
      setExpensesLoading(false);
    }
  }, []);

  const loadInvestments = useCallback(async () => {
    setInvestmentsLoading(true);
    try {
      setInvestments(await getInvestments());
    } catch (error) {
      reportError(error);
    } finally {
      setInvestmentsLoading(false);
    }
  }, []);

  const loadGoals = useCallback(async () => {
    setGoalsLoading(true);
    try {
      setGoals(await getSavingsGoals());
    } catch (error) {
      reportError(error);
    } finally {
      setGoalsLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      setProfile(await getProfile());
    } catch (error) {
      reportError(error);
    }
  }, []);

  // Each section fetches and loads independently so one slow/failing call
  // doesn't block the others from rendering their own data or spinner.
  const refresh = useCallback(() => {
    loadSummary();
    loadInsights();
    loadBudgetRecommendation();
    loadExpenses();
    loadInvestments();
    loadGoals();
  }, [
    loadSummary,
    loadInsights,
    loadBudgetRecommendation,
    loadExpenses,
    loadInvestments,
    loadGoals,
  ]);

  useEffect(() => {
    if (isAuthenticated) {
      refresh();
      loadProfile();
    }
  }, [isAuthenticated, refresh, loadProfile]);

  async function openChat() {
    setChatOpen(true);
    if (greeted) return;

    setChatMessages([
      {
        id: "greeting-loading",
        role: "agent",
        content: "Pulling up your financial snapshot…",
      },
    ]);
    try {
      const greeting = await getChatGreeting();
      setChatMessages([{ id: "greeting", role: "agent", content: greeting }]);
    } catch (error) {
      const accessDeniedMessage = getAccessDeniedMessage(error);
      if (!accessDeniedMessage) console.error("Greeting error:", error);
      setChatMessages([
        {
          id: "greeting-error",
          role: "agent",
          content:
            "Hi! I couldn't load your summary just now, but you can still chat with me.",
        },
      ]);
    } finally {
      setGreeted(true);
    }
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

  async function handleContributeToGoal(goalId, amount) {
    await contributeSavingsGoal(goalId, amount);
    await refresh();
  }

  if (isLoading) {
    return <div style={styles.loading}>Loading…</div>;
  }

  if (!isAuthenticated) {
    return <AuthGate />;
  }

  if (accessDenied) {
    return (
      <div style={styles.loading}>
        <div style={styles.deniedCard}>
          <span style={styles.eyebrow}>Access restricted</span>
          <p style={styles.deniedText}>{accessDenied}</p>
          <button
            style={styles.logoutBtn}
            onClick={() =>
              logout({ logoutParams: { returnTo: window.location.origin } })
            }
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </div>
    );
  }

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
    name: g.notes || "Savings goals",
    target: g.goal_amount,
    saved: g.current_amount,
    targetDate: g.target_date,
    currency: g.currency,
  }));
  const incomeBreakdown =
    summary &&
    [
      { name: "Expenses", value: summary.expenses },
      { name: "Investments", value: summary.investments },
      { name: "Savings", value: summary.savings_contributions },
      { name: "Remaining balance", value: Math.max(summary.balance, 0) },
    ].filter((slice) => slice.value > 0);

  return (
    <div style={styles.shell}>
      <div style={styles.dashboardCol}>
        <div style={styles.dashboardHeader}>
          <div>
            <span style={styles.eyebrow}>Dashboard</span>
            <h1 style={styles.title}>
              {user?.name
                ? `Welcome back, ${user.name.split(" ")[0]}`
                : "Overview"}
            </h1>
          </div>
          <button
            style={styles.logoutBtn}
            onClick={() =>
              logout({ logoutParams: { returnTo: window.location.origin } })
            }
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>

        <LocationPrompt
          userSub={user?.sub}
          currentCountry={profile?.preferred_country}
          onApplied={loadProfile}
        />

        <div style={styles.statsRow}>
          {[
            { label: "Balance", value: summary?.balance },
            { label: "Income", value: summary?.income },
            { label: "Expenses", value: summary?.expenses },
            { label: "Investments", value: summary?.investments },
          ].map((stat) => (
            <div key={stat.label} style={styles.statCard}>
              <span style={styles.statLabel}>{stat.label}</span>
              {summaryLoading ? (
                <Spinner size={16} color="var(--teal)" />
              ) : (
                <span className="mono" style={styles.statValue}>
                  {(stat.value ?? 0).toLocaleString("en-IN")}
                </span>
              )}
            </div>
          ))}
        </div>

        {summaryLoading ? (
          <SpinnerRow label="Loading spending insights…" />
        ) : incomeBreakdown && incomeBreakdown.length > 0 ? (
          <>
            <IncomeBreakdownChart data={incomeBreakdown} />
          </>
        ) : (
          <p style={styles.empty}>
            Log an expense to see your spending breakdown here.
          </p>
        )}
        {insightsLoading ? (
          <SpinnerRow label="Checking recent spending patterns…" />
        ) : (
          <>
            <InsightsPanel alerts={insights?.alerts || []} />
            <SpendingTrends insights={insights} />
          </>
        )}
        {budgetLoading ? (
          <SpinnerRow label="Building your suggested budget…" />
        ) : (
          <BudgetRecommendations recommendation={budgetRecommendation} />
        )}
      </div>

      <div className="perf-edge" style={styles.ledgerCol}>
        <LedgerTabs active={tab} onChange={setTab} />

        {tab === "Transactions" && (
          <>
            <TransactionForm type="expense" onAdd={handleAddExpense} />
            <ExpenseImport onImported={refresh} />
            {expensesLoading ? (
              <SpinnerRow label="Loading transactions…" />
            ) : (
              <TransactionsList transactions={expenses} />
            )}
          </>
        )}
        {tab === "Investments" && (
          <>
            <TransactionForm type="investment" onAdd={handleAddInvestment} />
            {investmentsLoading ? (
              <SpinnerRow label="Loading investments…" />
            ) : (
              <TransactionsList transactions={mappedInvestments} />
            )}
          </>
        )}
        {tab === "Goals" && (
          <>
            <TransactionForm type="goal" onAdd={handleAddSavingsGoal} />
            {goalsLoading ? (
              <SpinnerRow label="Loading savings goals…" />
            ) : (
              <GoalTracker
                goals={mappedGoals}
                onContribute={handleContributeToGoal}
              />
            )}
          </>
        )}
      </div>

      <button
        style={styles.chatFab}
        onClick={openChat}
        aria-label="Open chat with assistant"
      >
        <MessageCircle size={22} />
      </button>

      {chatOpen && (
        <div style={styles.chatDrawer}>
          <button
            style={styles.chatCloseBtn}
            onClick={() => setChatOpen(false)}
            aria-label="Close chat"
          >
            <X size={16} />
          </button>
          <ChatPanel
            messages={chatMessages}
            setMessages={setChatMessages}
            onMessageSent={refresh}
          />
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
  deniedCard: {
    maxWidth: 420,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 14,
    textAlign: "center",
    padding: "32px 28px",
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
  },
  deniedText: {
    color: "var(--text-hi)",
    fontSize: 14.5,
    lineHeight: 1.6,
    margin: 0,
  },
  shell: {
    display: "grid",
    gridTemplateColumns: "minmax(0,1fr) 400px",
    height: "100vh",
    background: "var(--ink)",
  },
  dashboardCol: {
    padding: "32px 32px 24px",
    overflowY: "auto",
    minWidth: 0,
  },
  dashboardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  eyebrow: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--teal)",
  },
  title: {
    fontFamily: "var(--font-display)",
    fontSize: 22,
    fontWeight: 600,
    color: "var(--text-hi)",
    margin: "4px 0 0",
  },
  logoutBtn: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius-sm)",
    color: "var(--text-lo)",
    fontSize: 12,
    fontWeight: 500,
    padding: "8px 14px",
  },
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
    boxShadow: "var(--shadow-card)",
    padding: "16px 16px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 8,
    minHeight: 64,
  },
  statLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "var(--text-lo)",
  },
  statValue: { fontSize: 19, fontWeight: 600, color: "var(--text-hi)" },
  empty: { color: "var(--text-lo)", fontSize: 13.5, padding: "20px 4px" },
  ledgerCol: {
    padding: "32px 26px",
    overflowY: "auto",
    background: "var(--ink-raised)",
    borderLeft: "1px solid var(--ink-line)",
  },
  chatFab: {
    position: "fixed",
    right: 32,
    bottom: 32,
    width: 54,
    height: 54,
    borderRadius: "50%",
    background: "var(--teal)",
    color: "var(--ink)",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "var(--shadow-raised)",
  },
  chatDrawer: {
    position: "fixed",
    right: 32,
    bottom: 98,
    width: 380,
    height: "min(560px, calc(100vh - 140px))",
    background: "var(--ink)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius)",
    boxShadow: "var(--shadow-raised)",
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

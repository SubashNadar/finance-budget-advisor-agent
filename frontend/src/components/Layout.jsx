import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import ChatPanel from "./ChatPanel";
import Navbar from "./Navbar";
import MobileTabBar from "./MobileTabBar";
import LedgerTabs from "./LedgerTabs";
import useIsMobile from "../hooks/useIsMobile";
import TransactionForm from "./TransactionForm";
import TransactionsList from "./TransactionsList";
import InsightsPanel from "./InsightsPanel";
import GoalTracker from "./GoalTracker";
import AuthGate from "./AuthGate";
import LocationPrompt from "./LocationPrompt";
import StatsChart from "./StatsChart";
import { SpinnerRow } from "./Spinner";
import SpendingTrends from "./SpendingTrends";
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

function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatCurrency(value, currency) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function Layout() {
  const { isAuthenticated, isLoading, user, logout } = useAuth0();
  const isMobile = useIsMobile(880);
  const [tab, setTab] = useState("Transactions");
  const [mobileView, setMobileView] = useState("chat");
  const [summary, setSummary] = useState(null);
  const [insights, setInsights] = useState(null);
  const [budgetRecommendation, setBudgetRecommendation] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [goals, setGoals] = useState([]);
  const [profile, setProfile] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [accessDenied, setAccessDenied] = useState(null);
  const greetedRef = useRef(false);
  const lastBudgetSignatureRef = useRef(undefined);

  const [summaryLoading, setSummaryLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [investmentsLoading, setInvestmentsLoading] = useState(true);
  const [goalsLoading, setGoalsLoading] = useState(true);

  function reportError(error) {
    const accessDeniedMessage = getAccessDeniedMessage(error);
    if (accessDeniedMessage) setAccessDenied(accessDeniedMessage);
    else console.error(error);
  }

  // None of these loaders reset their `xLoading` flag back to true on each call - it starts
  // true (see useState above) and flips to false after the first load, then stays false.
  // refresh() runs after every chat message (in case the agent silently logged something), so
  // resetting to true on every call would flash every panel to a loading spinner on every chat
  // turn - this way later refreshes just swap the data in silently, only the first load shows
  // a spinner.
  const loadSummary = useCallback(async () => {
    try {
      setSummary(await getDashboardSummary());
    } catch (error) {
      reportError(error);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadInsights = useCallback(async () => {
    try {
      setInsights(await getFinanceInsights());
    } catch (error) {
      reportError(error);
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  const loadBudgetRecommendation = useCallback(async () => {
    try {
      setBudgetRecommendation(await getBudgetRecommendations());
    } catch (error) {
      reportError(error);
    }
  }, []);

  const loadExpenses = useCallback(async () => {
    try {
      setExpenses(await getExpenses());
    } catch (error) {
      reportError(error);
    } finally {
      setExpensesLoading(false);
    }
  }, []);

  const loadInvestments = useCallback(async () => {
    try {
      setInvestments(await getInvestments());
    } catch (error) {
      reportError(error);
    } finally {
      setInvestmentsLoading(false);
    }
  }, []);

  const loadGoals = useCallback(async () => {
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

  // Chat is the default section, so the greeting fires as soon as the user is authenticated
  // instead of waiting for a drawer-open click. greetedRef (not state) guards against firing
  // twice without making this callback - and therefore the effect below - unstable. The
  // placeholder is replaced by id (not a full-array replace) so a budget update that lands
  // in chatMessages while the greeting is still loading doesn't get wiped out.
  const loadGreeting = useCallback(async () => {
    if (greetedRef.current) return;
    greetedRef.current = true;

    setChatMessages((m) => [
      ...m,
      {
        id: "greeting-loading",
        role: "agent",
        content: "Pulling up your financial snapshot…",
      },
    ]);
    try {
      const { response, suggestions } = await getChatGreeting();
      setChatMessages((m) =>
        m.map((msg) =>
          msg.id === "greeting-loading"
            ? { id: "greeting", role: "agent", content: response, suggestions }
            : msg
        )
      );
    } catch (error) {
      const accessDeniedMessage = getAccessDeniedMessage(error);
      if (!accessDeniedMessage) console.error("Greeting error:", error);
      setChatMessages((m) =>
        m.map((msg) =>
          msg.id === "greeting-loading"
            ? {
                id: "greeting-error",
                role: "agent",
                content:
                  "Hi! I couldn't load your summary just now, but you can still chat with me.",
              }
            : msg
        )
      );
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refresh();
      loadProfile();
      loadGreeting();
    }
  }, [isAuthenticated, refresh, loadProfile, loadGreeting]);

  // Show the suggested budget as its own card in the chat thread whenever it actually
  // changes (new/first load, or a real recalculation after an expense/investment/goal
  // update) - not on every refresh(), since refresh() also fires after chat messages that
  // may not have touched any financial data at all.
  useEffect(() => {
    if (!budgetRecommendation) return;
    const signature = JSON.stringify(budgetRecommendation);
    if (signature === lastBudgetSignatureRef.current) return;
    lastBudgetSignatureRef.current = signature;

    setChatMessages((m) => [
      ...m,
      { id: `budget-${Date.now()}`, role: "budget", recommendation: budgetRecommendation },
    ]);
  }, [budgetRecommendation]);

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

  function signOut() {
    logout({ logoutParams: { returnTo: window.location.origin } });
  }

  if (isLoading) {
    return <div className="app-shell" style={styles.loading}>Loading…</div>;
  }

  if (!isAuthenticated) {
    return <AuthGate />;
  }

  if (accessDenied) {
    return (
      <div className="app-shell" style={styles.loading}>
        <div style={styles.deniedCard}>
          <span style={styles.eyebrow}>Access restricted</span>
          <p style={styles.deniedText}>{accessDenied}</p>
          <button style={styles.logoutBtn} onClick={signOut}>
            Sign out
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

  const ledgerPane = (
    <>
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
    </>
  );

  const chatPane = (
    <>
      <div style={styles.topStack}>
        <div style={{ ...styles.hero, ...(isMobile ? styles.heroMobile : {}) }}>
          <h1 style={{ ...styles.heroGreeting, ...(isMobile ? styles.heroGreetingMobile : {}) }}>
            {timeGreeting()}
            {user?.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          {summary && (
            <p style={styles.heroSub}>
              Your balance right now: {formatCurrency(summary.balance, profile?.preferred_currency)}
            </p>
          )}
        </div>

        <LocationPrompt
          userSub={user?.sub}
          currentCountry={profile?.preferred_country}
          onApplied={loadProfile}
        />
      </div>

      <div style={styles.chatWrap}>
        <ChatPanel
          messages={chatMessages}
          setMessages={setChatMessages}
          onMessageSent={refresh}
        />
      </div>
    </>
  );

  const dataPane = (
    <>
      {summaryLoading ? (
        <SpinnerRow label="Loading spending insights…" />
      ) : (
        <StatsChart summary={summary} />
      )}
      {insightsLoading ? (
        <SpinnerRow label="Checking recent spending patterns…" />
      ) : (
        <>
          <InsightsPanel alerts={insights?.alerts || []} />
          <SpendingTrends insights={insights} />
        </>
      )}
    </>
  );

  if (isMobile) {
    return (
      <div className="app-shell" style={styles.page}>
        <Navbar alerts={insights?.alerts || []} onSignOut={signOut} />

        <div style={styles.mobileBody}>
          {mobileView === "ledger" && <div style={styles.mobilePane}>{ledgerPane}</div>}
          {mobileView === "chat" && chatPane}
          {mobileView === "data" && <div style={styles.mobilePane}>{dataPane}</div>}
        </div>

        <MobileTabBar active={mobileView} onChange={setMobileView} />
      </div>
    );
  }

  return (
    <div className="app-shell" style={styles.page}>
      <Navbar alerts={insights?.alerts || []} onSignOut={signOut} />

      <div style={styles.shell}>
        <div className="perf-edge" style={styles.ledgerCol}>
          {ledgerPane}
        </div>

        <div style={styles.canvas}>{chatPane}</div>

        <aside style={styles.rail}>{dataPane}</aside>
      </div>
    </div>
  );
}

const styles = {
  loading: {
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
  eyebrow: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--teal)",
  },
  logoutBtn: {
    background: "var(--ink-raised)",
    border: "1px solid var(--ink-line)",
    borderRadius: "var(--radius-sm)",
    color: "var(--text-lo)",
    fontSize: 12,
    fontWeight: 500,
    padding: "8px 14px",
  },
  page: {
    display: "flex",
    flexDirection: "column",
    background: "var(--ink)",
  },
  shell: {
    flex: 1,
    minHeight: 0,
    display: "flex",
  },
  ledgerCol: {
    width: 340,
    flex: "none",
    overflowY: "auto",
    padding: "20px 18px",
    background: "var(--ink-raised)",
    borderRight: "1px solid var(--ink-line)",
  },
  canvas: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
  },
  rail: {
    width: 240,
    flex: "none",
    overflowY: "auto",
    padding: "18px 16px",
    background: "var(--ink-raised)",
    borderLeft: "1px solid var(--ink-line)",
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  mobileBody: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
  },
  mobilePane: {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    padding: "16px 18px",
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  topStack: {
    width: "100%",
    maxWidth: 720,
    margin: "0 auto",
    padding: "0 28px",
    flex: "none",
  },
  hero: {
    padding: "36px 0 4px",
  },
  heroMobile: {
    padding: "18px 0 4px",
  },
  heroGreeting: {
    fontFamily: "var(--font-display)",
    fontSize: 32,
    fontWeight: 650,
    letterSpacing: "-0.01em",
    color: "var(--text-hi)",
    margin: 0,
  },
  heroGreetingMobile: {
    fontSize: 22,
  },
  heroSub: {
    fontSize: 14,
    color: "var(--text-lo)",
    margin: "8px 0 0",
  },
  chatWrap: {
    flex: 1,
    minHeight: 0,
  },
};

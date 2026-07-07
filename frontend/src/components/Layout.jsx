// import React from "react";
// import { Link, Outlet, useLocation } from "react-router-dom";
// import LogoutButton from "./LogoutButton";

// export default function Layout() {
//   const location = useLocation();

//   const navItems = [
//     { name: "Dashboard", path: "/dashboard" },
//     { name: "Expenses", path: "/expenses" },
//     { name: "Investments", path: "/investments" },
//     { name: "Savings", path: "/savings" },
//     { name: "Profile", path: "/profile" },
//     { name: "Chat with AI", path: "/chat" },
//   ];

//   return (
//     <div className="app-container" style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
//       <aside
//         className="glass-panel"
//         style={{
//           width: "250px",
//           margin: "1rem",
//           padding: "1.5rem",
//           display: "flex",
//           flexDirection: "column",
//           gap: "1.5rem",
//         }}
//       >
//         <h2 style={{ color: "white", marginBottom: "1rem", fontSize: "1.5rem" }}>
//           FinAdvisor AI
//         </h2>

//         <nav style={{ display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
//           {navItems.map((item) => {
//             const isActive = location.pathname === item.path;
//             return (
//               <Link
//                 key={item.name}
//                 to={item.path}
//                 className={`btn ${isActive ? "btn-primary" : ""}`}
//                 style={{
//                   background: isActive ? "" : "rgba(255,255,255,0.1)",
//                   color: "white",
//                   textAlign: "left",
//                   justifyContent: "flex-start",
//                   border: isActive ? "" : "1px solid rgba(255,255,255,0.2)",
//                   padding: "0.75rem 1rem"
//                 }}
//               >
//                 {item.name}
//               </Link>
//             );
//           })}
//         </nav>

//         <div style={{ marginTop: "auto" }}>
//           <LogoutButton />
//         </div>
//       </aside>

//       <main style={{ flex: 1, padding: "1rem", overflowY: "auto" }}>
//         <Outlet />
//       </main>
//     </div>
//   );
// }

import { useState, useEffect, useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import ChatPanel from "./ChatPanel";
import LedgerTabs from "./LedgerTabs";
import TransactionForm from "./TransactionForm";
import TransactionsList from "./TransactionsList";
import InsightsPanel from "./InsightsPanel";
import GoalTracker from "./GoalTracker";
import AuthGate from "./AuthGate";
import {
  getTransactions,
  addTransaction,
  getInsights,
  getGoals,
  addGoal,
} from "../api/mockApi";
import { LogOut } from "lucide-react";

export default function Layout() {
  const { isAuthenticated, isLoading, user, logout } = useAuth0();
  const [tab, setTab] = useState("Transactions");
  const [transactions, setTransactions] = useState([]);
  const [insights, setInsights] = useState(null);
  const [goals, setGoals] = useState([]);

  const refresh = useCallback(async () => {
    const [txs, ins, gs] = await Promise.all([
      getTransactions(),
      getInsights(),
      getGoals(),
    ]);
    setTransactions(txs);
    setInsights(ins);
    setGoals(gs);
  }, []);

  useEffect(() => {
    if (isAuthenticated) refresh();
  }, [isAuthenticated, refresh]);

  if (isLoading) {
    return <div style={styles.loading}>Loading…</div>;
  }

  if (!isAuthenticated) {
    return <AuthGate />;
  }

  async function handleAddTransaction(tx) {
    await addTransaction(tx);
    await refresh();
  }

  async function handleAddGoal(goal) {
    await addGoal(goal);
    await refresh();
  }

  return (
    <div style={styles.shell}>
      <div style={styles.chatCol}>
        <ChatPanel userName={user?.given_name || user?.name} />
      </div>

      <div className="perf-edge" style={styles.ledgerCol}>
        <div style={styles.ledgerHeader}>
          <span style={styles.ledgerTitle}>Ledger</span>
          <button
            style={styles.logoutBtn}
            onClick={() =>
              logout({ logoutParams: { returnTo: window.location.origin } })
            }
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
        <LedgerTabs active={tab} onChange={setTab} />

        {tab === "Transactions" && (
          <>
            <TransactionForm onAdd={handleAddTransaction} />
            <div style={{ marginTop: 16 }}>
              <TransactionsList transactions={transactions} />
            </div>
          </>
        )}
        {tab === "Insights" && <InsightsPanel insights={insights} />}
        {tab === "Goals" && <GoalTracker goals={goals} onAdd={handleAddGoal} />}
      </div>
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
  chatCol: {
    borderRight: "1px solid var(--ink-line)",
    minWidth: 0,
  },
  ledgerCol: {
    padding: "28px 22px",
    overflowY: "auto",
  },
  ledgerHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  ledgerTitle: {
    fontFamily: "var(--font-display)",
    fontSize: 18,
    fontWeight: 600,
    color: "var(--text-hi)",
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
};

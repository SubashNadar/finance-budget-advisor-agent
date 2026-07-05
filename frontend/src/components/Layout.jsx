import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import LogoutButton from "./LogoutButton";

export default function Layout() {
  const location = useLocation();

  const navItems = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Expenses", path: "/expenses" },
    { name: "Investments", path: "/investments" },
    { name: "Savings", path: "/savings" },
    { name: "Profile", path: "/profile" },
    { name: "Chat with AI", path: "/chat" },
  ];

  return (
    <div className="app-container" style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <aside
        className="glass-panel"
        style={{
          width: "250px",
          margin: "1rem",
          padding: "1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
        }}
      >
        <h2 style={{ color: "white", marginBottom: "1rem", fontSize: "1.5rem" }}>
          FinAdvisor AI
        </h2>
        
        <nav style={{ display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`btn ${isActive ? "btn-primary" : ""}`}
                style={{
                  background: isActive ? "" : "rgba(255,255,255,0.1)",
                  color: "white",
                  textAlign: "left",
                  justifyContent: "flex-start",
                  border: isActive ? "" : "1px solid rgba(255,255,255,0.2)",
                  padding: "0.75rem 1rem"
                }}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto" }}>
          <LogoutButton />
        </div>
      </aside>

      <main style={{ flex: 1, padding: "1rem", overflowY: "auto" }}>
        <Outlet />
      </main>
    </div>
  );
}

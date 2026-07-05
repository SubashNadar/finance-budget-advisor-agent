import React, { useEffect, useState } from "react";
import { apiClient } from "../api/client";
import LogoutButton from "../components/LogoutButton";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await apiClient.get("/finance/dashboard");
        setData(response.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading)
    return <div style={{ color: "white" }}>Loading dashboard...</div>;
  if (!data) return <div style={{ color: "white" }}>Error loading data</div>;

  return (
    <div
      className="glass-panel animate-fade-in"
      style={{
        padding: "2rem",
        minHeight: "100%",
        display: "flex",
        flexDirection: "column",
        margin: "3rem",
      }}
    >
      <h1 style={{ color: "var(--primary-color)", marginBottom: "1.5rem" }}>
        Financial Overview
      </h1>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        <div
          className="glass-panel"
          style={{ padding: "1.5rem", background: "rgba(255,255,255,0.8)" }}
        >
          <h3 style={{ color: "var(--text-secondary)" }}>Total Balance</h3>
          <p
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              color: "var(--text-primary)",
            }}
          >
            ${data.balance}
          </p>
        </div>
        <div
          className="glass-panel"
          style={{ padding: "1.5rem", background: "rgba(255,255,255,0.8)" }}
        >
          <h3 style={{ color: "var(--text-secondary)" }}>Monthly Income</h3>
          <p
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              color: "var(--success-color)",
            }}
          >
            ${data.income}
          </p>
        </div>
        <div
          className="glass-panel"
          style={{ padding: "1.5rem", background: "rgba(255,255,255,0.8)" }}
        >
          <h3 style={{ color: "var(--text-secondary)" }}>Monthly Expenses</h3>
          <p
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              color: "var(--danger-color)",
            }}
          >
            ${data.expenses}
          </p>
        </div>
      </div>

      <h2 style={{ color: "var(--text-primary)", marginBottom: "1rem" }}>
        Top Expense Categories
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {data.categories.map((cat, i) => (
          <div
            key={i}
            className="glass-panel"
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "1rem",
              background: "rgba(255,255,255,0.7)",
            }}
          >
            <span style={{ fontWeight: 500 }}>{cat.name}</span>
            <span style={{ fontWeight: "bold" }}>${cat.amount}</span>
          </div>
        ))}
      </div>
      <LogoutButton />
    </div>
  );
}

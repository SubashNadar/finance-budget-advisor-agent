import React, { useState } from "react";
import { apiClient } from "../api/client";

export default function AddData() {
  const [activeTab, setActiveTab] = useState("expense");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const formData = new FormData(e.target);
    const data = {
      intent: formData.get("intent"),
      amount: parseFloat(formData.get("amount")),
      currency: formData.get("currency"),
      category: formData.get("category"),
      date: formData.get("date"),
      merchant: formData.get("merchant") || null,
      notes: formData.get("notes") || null,
    };

    try {
      await apiClient.post("/finance/expenses", data);
      setMessage({ type: "success", text: "Transaction saved successfully!" });
      e.target.reset();
    } catch (err) {
      setMessage({ type: "error", text: "Failed to save transaction." });
    } finally {
      setLoading(false);
    }
  };

  const handleInvestmentSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const formData = new FormData(e.target);
    const data = {
      investment_type: formData.get("investment_type"),
      amount: parseFloat(formData.get("amount")),
      currency: formData.get("currency"),
      asset_name: formData.get("asset_name") || null,
      notes: formData.get("notes") || null,
    };

    try {
      await apiClient.post("/finance/investments", data);
      setMessage({ type: "success", text: "Investment saved successfully!" });
      e.target.reset();
    } catch (err) {
      setMessage({ type: "error", text: "Failed to save investment." });
    } finally {
      setLoading(false);
    }
  };

  const handleSavingsSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const formData = new FormData(e.target);
    const data = {
      goal_amount: parseFloat(formData.get("goal_amount")),
      currency: formData.get("currency"),
      target_date: formData.get("target_date"),
      monthly_required: formData.get("monthly_required") ? parseFloat(formData.get("monthly_required")) : null,
      priority: formData.get("priority") || null,
      notes: formData.get("notes") || null,
    };

    try {
      await apiClient.post("/finance/savings", data);
      setMessage({ type: "success", text: "Savings goal saved successfully!" });
      e.target.reset();
    } catch (err) {
      setMessage({ type: "error", text: "Failed to save savings goal." });
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    padding: "0.75rem",
    borderRadius: "8px",
    border: "1px solid rgba(255,255,255,0.3)",
    background: "rgba(255,255,255,0.8)",
    marginBottom: "1rem",
    width: "100%",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block",
    marginBottom: "0.25rem",
    color: "var(--text-primary)",
    fontWeight: "bold"
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: "2rem", minHeight: "100%", display: "flex", flexDirection: "column" }}>
      <h1 style={{ color: "var(--primary-color)", marginBottom: "1.5rem" }}>Add Financial Data</h1>
      
      <div style={{ display: "flex", gap: "1rem", marginBottom: "2rem" }}>
        {["expense", "investment", "savings"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`btn ${activeTab === tab ? "btn-primary" : ""}`}
            style={{
              background: activeTab === tab ? "" : "rgba(255,255,255,0.4)",
              color: "var(--text-primary)",
              textTransform: "capitalize",
              border: activeTab === tab ? "" : "1px solid rgba(255,255,255,0.2)"
            }}
          >
            {tab === "expense" ? "Income / Expense" : tab}
          </button>
        ))}
      </div>

      {message && (
        <div style={{ padding: "1rem", borderRadius: "8px", marginBottom: "1rem", background: message.type === "success" ? "rgba(46, 204, 113, 0.2)" : "rgba(231, 76, 60, 0.2)", color: message.type === "success" ? "var(--success-color)" : "var(--danger-color)", fontWeight: "bold" }}>
          {message.text}
        </div>
      )}

      <div className="glass-panel" style={{ padding: "2rem", background: "rgba(255,255,255,0.6)", maxWidth: "600px" }}>
        
        {activeTab === "expense" && (
          <form onSubmit={handleExpenseSubmit}>
            <label style={labelStyle}>Type</label>
            <select name="intent" style={inputStyle} required>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            
            <label style={labelStyle}>Amount</label>
            <input type="number" step="0.01" name="amount" style={inputStyle} required />
            
            <label style={labelStyle}>Currency</label>
            <input type="text" name="currency" defaultValue="USD" style={inputStyle} required />
            
            <label style={labelStyle}>Category (e.g. Groceries, Salary)</label>
            <input type="text" name="category" style={inputStyle} required />
            
            <label style={labelStyle}>Date</label>
            <input type="date" name="date" style={inputStyle} required defaultValue={new Date().toISOString().split('T')[0]} />
            
            <label style={labelStyle}>Merchant (Optional)</label>
            <input type="text" name="merchant" style={inputStyle} />
            
            <label style={labelStyle}>Notes (Optional)</label>
            <textarea name="notes" style={inputStyle} />
            
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? "Saving..." : "Save Transaction"}</button>
          </form>
        )}

        {activeTab === "investment" && (
          <form onSubmit={handleInvestmentSubmit}>
            <label style={labelStyle}>Investment Type (e.g. Stocks, Crypto)</label>
            <input type="text" name="investment_type" style={inputStyle} required />
            
            <label style={labelStyle}>Amount</label>
            <input type="number" step="0.01" name="amount" style={inputStyle} required />
            
            <label style={labelStyle}>Currency</label>
            <input type="text" name="currency" defaultValue="USD" style={inputStyle} required />
            
            <label style={labelStyle}>Asset Name (Optional)</label>
            <input type="text" name="asset_name" style={inputStyle} />
            
            <label style={labelStyle}>Notes (Optional)</label>
            <textarea name="notes" style={inputStyle} />
            
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? "Saving..." : "Save Investment"}</button>
          </form>
        )}

        {activeTab === "savings" && (
          <form onSubmit={handleSavingsSubmit}>
            <label style={labelStyle}>Goal Name / Notes</label>
            <input type="text" name="notes" style={inputStyle} required />
            
            <label style={labelStyle}>Target Amount</label>
            <input type="number" step="0.01" name="goal_amount" style={inputStyle} required />
            
            <label style={labelStyle}>Currency</label>
            <input type="text" name="currency" defaultValue="USD" style={inputStyle} required />
            
            <label style={labelStyle}>Target Date</label>
            <input type="date" name="target_date" style={inputStyle} required />
            
            <label style={labelStyle}>Monthly Required Savings (Optional)</label>
            <input type="number" step="0.01" name="monthly_required" style={inputStyle} />
            
            <label style={labelStyle}>Priority</label>
            <select name="priority" style={inputStyle}>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="low">Low</option>
            </select>
            
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? "Saving..." : "Save Savings Goal"}</button>
          </form>
        )}
      </div>
    </div>
  );
}

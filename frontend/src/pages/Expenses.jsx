import React, { useEffect, useState } from "react";
import { apiClient } from "../api/client";

export default function Expenses() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formMessage, setFormMessage] = useState(null);

  async function fetchData() {
    try {
      const response = await apiClient.get("/finance/expenses");
      setData(response.data);
    } catch (error) {
      console.error("Failed to fetch expenses", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormMessage(null);
    const formData = new FormData(e.target);
    const postData = {
      intent: formData.get("intent"),
      amount: parseFloat(formData.get("amount")),
      currency: formData.get("currency"),
      category: formData.get("category"),
      date: formData.get("date"),
      merchant: formData.get("merchant") || null,
      notes: formData.get("notes") || null,
    };

    try {
      await apiClient.post("/finance/expenses", postData);
      e.target.reset();
      setIsModalOpen(false);
      fetchData(); // Refetch data grid
    } catch (err) {
      setFormMessage({ type: "error", text: "Failed to save transaction." });
    } finally {
      setFormLoading(false);
    }
  };

  const inputStyle = {
    padding: "0.75rem",
    borderRadius: "8px",
    border: "1px solid var(--border-color)",
    background: "rgba(0,0,0,0.2)",
    color: "var(--text-primary)",
    width: "100%",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block",
    marginBottom: "0.25rem",
    color: "var(--text-secondary)",
    fontWeight: "bold",
    fontSize: "0.85rem"
  };

  if (loading) return <div style={{ color: "white" }}>Loading expenses...</div>;

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: "2rem", minHeight: "100%", display: "flex", flexDirection: "column", position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h1 style={{ color: "var(--primary-color)", margin: 0 }}>Transactions (Expenses & Income)</h1>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>Add Transaction</button>
      </div>
      
      {data.length === 0 ? (
        <p style={{ color: "white" }}>No transactions found.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {data.map((item, i) => (
            <div key={i} className="glass-panel" style={{ padding: "1.5rem", background: "rgba(255,255,255,0.8)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ color: "var(--text-primary)", margin: 0 }}>{item.category || "No Category"}</h3>
                <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>{item.date} {item.merchant ? `• ${item.merchant}` : ""}</span>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: item.intent === "income" ? "var(--success-color)" : "var(--danger-color)" }}>
                {item.intent === "income" ? "+" : "-"}${item.amount}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0, 
          background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
          padding: "1rem"
        }}>
          <div className="glass-panel" style={{ background: "var(--ink-900)", padding: "2rem", width: "100%", maxWidth: "600px", borderRadius: "12px", position: "relative", maxHeight: "90vh", overflowY: "auto" }}>
            <button onClick={() => setIsModalOpen(false)} style={{ position: "absolute", top: "1rem", right: "1rem", background: "transparent", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "var(--text-secondary)" }}>✖</button>
            <h2 style={{ color: "var(--primary-color)", marginTop: 0, marginBottom: "1.5rem" }}>New Transaction</h2>
            
            {formMessage && (
              <div style={{ padding: "1rem", borderRadius: "8px", marginBottom: "1rem", background: "rgba(231, 76, 60, 0.2)", color: "var(--danger-color)", fontWeight: "bold" }}>
                {formMessage.text}
              </div>
            )}

            <form onSubmit={handleExpenseSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={labelStyle}>Type</label>
                <select name="intent" style={inputStyle} required>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              
              <div>
                <label style={labelStyle}>Amount</label>
                <input type="number" step="0.01" name="amount" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Currency</label>
                <input type="text" name="currency" defaultValue="USD" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Category</label>
                <input type="text" name="category" placeholder="e.g. Groceries" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Date</label>
                <input type="date" name="date" style={inputStyle} required defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              
              <div>
                <label style={labelStyle}>Merchant (Optional)</label>
                <input type="text" name="merchant" style={inputStyle} />
              </div>
              
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Notes (Optional)</label>
                <textarea name="notes" style={{...inputStyle, minHeight: "80px"}} />
              </div>
              
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1rem" }}>
                <button type="button" className="btn" onClick={() => setIsModalOpen(false)} style={{ background: "transparent", border: "1px solid var(--border-color)", color: "var(--text-primary)" }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? "Saving..." : "Save Transaction"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

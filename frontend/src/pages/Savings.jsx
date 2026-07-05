import React, { useEffect, useState } from "react";
import { apiClient } from "../api/client";

export default function Savings() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formMessage, setFormMessage] = useState(null);

  async function fetchData() {
    try {
      const response = await apiClient.get("/finance/savings");
      setData(response.data);
    } catch (error) {
      console.error("Failed to fetch savings", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const handleSavingsSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormMessage(null);
    const formData = new FormData(e.target);
    const postData = {
      goal_amount: parseFloat(formData.get("goal_amount")),
      currency: formData.get("currency"),
      target_date: formData.get("target_date"),
      monthly_required: formData.get("monthly_required") ? parseFloat(formData.get("monthly_required")) : null,
      priority: formData.get("priority") || null,
      notes: formData.get("notes") || null,
    };

    try {
      await apiClient.post("/finance/savings", postData);
      e.target.reset();
      setIsModalOpen(false);
      fetchData(); // Refetch data
    } catch (err) {
      setFormMessage({ type: "error", text: "Failed to save savings goal." });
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

  if (loading) return <div style={{ color: "white" }}>Loading savings goals...</div>;

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: "2rem", minHeight: "100%", display: "flex", flexDirection: "column", position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h1 style={{ color: "var(--primary-color)", margin: 0 }}>Savings Goals</h1>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>Add Savings Goal</button>
      </div>
      
      {data.length === 0 ? (
        <p style={{ color: "white" }}>No savings goals found.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
          {data.map((item, i) => (
            <div key={i} className="glass-panel" style={{ padding: "1.5rem", background: "rgba(255,255,255,0.05)", borderTop: `4px solid ${item.priority === 'high' ? 'var(--danger-color)' : 'var(--success-color)'}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ color: "var(--text-primary)", margin: 0 }}>{item.notes || "Unnamed Goal"}</h3>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>{item.priority || "Medium"} priority</span>
              </div>
              <div style={{ fontSize: "2rem", fontWeight: "bold", color: "var(--text-primary)" }}>
                ${item.goal_amount}
              </div>
              <div style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.5rem" }}>
                Target Date: {item.target_date}
              </div>
              {item.monthly_required && (
                <div style={{ color: "var(--primary-color)", fontSize: "0.9rem", marginTop: "0.25rem", fontWeight: "bold" }}>
                  Monthly required: ${item.monthly_required}
                </div>
              )}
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
            <h2 style={{ color: "var(--primary-color)", marginTop: 0, marginBottom: "1.5rem" }}>New Savings Goal</h2>
            
            {formMessage && (
              <div style={{ padding: "1rem", borderRadius: "8px", marginBottom: "1rem", background: "rgba(231, 76, 60, 0.2)", color: "var(--danger-color)", fontWeight: "bold" }}>
                {formMessage.text}
              </div>
            )}

            <form onSubmit={handleSavingsSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Goal Name / Notes</label>
                <input type="text" name="notes" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Target Amount</label>
                <input type="number" step="0.01" name="goal_amount" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Currency</label>
                <input type="text" name="currency" defaultValue="USD" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Target Date</label>
                <input type="date" name="target_date" style={inputStyle} required />
              </div>
              
              <div>
                <label style={labelStyle}>Monthly Required Savings (Optional)</label>
                <input type="number" step="0.01" name="monthly_required" style={inputStyle} />
              </div>
              
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Priority</label>
                <select name="priority" style={inputStyle}>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="low">Low</option>
                </select>
              </div>
              
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1rem" }}>
                <button type="button" className="btn" onClick={() => setIsModalOpen(false)} style={{ background: "transparent", border: "1px solid var(--border-color)", color: "var(--text-primary)" }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? "Saving..." : "Save Savings Goal"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

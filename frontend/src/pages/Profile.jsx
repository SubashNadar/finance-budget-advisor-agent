import React, { useEffect, useState } from "react";
import { apiClient } from "../api/client";

export default function Profile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await apiClient.get("/finance/profile");
        setData(response.data);
      } catch (error) {
        console.error("Failed to fetch profile", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) return <div style={{ color: "white" }}>Loading profile...</div>;
  if (!data) return <div style={{ color: "white" }}>Error loading profile.</div>;

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: "2rem", minHeight: "100%", display: "flex", flexDirection: "column" }}>
      <h1 style={{ color: "var(--primary-color)", marginBottom: "1.5rem" }}>User Profile</h1>
      
      <div className="glass-panel" style={{ padding: "2rem", background: "rgba(255,255,255,0.8)", maxWidth: "600px", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem", fontWeight: "bold" }}>Email Address</span>
          <span style={{ color: "var(--text-primary)", fontSize: "1.2rem" }}>{data.email || "N/A"}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem", fontWeight: "bold" }}>Full Name</span>
          <span style={{ color: "var(--text-primary)", fontSize: "1.2rem" }}>{data.name || "N/A"}</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem", fontWeight: "bold" }}>Preferred Currency</span>
            <span style={{ color: "var(--text-primary)", fontSize: "1.2rem" }}>{data.preferred_currency || "USD"}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem", fontWeight: "bold" }}>Preferred Country</span>
            <span style={{ color: "var(--text-primary)", fontSize: "1.2rem" }}>{data.preferred_country || "US"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";
import Callback from "./pages/Callback";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import AuthGate from "./components/AuthGate";
import "./styles/styles.css";

function HomeRedirect() {
  const { isAuthenticated, isLoading } = useAuth0();

  if (isLoading) {
    return (
      <div className="login-screen">
        <div style={{ color: "white", fontSize: "1.5rem" }}>
          Preparing your session…
        </div>
      </div>
    );
  }

  return isAuthenticated ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <Navigate to="/login" replace />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<AuthGate />} />
      <Route path="/callback" element={<Callback />} />
      <Route path="/dashboard" element={<ProtectedRoute component={Layout} />} />
    </Routes>
  );
}

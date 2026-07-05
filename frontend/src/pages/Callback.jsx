import { useAuth0 } from "@auth0/auth0-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Callback() {
  const { isAuthenticated, isLoading, error, user } = useAuth0();
  const navigate = useNavigate();

  useEffect(() => {
    console.log("[Callback] mounted, current URL:", window.location.href);
  }, []);

  useEffect(() => {
    console.log("[Callback] state changed:", {
      isLoading,
      isAuthenticated,
      error,
      user,
    });
    if (!isLoading && isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, isAuthenticated, error, user, navigate]);

  if (error) {
    console.error("[Callback] Auth0 error:", error);
  }

  return <div className="login-screen">Signing you in… (check console)</div>;
}
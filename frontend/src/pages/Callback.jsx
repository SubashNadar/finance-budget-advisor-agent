import { useAuth0 } from "@auth0/auth0-react";
import { useEffect } from "react";

export default function Callback() {
  const { isAuthenticated, isLoading, error, user } = useAuth0();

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
  }, [isLoading, isAuthenticated, error, user]);

  if (error) {
    console.error("[Callback] Auth0 error:", error);
  }

  return <div className="login-screen">Signing you in… (check console)</div>;
}
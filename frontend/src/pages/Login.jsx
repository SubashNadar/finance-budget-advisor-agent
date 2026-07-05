import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";
import "./Login.css";

export default function Login() {
  const { loginWithRedirect, isAuthenticated, isLoading, error } = useAuth0();
  const navigate = useNavigate();

  // Already signed in? Skip the gateway entirely.
  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard", { replace: true });
  }, [isAuthenticated, navigate]);

  const handleSignIn = () => {
    loginWithRedirect({
      appState: { returnTo: "/dashboard" },
    });
  };

  return (
    <div className="login-screen">
      <div className="ledger-lines" aria-hidden="true" />

      <main className="login-card">
        <div className="login-card__accent" aria-hidden="true" />

        <p className="login-eyebrow">Personal Finance Advisor</p>

        <h1 className="login-wordmark">
          Ledger
          <svg
            className="login-wordmark__underline"
            viewBox="0 0 220 12"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M2 6 L218 6" />
          </svg>
        </h1>

        <p className="login-tagline">
          Every transaction, categorized. Every goal, tracked. Sign in to pick
          up right where your ledger left off.
        </p>

        {error && (
          <div className="login-error" role="alert">
            {error.message === "Unauthorized"
              ? "That sign-in attempt was not authorized. Please try again."
              : "Something interrupted sign-in. Please try again."}
          </div>
        )}

        <button
          className="login-button"
          onClick={handleSignIn}
          disabled={isLoading}
        >
          {isLoading ? "Preparing your session…" : "Continue with secure sign-in"}
        </button>

        <p className="login-fineprint">
          Authentication is handled by Auth0. Ledger never sees or stores
          your password.
        </p>
      </main>
    </div>
  );
}

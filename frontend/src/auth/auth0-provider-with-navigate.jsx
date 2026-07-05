import { Auth0Provider } from "@auth0/auth0-react";
import { useNavigate } from "react-router-dom";

/**
 * Wraps the app with Auth0Provider, configured to redirect back into
 * the React Router route the user was headed to (rather than Auth0's
 * default full-page reload to "/").
 *
 * Required env vars (see .env.example):
 *  VITE_AUTH0_DOMAIN, VITE_AUTH0_CLIENT_ID, VITE_AUTH0_AUDIENCE, VITE_AUTH0_REDIRECT_URI
 */
export default function Auth0ProviderWithNavigate({ children }) {
  const navigate = useNavigate();

  const domain =
    import.meta.env.VITE_AUTH0_DOMAIN || "dev-ul2d2j7vby8wfeek.us.auth0.com";
  const clientId =
    import.meta.env.VITE_AUTH0_CLIENT_ID || "qoTYHJ9Udo2mRQNxUhVH6LAp4teJk2Na";
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE;
  const configuredRedirectUri = import.meta.env.VITE_AUTH0_REDIRECT_URI;
  // change this line:
  const redirectUri = `${window.location.origin}`;

  console.log("[Auth0Provider] using redirect_uri:", redirectUri);

  const onRedirectCallback = (appState) => {
    console.log(
      "[Auth0Provider] onRedirectCallback fired. appState:",
      appState,
      "current URL:",
      window.location.origin,
    );
    navigate(appState?.returnTo || "/dashboard", { replace: true });
  };

  if (!(domain && clientId)) {
    console.warn(
      "Auth0 env vars are missing — check .env against .env.example before running the app.",
    );
    return children;
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      onRedirectCallback={onRedirectCallback}
      authorizationParams={{
        redirect_uri: redirectUri,
        audience: audience,
      }}
    >
      {children}
    </Auth0Provider>
  );
}

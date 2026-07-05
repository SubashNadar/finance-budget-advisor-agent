import { useMemo } from "react";
import { withAuthenticationRequired } from "@auth0/auth0-react";

function LoadingState() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      Checking your session…
    </div>
  );
}

export default function ProtectedRoute({ component }) {
  const WrappedComponent = useMemo(
    () =>
      withAuthenticationRequired(component, { onRedirecting: LoadingState }),
    [component],
  );
  return <WrappedComponent />;
}

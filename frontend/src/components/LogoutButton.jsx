import { useAuth0 } from "@auth0/auth0-react";

export default function LogoutButton({ className }) {
  const { logout } = useAuth0();

  return (
    <button
      className={className ?? "logout-button"}
      style={{
        cursor: "pointer",
        padding: "7px 10px",
        fontSize: "20px",
        fontWeight: "700",
        marginTop: "2rem",
      }}
      onClick={() =>
        // logout({ logoutParams: { returnTo: window.location.origin } })
        logout({ logoutParams: { returnTo: "http://localhost:5173/login" } })
      }
    >
      Sign out
    </button>
  );
}

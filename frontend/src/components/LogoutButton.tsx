import { useAuthContext } from "../contexts/AuthContext";

export function LogoutButton() {
  const { keycloak } = useAuthContext();

  return (
    <button onClick={() => keycloak.logout({ redirectUri: window.location.origin })}>
      Log out
    </button>
  );
}


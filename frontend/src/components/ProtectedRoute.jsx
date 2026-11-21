import { Navigate, useLocation } from "react-router";
import { useAuth, homePathFor } from "../context/AuthContext";

// Only lets `role` users through. Logged-out visitors go to /login;
// the wrong role is sent to their own dashboard.
export default function ProtectedRoute({ role, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <div className="grid h-dvh place-items-center text-sm text-(--ink-soft)">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={homePathFor(user.role)} replace />;
  return children;
}
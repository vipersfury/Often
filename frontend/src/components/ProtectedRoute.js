import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function ProtectedRoute({ children, requiredGender = null }) {
  const { user, token } = useAuth();

  if (!token) return <Navigate to="/auth" replace />;
  if (!user) return null;

  if (requiredGender && user.gender !== requiredGender) {
    return <Navigate to={user.gender === "female" ? "/browse" : "/waiting"} replace />;
  }

  return children;
}

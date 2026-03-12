import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Onboarding from "@/pages/Onboarding";
import Auth from "@/pages/Auth";
import VerifyLocation from "@/pages/VerifyLocation";
import FaceVerify from "@/pages/FaceVerify";
import CreateProfile from "@/pages/CreateProfile";
import Browse from "@/pages/Browse";
import Waiting from "@/pages/Waiting";
import Matches from "@/pages/Matches";
import Chat from "@/pages/Chat";
import Settings from "@/pages/Settings";
import ProtectedRoute from "@/components/ProtectedRoute";
import "@/App.css";

function getNextRoute(user) {
  if (!user) return "/auth";
  const step = user.setup_step;
  if (!step || step === "location") return "/verify-location";
  if (step === "profile") return "/create-profile";
  if (step === "face") return "/verify-face";
  if (step === "complete") return user.gender === "female" ? "/browse" : "/waiting";
  return "/verify-location";
}

function AppRoutes() {
  const { user, token } = useAuth();

  return (
    <Routes>
      <Route path="/" element={!token ? <Onboarding /> : <Navigate to={getNextRoute(user)} replace />} />
      <Route path="/auth" element={!token ? <Auth /> : <Navigate to={getNextRoute(user)} replace />} />
      <Route
        path="/verify-location"
        element={
          <ProtectedRoute>
            <VerifyLocation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/create-profile"
        element={
          <ProtectedRoute>
            <CreateProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verify-face"
        element={
          <ProtectedRoute>
            <FaceVerify />
          </ProtectedRoute>
        }
      />
      <Route
        path="/browse"
        element={
          <ProtectedRoute requiredGender="female">
            <Browse />
          </ProtectedRoute>
        }
      />
      <Route
        path="/waiting"
        element={
          <ProtectedRoute requiredGender="male">
            <Waiting />
          </ProtectedRoute>
        }
      />
      <Route
        path="/matches"
        element={
          <ProtectedRoute>
            <Matches />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chat/:matchId"
        element={
          <ProtectedRoute>
            <Chat />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-center" theme="dark" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

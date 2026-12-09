import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "@/react-app/pages/Home";
import CreatePlan from "@/react-app/pages/CreatePlan";
import TrainingPlan from "@/react-app/pages/TrainingPlan";
import CommunityPage from "@/react-app/pages/CommunityPage";
import SeedPage from "@/react-app/pages/SeedPage";
import CleanupPage from "@/react-app/pages/CleanupPage";
import TestButtons from "@/react-app/pages/TestButtons";

// Legal Pages
import PrivacyPolicy from "@/react-app/pages/PrivacyPolicy";
import TermsOfUse from "@/react-app/pages/TermsOfUse";

// Strava
import StravaCallback from "@/react-app/pages/Strava/StravaCallback";

// Coach Dashboard
import CoachLogin from "@/react-app/pages/Coach/CoachLogin";
import CoachSignup from "@/react-app/pages/Coach/CoachSignup";
import StripeReturn from "@/react-app/pages/Coach/StripeReturn";
import ConnectSuccess from "@/react-app/pages/Coach/ConnectSuccess";
import ForgotPassword from "@/react-app/pages/Coach/ForgotPassword";
import CoachDashboard from "@/react-app/components/Coach/CoachDashboard";
import { ProtectedRoute } from "@/react-app/components/ProtectedRoute";

// Admin
import PendingCoaches from "@/react-app/pages/Admin/PendingCoaches";

import { useTheme } from "@/react-app/hooks/useTheme";
import { useEffect } from "react";
import { UnitsProvider } from "@/react-app/contexts/UnitsContext";

export default function App() {
  const { theme } = useTheme();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <UnitsProvider>
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/create" element={<CreatePlan />} />
          <Route path="/plan" element={<TrainingPlan />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/seed" element={<SeedPage />} />
          <Route path="/cleanup" element={<CleanupPage />} />
          <Route path="/testbt" element={<TestButtons />} />

          {/* Legal Pages */}
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfUse />} />

          {/* Strava Routes */}
          <Route path="/strava/callback" element={<StravaCallback />} />

          {/* Coach Routes */}
          <Route path="/coach/login" element={<CoachLogin />} />
          <Route path="/coach/signup" element={<CoachSignup />} />
          <Route path="/coach/stripe-return" element={<StripeReturn />} />
          <Route path="/coach/connect-success" element={<ConnectSuccess />} />
          <Route path="/coach/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/coach/dashboard"
            element={
              <ProtectedRoute>
                <CoachDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route path="/admin/pending-coaches" element={<PendingCoaches />} />
        </Routes>
      </Router>
    </UnitsProvider>
  );
}

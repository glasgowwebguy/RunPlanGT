import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Shield,
  CheckCircle,
  XCircle,
  MapPin,
  Award,
  Clock,
  DollarSign,
  Mail,
  Phone,
  Loader2,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  doc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
} from "firebase/firestore";
// @ts-ignore - JavaScript file without types
import { coachDb as db } from "../../config/firebase-coach";
// @ts-ignore - JavaScript file without types
import {
  isTrialMode,
  getTrialDuration,
  getSubscriptionPrice,
  setTrialMode,
} from "../../config/subscriptionConfig";
import { fixCoachTrialStatus } from "../../../utils/fixCoachTrialStatus";
import { getApiUrl } from "../../utils/apiConfig";

interface Coach {
  id: string;
  email: string;
  name: string;
  phone: string;
  location: string;
  avatar: string;
  bio: string;
  specialties: string[];
  credentials: string[];
  experience: string;
  responseTime: string;
  price: number;
  status: string;
  subscriptionStatus: string | null;
  stripeAccountId: string;
  stripeAccountComplete: boolean;
  stripeSubscriptionId?: string;
  hasPaidSubscription?: boolean;
  createdAt: any;
}

export default function PendingCoaches() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [activeCoaches, setActiveCoaches] = useState<Coach[]>([]);
  const [showActiveCoaches, setShowActiveCoaches] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [refreshingStripeId, setRefreshingStripeId] = useState<string | null>(
    null
  );
  const [fixingTrialId, setFixingTrialId] = useState<string | null>(null);
  const [trialMode, setTrialModeState] = useState(isTrialMode());

  const handleToggleMode = () => {
    const newMode = !trialMode;
    setTrialMode(newMode);
    setTrialModeState(newMode);
  };

  useEffect(() => {
    // Check if already authenticated in session
    const isAdmin = sessionStorage.getItem("adminAuth") === "true";
    if (isAdmin) {
      setIsAuthenticated(true);
      loadPendingCoaches();
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // ⚠️ This is a client-side gate only, NOT real security: anyone can read the
    // bundle. Protect the Worker's /api/admin/* endpoints server-side before
    // running this in production. 👉 Set VITE_ADMIN_PASSWORD in .env.local.
    const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD;
    if (adminPassword && password === adminPassword) {
      setIsAuthenticated(true);
      sessionStorage.setItem("adminAuth", "true");
      setPasswordError("");
      loadPendingCoaches();
    } else {
      setPasswordError("Incorrect password");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("adminAuth");
    setPassword("");
  };

  const loadPendingCoaches = async () => {
    setLoading(true);
    try {
      // Query Firestore directly for pending coaches
      const coachesRef = collection(db, "coaches");
      const q = query(coachesRef, where("status", "==", "pending"));

      const querySnapshot = await getDocs(q);
      const coachesList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Coach[];

      setCoaches(coachesList);
    } catch (error) {
      console.error("Error loading coaches:", error);
      alert("Failed to load pending coaches. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const loadActiveCoaches = async () => {
    setLoading(true);
    try {
      const coachesRef = collection(db, "coaches");
      const q = query(coachesRef, where("status", "==", "active"));

      const querySnapshot = await getDocs(q);
      const coachesList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Coach[];

      setActiveCoaches(coachesList);
    } catch (error) {
      console.error("Error loading active coaches:", error);
      alert("Failed to load active coaches. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const handleGrantTrial = async (coachId: string, coachName: string) => {
    if (
      !confirm(`Grant ${getTrialDuration()}-month free trial to ${coachName}?`)
    )
      return;

    setFixingTrialId(coachId);
    try {
      const success = await fixCoachTrialStatus(coachId, getTrialDuration());
      if (success) {
        alert(`✅ Free trial granted to ${coachName}!`);
        if (showActiveCoaches) {
          loadActiveCoaches();
        }
      } else {
        alert("❌ Failed to grant trial. Check console for details.");
      }
    } catch (error) {
      console.error("Error granting trial:", error);
      alert("❌ Failed to grant trial. Check console for details.");
    } finally {
      setFixingTrialId(null);
    }
  };

  const approveCoach = async (coach: Coach) => {
    if (!confirm(`Approve ${coach.name}?`)) return;

    setProcessingId(coach.id);
    try {
      const now = new Date();

      // Check if coach already has a paid subscription
      const hasPaidSubscription =
        coach.stripeSubscriptionId && coach.subscriptionStatus === "active";

      if (hasPaidSubscription) {
        // Coach already paid - just approve without overwriting subscription data
        await updateDoc(doc(db, "coaches", coach.id), {
          status: "active",
          approvedAt: now,
          approvedBy: "admin",
        });

        // Notify backend to send approval email (preserving subscription)
        await fetch(getApiUrl("/api/admin/approve-coach"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            coachId: coach.id,
            mode: "paid",
            preserveSubscription: true,
          }),
        });

        alert(`✅ ${coach.name} approved! (Existing subscription preserved)`);
      } else if (isTrialMode()) {
        // Grant free trial
        const trialEnd = new Date(now);
        trialEnd.setMonth(trialEnd.getMonth() + getTrialDuration());

        // Update Firestore
        await updateDoc(doc(db, "coaches", coach.id), {
          status: "active",
          subscriptionStatus: "trial",
          trialStartDate: now,
          trialEndDate: trialEnd,
          subscriptionExpiry: trialEnd,
          approvedAt: now,
          approvedBy: "admin",
        });

        // Notify backend to send approval email
        await fetch(getApiUrl("/api/admin/approve-coach"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            coachId: coach.id,
            mode: "trial",
          }),
        });

        alert(
          `✅ ${
            coach.name
          } approved with ${getTrialDuration()}-month free trial!`
        );
      } else {
        // Paid mode - activate without subscription (waiting for payment)
        await updateDoc(doc(db, "coaches", coach.id), {
          status: "active",
          subscriptionStatus: "active",
          approvedAt: now,
          approvedBy: "admin",
        });

        // Notify backend to send approval email
        await fetch(getApiUrl("/api/admin/approve-coach"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            coachId: coach.id,
            mode: "paid",
          }),
        });

        alert(`✅ ${coach.name} approved!`);
      }

      // Reload coach list
      loadPendingCoaches();
    } catch (error) {
      console.error("Error approving coach:", error);
      alert("Failed to approve coach. Check console for details.");
    } finally {
      setProcessingId(null);
    }
  };

  const refreshStripeStatus = async (coachId: string) => {
    setRefreshingStripeId(coachId);
    try {
      const response = await fetch(
        getApiUrl("/api/admin/check-stripe-status"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ coachId }),
        }
      );

      const result = await response.json();

      if (result.completed) {
        alert("✅ Stripe account is now complete!");
        loadPendingCoaches();
      } else {
        alert(
          "⚠️ Stripe account still incomplete. Coach needs to finish onboarding."
        );
      }
    } catch (error) {
      console.error("Error checking Stripe status:", error);
      alert("Failed to check Stripe status. Check console for details.");
    } finally {
      setRefreshingStripeId(null);
    }
  };

  const rejectCoach = async (coach: Coach) => {
    const reason = prompt(`Reject ${coach.name}? Enter reason (optional):`);
    if (reason === null) return; // User cancelled

    setProcessingId(coach.id);
    try {
      // Update status to rejected
      await updateDoc(doc(db, "coaches", coach.id), {
        status: "rejected",
        rejectedAt: new Date(),
        rejectedBy: "admin",
        rejectionReason: reason || "No reason provided",
      });

      // Optionally send rejection email
      await fetch(getApiUrl("/api/admin/reject-coach"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachId: coach.id,
          reason: reason || "No reason provided",
        }),
      });

      alert(`❌ ${coach.name} rejected`);

      // Reload coach list
      loadPendingCoaches();
    } catch (error) {
      console.error("Error rejecting coach:", error);
      alert("Failed to reject coach. Check console for details.");
    } finally {
      setProcessingId(null);
    }
  };

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-8">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                <Shield className="w-8 h-8 text-white" />
              </div>
            </div>

            <h1 className="text-2xl font-bold text-white text-center mb-2">
              Admin Panel
            </h1>
            <p className="text-slate-400 text-center mb-6">
              Manage pending coach applications
            </p>

            <form onSubmit={handleLogin}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setPasswordError("");
                    }}
                    className="w-full bg-slate-700 text-white rounded-lg p-3 pr-12 border border-slate-600 focus:border-purple-500 focus:outline-none"
                    placeholder="Enter admin password"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p className="text-red-400 text-sm mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {passwordError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-lg font-semibold transition-all"
              >
                <Lock className="w-5 h-5 inline-block mr-2" />
                Login
              </button>
            </form>

          </div>
        </div>
      </div>
    );
  }

  // Admin Panel
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
                <p className="text-slate-400 text-sm">
                  {showActiveCoaches
                    ? "Active Coaches"
                    : "Pending Coach Applications"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setShowActiveCoaches(!showActiveCoaches);
                  if (!showActiveCoaches) {
                    loadActiveCoaches();
                  } else {
                    loadPendingCoaches();
                  }
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all"
              >
                {showActiveCoaches ? "View Pending" : "View Active Coaches"}
              </button>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-white transition-colors text-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mode Indicator Banner with Toggle */}
      <div
        className={`border-b ${
          trialMode
            ? "bg-green-900 border-green-700"
            : "bg-blue-900 border-blue-700"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle
                className={`w-5 h-5 ${
                  trialMode ? "text-green-200" : "text-blue-200"
                }`}
              />
              <div>
                <h3
                  className={`font-semibold ${
                    trialMode ? "text-green-200" : "text-blue-200"
                  }`}
                >
                  {trialMode
                    ? "🎁 Free Trial Mode Active"
                    : "💳 Paid Subscription Mode"}
                </h3>
                <p
                  className={`text-sm ${
                    trialMode ? "text-green-300" : "text-blue-300"
                  }`}
                >
                  {trialMode
                    ? `New coaches get ${getTrialDuration()}-month free trial (no upfront payment)`
                    : `New coaches pay £${getSubscriptionPrice()} upfront before activation`}
                </p>
              </div>
            </div>

            {/* Mode Toggle Button */}
            <button
              onClick={handleToggleMode}
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                trialMode
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : "bg-green-600 hover:bg-green-700 text-white"
              }`}
            >
              {trialMode ? "Switch to Paid Mode" : "Switch to Trial Mode"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {showActiveCoaches ? (
          /* Active Coaches View */
          loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex items-center gap-3 text-white">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xl">Loading active coaches...</span>
              </div>
            </div>
          ) : activeCoaches.length === 0 ? (
            <div className="bg-slate-800 rounded-xl border border-slate-700 p-12 text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">
                No Active Coaches
              </h2>
            </div>
          ) : (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white">
                  Active Coaches ({activeCoaches.length})
                </h2>
                <p className="text-slate-400 text-sm">
                  Manage active coach subscriptions
                </p>
              </div>

              <div className="space-y-4">
                {activeCoaches.map((coach) => (
                  <div
                    key={coach.id}
                    className="bg-slate-800 rounded-xl border border-slate-700 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold">
                          {coach.avatar ||
                            coach.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            {coach.name}
                          </h3>
                          <p className="text-slate-400 text-sm">
                            {coach.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-sm text-slate-400">
                            Subscription
                          </div>
                          <div
                            className={`text-sm font-semibold ${
                              coach.subscriptionStatus === "trial"
                                ? "text-green-400"
                                : coach.hasPaidSubscription
                                ? "text-blue-400"
                                : "text-red-400"
                            }`}
                          >
                            {coach.subscriptionStatus === "trial"
                              ? "🎁 Free Trial"
                              : coach.hasPaidSubscription
                              ? "✓ Paid"
                              : "⚠ Pending Payment"}
                          </div>
                        </div>
                        {coach.subscriptionStatus !== "trial" &&
                          !coach.hasPaidSubscription && (
                            <button
                              onClick={() =>
                                handleGrantTrial(coach.id, coach.name)
                              }
                              disabled={fixingTrialId === coach.id}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                              {fixingTrialId === coach.id ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Granting...
                                </>
                              ) : (
                                <>Grant {getTrialDuration()}-mo Trial</>
                              )}
                            </button>
                          )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex items-center gap-3 text-white">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xl">Loading pending coaches...</span>
            </div>
          </div>
        ) : coaches.length === 0 ? (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-12 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">
              No Pending Applications
            </h2>
            <p className="text-slate-400">
              All coach applications have been processed
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-white">
                Pending Applications ({coaches.length})
              </h2>
              <p className="text-slate-400 text-sm">
                Review and approve coach applications below
              </p>
            </div>

            <div className="space-y-6">
              {coaches.map((coach) => (
                <div
                  key={coach.id}
                  className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden"
                >
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white text-xl font-bold">
                          {coach.avatar ||
                            coach.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white">
                            {coach.name}
                          </h3>
                          <div className="flex items-center gap-2 text-slate-400 text-sm mt-1">
                            <MapPin className="w-4 h-4" />
                            {coach.location}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-slate-400">Applied</div>
                        <div className="text-white font-semibold">
                          {new Date(coach.createdAt).toLocaleDateString(
                            "en-GB"
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Contact Info */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Mail className="w-4 h-4 text-slate-500" />
                        <span className="text-sm">{coach.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Phone className="w-4 h-4 text-slate-500" />
                        <span className="text-sm">{coach.phone}</span>
                      </div>
                    </div>

                    {/* Bio */}
                    <div className="mb-6">
                      <h4 className="text-sm font-semibold text-slate-400 mb-2">
                        Bio
                      </h4>
                      <p className="text-white text-sm leading-relaxed">
                        {coach.bio}
                      </p>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-6 mb-6">
                      {/* Experience */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2">
                          Experience
                        </h4>
                        <p className="text-white text-sm">{coach.experience}</p>
                      </div>

                      {/* Response Time */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2 flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Response Time
                        </h4>
                        <p className="text-white text-sm">
                          {coach.responseTime}
                        </p>
                      </div>

                      {/* Specialties */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2">
                          Specialties
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {coach.specialties.map((specialty, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-purple-900 text-purple-200 rounded-full text-xs font-medium"
                            >
                              {specialty}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Credentials */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2 flex items-center gap-1">
                          <Award className="w-4 h-4" />
                          Credentials
                        </h4>
                        <ul className="space-y-1">
                          {coach.credentials.map((cred, idx) => (
                            <li key={idx} className="text-white text-sm">
                              • {cred}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Price */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2 flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          Review Price
                        </h4>
                        <p className="text-white text-lg font-bold">
                          £{coach.price}
                        </p>
                        <p className="text-slate-400 text-xs">
                          (Coach earns £{(coach.price * 0.9).toFixed(2)})
                        </p>
                      </div>

                      {/* Stripe Status */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2">
                          Stripe Connect
                        </h4>
                        <div className="flex items-center gap-2">
                          <div
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                              coach.stripeAccountComplete
                                ? "bg-green-900 text-green-200"
                                : "bg-yellow-900 text-yellow-200"
                            }`}
                          >
                            {coach.stripeAccountComplete ? (
                              <>
                                <CheckCircle className="w-3 h-3" />
                                Connected
                              </>
                            ) : (
                              <>
                                <AlertCircle className="w-3 h-3" />
                                Incomplete
                              </>
                            )}
                          </div>
                          {!coach.stripeAccountComplete && (
                            <button
                              onClick={() => refreshStripeStatus(coach.id)}
                              disabled={refreshingStripeId === coach.id}
                              className="text-xs text-blue-400 hover:text-blue-300 disabled:text-slate-500 disabled:cursor-not-allowed"
                            >
                              {refreshingStripeId === coach.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                "Refresh"
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Subscription Status (PAID mode only) */}
                    {!trialMode && (
                      <div className="mb-6 p-4 bg-slate-700 rounded-lg">
                        <h4 className="text-sm font-semibold text-slate-400 mb-2">
                          Subscription Payment
                        </h4>
                        <div
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                            coach.stripeSubscriptionId
                              ? "bg-green-900 text-green-200"
                              : "bg-red-900 text-red-200"
                          }`}
                        >
                          {coach.stripeSubscriptionId ? (
                            <>
                              <CheckCircle className="w-3 h-3" />
                              Paid (£{getSubscriptionPrice()})
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" />
                              Not Paid
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-6 border-t border-slate-700">
                      <button
                        onClick={() => approveCoach(coach)}
                        disabled={
                          processingId === coach.id ||
                          !coach.stripeAccountComplete
                        }
                        className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                          processingId === coach.id
                            ? "bg-slate-700 text-slate-500 cursor-not-allowed"
                            : !coach.stripeAccountComplete
                            ? "bg-slate-700 text-slate-500 cursor-not-allowed"
                            : "bg-green-600 hover:bg-green-700 text-white"
                        }`}
                      >
                        {processingId === coach.id ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-5 h-5" />
                            Approve
                            {trialMode &&
                              ` (Grant ${getTrialDuration()}-mo Trial)`}
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => rejectCoach(coach)}
                        disabled={processingId === coach.id}
                        className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                          processingId === coach.id
                            ? "bg-slate-700 text-slate-500 cursor-not-allowed"
                            : "bg-red-600 hover:bg-red-700 text-white"
                        }`}
                      >
                        <XCircle className="w-5 h-5" />
                        Reject
                      </button>
                    </div>

                    {/* Warnings */}
                    {!coach.stripeAccountComplete && (
                      <div className="mt-4 p-3 bg-yellow-900 border border-yellow-700 rounded-lg">
                        <p className="text-yellow-200 text-sm flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" />
                          Stripe Connect must be completed before approval
                        </p>
                      </div>
                    )}
                    {!trialMode && !coach.stripeSubscriptionId && (
                      <div className="mt-4 p-3 bg-blue-900 border border-blue-700 rounded-lg">
                        <p className="text-blue-200 text-sm flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" />
                          ℹ️ Coach will pay £{getSubscriptionPrice()}{" "}
                          subscription after approval
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

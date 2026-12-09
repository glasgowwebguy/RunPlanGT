import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  DollarSign,
  User,
  Settings,
  LogOut,
  Loader2,
} from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
// @ts-ignore - JavaScript file without types
import { coachDb as db } from "../../config/firebase-coach";
import { authService } from "../../services/authService";
import ReviewsTab from "./ReviewsTab";
import EarningsTab from "./EarningsTab";
import ProfileTab from "./ProfileTab";
import SettingsTab from "./SettingsTab";
import { isTrialMode, getTrialDuration } from "../../config/subscriptionConfig";
import { getApiUrl } from "../../utils/apiConfig";

type TabType = "reviews" | "earnings" | "profile" | "settings";

export default function CoachDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>("reviews");
  const [coachData, setCoachData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [monthlyEarnings, setMonthlyEarnings] = useState(0);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user) {
      navigate("/coach/login");
      return;
    }

    console.log("🔐 Setting up real-time listener for coach:", user.uid);

    // Set up real-time Firestore listener
    const coachDocRef = doc(db, "coaches", user.uid);

    const unsubscribe = onSnapshot(
      coachDocRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data: any = {
            id: docSnapshot.id,
            ...docSnapshot.data(),
          };
          console.log("🔄 Real-time update - Coach data:", data);
          console.log("📊 Subscription Status:", data.subscriptionStatus);
          console.log("📅 Trial End Date:", data.trialEndDate);

          setCoachData(data);
          setLoading(false);
        } else {
          console.error("❌ Coach document not found");
          setCoachData(null);
          setLoading(false);
        }
      },
      (error) => {
        console.error("❌ Error in real-time listener:", error);
        setLoading(false);
      }
    );

    // Cleanup listener on unmount
    return () => {
      console.log("🧹 Cleaning up real-time listener");
      unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    if (coachData) {
      loadMonthlyEarnings();
    }
  }, [coachData]);

  useEffect(() => {
    // Check for payment success in URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'success') {
      setShowPaymentSuccess(true);

      // Remove payment parameter from URL
      window.history.replaceState({}, '', '/coach/dashboard');

      // Auto-hide after 10 seconds
      const timer = setTimeout(() => {
        setShowPaymentSuccess(false);
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, []);

  const loadMonthlyEarnings = async () => {
    try {
      const response = await fetch(
        getApiUrl(`/api/coach/reviews?coachId=${coachData.id}`)
      );

      if (!response.ok) return;

      const reviews = await response.json();

      // Calculate this month's earnings from completed reviews
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const thisMonthEarnings = reviews
        .filter((r: any) => {
          if (r.status !== "completed" || !r.submittedAt) return false;
          const submittedDate = new Date(r.submittedAt);
          return submittedDate >= firstDayOfMonth;
        })
        .reduce((sum: number, r: any) => sum + r.price * 0.9, 0);

      setMonthlyEarnings(thisMonthEarnings);
    } catch (error) {
      console.error("Error loading earnings:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      navigate("/coach/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleManageSubscription = async () => {
    try {
      if (!coachData.stripeCustomerId) {
        alert("No customer ID found. Please contact support.");
        return;
      }

      console.log("🔐 Opening Stripe Customer Portal for:", coachData.stripeCustomerId);

      // Call backend to create portal session
      const response = await fetch(
        getApiUrl("/api/coach/create-portal-session"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerId: coachData.stripeCustomerId,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to open subscription portal");
      }

      const data = await response.json();
      console.log("✅ Portal session created, redirecting...");

      // Redirect to Stripe Customer Portal
      window.location.href = data.url;
    } catch (error: any) {
      console.error("❌ Portal error:", error);
      alert(error.message || "Failed to open subscription management. Please try again.");
    }
  };

  const tabs = [
    { id: "reviews" as TabType, label: "Reviews", icon: ClipboardList },
    {
      id: "earnings" as TabType,
      label: "Earnings",
      icon: () => <span className="text-xl font-bold">£</span>,
    },
    { id: "profile" as TabType, label: "Profile", icon: User },
    { id: "settings" as TabType, label: "Settings", icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="flex items-center gap-3 text-white">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-xl">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  if (!coachData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-4">
            Profile Not Found
          </h2>
          <p className="text-slate-400 mb-6">
            Unable to load your coach profile
          </p>
          <button
            onClick={() => navigate("/coach/login")}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-lg font-semibold transition-all"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  const daysRemaining = coachData.trialEndDate
    ? Math.ceil(
        (new Date(coachData.trialEndDate).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white">Coach Dashboard</h1>

                {/* Subscription Status Badge */}
                {coachData.subscriptionStatus === "active" && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-900 text-green-300 border border-green-700">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Active
                  </span>
                )}

                {coachData.subscriptionStatus === "trial" && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-900 text-blue-300 border border-blue-700">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                    Trial
                  </span>
                )}

                {coachData.subscriptionStatus === "expired" && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-900 text-red-300 border border-red-700">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    Expired
                  </span>
                )}

                {coachData.subscriptionStatus === "pending_payment" && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-900 text-yellow-300 border border-yellow-700">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Payment Required
                  </span>
                )}
              </div>
              <p className="text-slate-400 text-sm">
                Welcome back, {coachData.name}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-slate-400">Monthly Earnings</div>
                <div className="text-2xl font-bold text-white">
                  £{monthlyEarnings.toFixed(2)}
                </div>
              </div>
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold">
                {coachData.avatar ||
                  coachData.name
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")}
              </div>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-white transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Payment Success Banner */}
      {showPaymentSuccess && (
        <div className="bg-green-900 border-b border-green-700 animate-fade-in">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center flex-1">
                <span className="flex p-2 rounded-lg bg-green-800">
                  <svg
                    className="h-6 w-6 text-green-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                <div className="ml-3 flex-1">
                  <p className="text-green-300 font-bold text-lg">
                    Payment Successful!
                  </p>
                  <p className="text-green-200 text-sm mt-1">
                    Your subscription has been {coachData?.subscriptionStatus === 'expired' ? 'renewed' : 'activated'} successfully.
                    You'll now receive review requests and appear in the coach directory.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPaymentSuccess(false)}
                className="ml-4 text-green-300 hover:text-green-200"
                aria-label="Dismiss"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pending Approval Banner */}
      {coachData.status === "pending" && (
        <div className="bg-yellow-900 border-b border-yellow-700">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-yellow-700 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-yellow-200 animate-spin" />
              </div>
              <div>
                <h3 className="text-yellow-200 font-semibold mb-1">
                  ⏳ Pending Admin Approval
                </h3>
                <p className="text-yellow-300 text-sm">
                  Your account is under review. You'll be notified once
                  approved. Payment will be required after approval.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expired Subscription Banner */}
      {coachData.subscriptionStatus === "expired" && (
        <div className="bg-red-900 border-b border-red-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between flex-wrap">
              <div className="flex items-center flex-1">
                <span className="flex p-2 rounded-lg bg-red-800">
                  <svg
                    className="h-6 w-6 text-red-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                <div className="ml-3 flex-1">
                  <p className="text-red-300 font-bold text-lg">
                    ❌ Subscription Expired
                  </p>
                  <p className="text-red-200 text-sm mt-1">
                    Your subscription expired on{' '}
                    <strong>
                      {coachData.subscriptionExpiry
                        ? new Date(coachData.subscriptionExpiry).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })
                        : 'Unknown'}
                    </strong>.
                  </p>
                  <p className="text-red-200 text-sm mt-2">
                    <strong>You will not receive review requests</strong> or appear in the coach directory until you renew.
                    Renew now to continue earning coaching fees (£90 per review).
                  </p>
                </div>
              </div>
              <div className="mt-3 sm:mt-0 sm:ml-3 flex flex-col gap-2">
                <button
                  onClick={() => setActiveTab("settings")}
                  className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-500 transition-colors shadow-lg"
                >
                  Renew Subscription Now
                  <svg
                    className="ml-2 -mr-1 h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </button>
                <a
                  href="mailto:support@runplan.app"
                  className="text-center text-sm text-red-300 hover:text-red-200 underline"
                >
                  Need help? Contact support
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approved - Payment Required Banner */}
      {coachData.status === "active" &&
        !coachData.hasPaidSubscription &&
        coachData.subscriptionStatus !== "trial" && (
          <div className="bg-blue-900 border-b border-blue-700">
            <div className="max-w-7xl mx-auto px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-blue-200 font-semibold mb-1">
                    ✅ Account Approved - Payment Required
                  </h3>
                  <p className="text-blue-300 text-sm">
                    Your account has been approved! Please complete your £100
                    annual subscription payment to start receiving review
                    requests.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("settings")}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-all whitespace-nowrap"
                >
                  Pay Now →
                </button>
              </div>
            </div>
          </div>
        )}

      {/* 7-Day Expiration Warning Banner */}
      {coachData.subscriptionStatus === "active" &&
        coachData.subscriptionExpiry &&
        (() => {
          const expiryDate = new Date(coachData.subscriptionExpiry);
          const now = new Date();
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

          // Show warning if expiring within 7 days
          if (daysUntilExpiry > 0 && daysUntilExpiry <= 7) {
            return (
              <div className="bg-yellow-900 border-b border-yellow-700">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
                  <div className="flex items-center justify-between flex-wrap">
                    <div className="flex items-center flex-1">
                      <span className="flex p-2 rounded-lg bg-yellow-800">
                        <svg
                          className="h-6 w-6 text-yellow-300"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                          />
                        </svg>
                      </span>
                      <div className="ml-3 flex-1">
                        <p className="text-yellow-300 font-medium">
                          ⚠️ Subscription Expiring Soon
                        </p>
                        <p className="text-yellow-200 text-sm mt-1">
                          Your subscription expires in <strong>{daysUntilExpiry} {daysUntilExpiry === 1 ? 'day' : 'days'}</strong> on{' '}
                          <strong>{expiryDate.toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })}</strong>.
                          {' '}It will automatically renew if you have a valid payment method on file.
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 sm:mt-0 sm:ml-3">
                      <button
                        onClick={handleManageSubscription}
                        className="inline-flex items-center px-4 py-2 border border-yellow-600 text-sm font-medium rounded-md text-yellow-300 bg-yellow-800 hover:bg-yellow-700 transition-colors"
                      >
                        Manage Subscription
                        <svg
                          className="ml-2 -mr-1 h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })()}

      {/* Active Subscription Banner - Enhanced */}
      {coachData.subscriptionStatus === "active" &&
        coachData.subscriptionExpiry &&
        (() => {
          const expiryDate = new Date(coachData.subscriptionExpiry);
          const now = new Date();
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

          // Only show if NOT expiring within 7 days (to avoid duplicate banners)
          if (daysUntilExpiry > 7) {
            return (
              <div className="bg-green-900 border-b border-green-700">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="flex p-2 rounded-lg bg-green-800">
                        <svg
                          className="h-5 w-5 text-green-300"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </span>
                      <div className="ml-3">
                        <p className="text-green-300 text-sm font-medium">
                          ✓ Active Subscription
                        </p>
                        <p className="text-green-200 text-xs mt-1">
                          Your subscription is active until{' '}
                          <strong>
                            {expiryDate.toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric'
                            })}
                          </strong>
                          {' '}({daysUntilExpiry} days remaining)
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleManageSubscription}
                      className="text-green-300 hover:text-green-200 text-sm underline"
                    >
                      Manage
                    </button>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })()}

      {/* Free Trial Banner - Only show if approved with trial */}
      {coachData.status === "active" &&
        coachData.subscriptionStatus === "trial" &&
        !coachData.hasPaidSubscription &&
        daysRemaining > 0 && (
          <div className="bg-purple-900 border-b border-purple-700">
            <div className="max-w-7xl mx-auto px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-purple-200 font-semibold mb-1">
                    🎁 {getTrialDuration()}-Month Free Trial Active
                  </h3>
                  <p className="text-purple-300 text-sm">
                    Your trial ends on{" "}
                    {new Date(coachData.trialEndDate).toLocaleDateString(
                      "en-GB",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )}{" "}
                    ({daysRemaining} days remaining)
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="flex border-b border-slate-700">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 font-semibold transition-all ${
                    activeTab === tab.id
                      ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white"
                      : "text-slate-400 hover:text-white hover:bg-slate-750"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === "reviews" && (
              <ReviewsTab coachData={coachData} onRefresh={() => {}} />
            )}
            {activeTab === "earnings" && <EarningsTab coachData={coachData} />}
            {activeTab === "profile" && (
              <ProfileTab coachData={coachData} onUpdate={() => {}} />
            )}
            {activeTab === "settings" && (
              <SettingsTab coachData={coachData} onUpdate={() => {}} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

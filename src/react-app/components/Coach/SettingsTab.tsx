import { useState } from "react";
import { CreditCard, Calendar, Bell, Loader2 } from "lucide-react";
import {
  isTrialMode,
  getTrialDuration,
  getSubscriptionPrice,
} from "../../config/subscriptionConfig";
import { getApiUrl } from "../../utils/apiConfig";

interface SettingsTabProps {
  coachData: any;
  onUpdate: () => void;
}

export default function SettingsTab({ coachData, onUpdate }: SettingsTabProps) {
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Handle Firestore Timestamp or ISO string
  const trialEndDate = coachData.trialEndDate
    ? coachData.trialEndDate.toDate
      ? coachData.trialEndDate.toDate() // Firestore Timestamp
      : new Date(coachData.trialEndDate) // ISO string or Date
    : null;

  const trialStartDate = coachData.trialStartDate
    ? coachData.trialStartDate.toDate
      ? coachData.trialStartDate.toDate() // Firestore Timestamp
      : new Date(coachData.trialStartDate) // ISO string or Date
    : null;

  const daysRemaining = trialEndDate
    ? Math.ceil((trialEndDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : 0;

  console.log("🔍 Trial Debug:", {
    subscriptionStatus: coachData.subscriptionStatus,
    trialEndDate,
    trialStartDate,
    daysRemaining,
    rawTrialEndDate: coachData.trialEndDate,
  });

  const handleSubscriptionPayment = async () => {
    try {
      setPaymentLoading(true);
      setPaymentError(null);

      // Determine if this is a renewal or initial payment
      const isRenewal = coachData.subscriptionStatus === "expired";

      console.log("🔐 Starting subscription payment for coach:", coachData.id, isRenewal ? "(Renewal)" : "(Initial)");

      // Call backend to create Stripe Checkout session
      const response = await fetch(
        getApiUrl("/api/coach/create-subscription-checkout"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            coachId: coachData.id,
            coachEmail: coachData.email,
            isRenewal: isRenewal, // Add renewal flag
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create checkout session");
      }

      const data = await response.json();
      console.log("✅ Checkout session created:", data.sessionId);

      // Redirect to Stripe Checkout
      window.location.href = data.url;
    } catch (error: any) {
      console.error("❌ Payment error:", error);
      setPaymentError(
        error.message || "Failed to start payment process. Please try again."
      );
      setPaymentLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    try {
      setPaymentLoading(true);
      setPaymentError(null);

      console.log("🔐 Opening Stripe Customer Portal for:", coachData.stripeCustomerId);

      if (!coachData.stripeCustomerId) {
        throw new Error("No customer ID found. Please contact support.");
      }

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
      setPaymentError(
        error.message || "Failed to open subscription management. Please try again."
      );
      setPaymentLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Stripe Account */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <CreditCard className="w-5 h-5 text-purple-400" />
          <h3 className="text-xl font-bold text-white">Stripe Account</h3>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Status</span>
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                coachData.stripeAccountComplete
                  ? "bg-green-900 text-green-300"
                  : "bg-yellow-900 text-yellow-300"
              }`}
            >
              {coachData.stripeAccountComplete ? "✓ Connected" : "⚠ Pending"}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Account ID</span>
            <span className="text-white font-mono text-sm">
              {coachData.stripeAccountId || "N/A"}
            </span>
          </div>
          {!coachData.stripeAccountComplete && (
            <p className="text-slate-500 text-sm mt-4">
              Complete your Stripe Connect onboarding to start receiving
              payments
            </p>
          )}
        </div>
      </div>

      {/* Subscription Status */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <Calendar className="w-5 h-5 text-blue-400" />
          <h3 className="text-xl font-bold text-white">Subscription</h3>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 font-semibold">Status</span>
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                coachData.hasPaidSubscription &&
                coachData.subscriptionStatus === "active"
                  ? "bg-blue-900 text-blue-300"
                  : coachData.subscriptionStatus === "trial"
                  ? "bg-green-900 text-green-300"
                  : coachData.subscriptionStatus === "pending_payment"
                  ? "bg-yellow-900 text-yellow-300"
                  : coachData.subscriptionStatus === "expired"
                  ? "bg-red-900 text-red-300"
                  : "bg-red-900 text-red-300"
              }`}
            >
              {coachData.hasPaidSubscription &&
                coachData.subscriptionStatus === "active" &&
                "✓ Paid Subscription"}
              {!coachData.hasPaidSubscription &&
                coachData.subscriptionStatus === "trial" &&
                "🎁 Free Trial Active"}
              {coachData.subscriptionStatus === "pending_payment" &&
                "⚠ Payment Required"}
              {coachData.subscriptionStatus === "expired" && "⚠ Expired"}
              {!coachData.subscriptionStatus && "N/A"}
            </span>
          </div>

          {/* Show subscription dates for paid subscription */}
          {coachData.hasPaidSubscription &&
            coachData.subscriptionStatus === "active" && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Started</span>
                  <span className="text-white font-bold">
                    {coachData.subscriptionStartDate
                      ? new Date(
                          coachData.subscriptionStartDate
                        ).toLocaleDateString("en-GB", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Expires</span>
                  <span className="text-white font-bold">
                    {coachData.subscriptionExpiry
                      ? new Date(
                          coachData.subscriptionExpiry
                        ).toLocaleDateString("en-GB", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "N/A"}
                  </span>
                </div>
              </>
            )}

          {/* Expired Subscription - Renewal Section */}
          {coachData.subscriptionStatus === "expired" && (
            <div className="bg-gray-800 rounded-lg p-6 border-2 border-red-500">
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg
                      className="h-8 w-8 text-red-400"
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
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-red-400">
                      Subscription Expired
                    </h3>
                    <p className="text-gray-300 text-sm mt-1">
                      Your subscription expired on{" "}
                      <strong className="text-red-400">
                        {coachData.subscriptionExpiry
                          ? new Date(coachData.subscriptionExpiry).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })
                          : "Unknown"}
                      </strong>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-900 text-red-300 border border-red-700">
                  Expired
                </span>
              </div>

              <div className="mt-6 bg-gray-900 rounded-lg p-4 border border-gray-700">
                <div className="flex items-start">
                  <svg
                    className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="ml-3">
                    <h4 className="text-sm font-medium text-yellow-400">What This Means:</h4>
                    <ul className="mt-2 text-sm text-gray-300 space-y-1 list-disc list-inside">
                      <li>You will <strong>not receive</strong> new review requests</li>
                      <li>You will <strong>not appear</strong> in the coach directory</li>
                      <li>You cannot earn coaching fees until you renew</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-gradient-to-r from-purple-900 to-indigo-900 rounded-lg p-6 border border-purple-700">
                <h4 className="text-white font-semibold text-lg mb-2">Renew Your Subscription</h4>
                <div className="flex items-baseline justify-between mb-4">
                  <div>
                    <span className="text-4xl font-bold text-white">£100</span>
                    <span className="text-gray-300 ml-2">/year</span>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-900 text-green-300">
                    £90 per review to you
                  </span>
                </div>

                <ul className="space-y-2 mb-6">
                  <li className="flex items-center text-gray-200 text-sm">
                    <svg className="h-5 w-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Receive personalized training plan reviews
                  </li>
                  <li className="flex items-center text-gray-200 text-sm">
                    <svg className="h-5 w-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Earn £90 per review (£10 platform fee)
                  </li>
                  <li className="flex items-center text-gray-200 text-sm">
                    <svg className="h-5 w-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Feature in the verified coach directory
                  </li>
                  <li className="flex items-center text-gray-200 text-sm">
                    <svg className="h-5 w-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Build your coaching portfolio and reputation
                  </li>
                </ul>

                <button
                  onClick={handleSubscriptionPayment}
                  disabled={paymentLoading}
                  className="w-full bg-white text-purple-900 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {paymentLoading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-purple-900" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      Renew Subscription - £100/year
                      <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </>
                  )}
                </button>

                <p className="text-center text-gray-400 text-xs mt-4">
                  Secure payment via Stripe. Your subscription will be active immediately.
                </p>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-400">
                <svg className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Questions? Email <a href="mailto:support@runplan.app" className="text-purple-400 hover:text-purple-300 underline">support@runplan.app</a></span>
              </div>
            </div>
          )}

          {/* PAYMENT REQUIRED - Show if coach needs to pay */}
          {!coachData.hasPaidSubscription &&
            coachData.subscriptionStatus !== "trial" &&
            coachData.status !== "pending" && (
              <div className="mt-4 p-4 bg-red-900 border border-red-700 rounded-lg">
                <h4 className="text-red-200 font-semibold mb-2">
                  💳 Subscription Payment Required
                </h4>
                <p className="text-red-300 text-sm mb-4">
                  Your subscription requires payment of £
                  {getSubscriptionPrice()} to activate your coach account and
                  start receiving review requests.
                </p>

                {paymentError && (
                  <div className="mb-4 p-3 bg-red-800 border border-red-600 rounded-lg">
                    <p className="text-red-200 text-sm">{paymentError}</p>
                  </div>
                )}

                <button
                  onClick={handleSubscriptionPayment}
                  disabled={paymentLoading || coachData.status === "pending"}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
                >
                  {coachData.status === "pending" ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Pending Admin Approval</span>
                    </>
                  ) : paymentLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        Subscribe Now - £{getSubscriptionPrice()}/year
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

          {/* PAID SUBSCRIPTION - Show if coach has paid */}
          {coachData.hasPaidSubscription &&
            coachData.subscriptionStatus === "active" && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Renewal Date</span>
                  <span className="text-white">
                    {coachData.subscriptionExpiry
                      ? new Date(
                          coachData.subscriptionExpiry
                        ).toLocaleDateString("en-GB")
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Annual Fee</span>
                  <span className="text-white font-bold">
                    £{getSubscriptionPrice()}/year
                  </span>
                </div>
                <div className="mt-4 p-4 bg-green-900 border border-green-700 rounded-lg">
                  <p className="text-green-200 text-sm">
                    ✓ Your subscription is active and will auto-renew on{" "}
                    {coachData.subscriptionExpiry
                      ? new Date(
                          coachData.subscriptionExpiry
                        ).toLocaleDateString("en-GB")
                      : "the renewal date"}
                    .
                  </p>
                </div>

                {/* Manage Subscription Button */}
                <div className="mt-4">
                  <button
                    onClick={handleManageSubscription}
                    disabled={paymentLoading}
                    className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 border border-slate-600"
                  >
                    {paymentLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-5 h-5" />
                        <span>Manage Subscription</span>
                      </>
                    )}
                  </button>
                  <p className="text-slate-400 text-xs text-center mt-2">
                    Cancel, update payment method, or view billing history
                  </p>
                </div>
              </>
            )}

          {/* TRIAL EXPIRED - Show if trial ended */}
          {!coachData.hasPaidSubscription &&
            coachData.subscriptionStatus === "trial" &&
            daysRemaining <= 0 && (
              <div className="mt-4 p-4 bg-red-900 border border-red-700 rounded-lg">
                <h4 className="text-red-200 font-semibold mb-2">
                  💳 Trial Expired - Payment Required
                </h4>
                <p className="text-red-300 text-sm mb-4">
                  Your free trial has ended. Pay £{getSubscriptionPrice()} to
                  continue accessing the platform.
                </p>

                {paymentError && (
                  <div className="mb-4 p-3 bg-red-800 border border-red-600 rounded-lg">
                    <p className="text-red-200 text-sm">{paymentError}</p>
                  </div>
                )}

                <button
                  onClick={handleSubscriptionPayment}
                  disabled={paymentLoading}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
                >
                  {paymentLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        Subscribe Now - £{getSubscriptionPrice()}/year
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

          {/* FREE TRIAL - Active Trial (not paid yet) */}
          {coachData.subscriptionStatus === "trial" && daysRemaining > 0 && (
            <>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold">
                  Trial Started
                </span>
                <span className="text-white font-bold">
                  {trialStartDate
                    ? trialStartDate.toLocaleDateString("en-GB", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold">Trial Ends</span>
                <span className="text-white font-bold">
                  {trialEndDate
                    ? trialEndDate.toLocaleDateString("en-GB", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold">
                  Days Remaining
                </span>
                <span className="text-white font-bold text-lg">
                  {daysRemaining} days
                </span>
              </div>
              <div className="mt-4 p-4 bg-green-900 border border-green-700 rounded-lg">
                <p className="text-green-200 text-sm font-medium">
                  ✅ Your {getTrialDuration()}-month free trial is active. After
                  it ends, it's just £{getSubscriptionPrice()}/year to continue.
                  You'll be notified 7 days before your trial expires.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <Bell className="w-5 h-5 text-yellow-400" />
          <h3 className="text-xl font-bold text-white">Email Notifications</h3>
        </div>
        <div className="space-y-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-purple-600 focus:ring-purple-500"
            />
            <div className="flex-1">
              <p className="text-white font-medium">New Review Requests</p>
              <p className="text-slate-400 text-sm">
                Get notified when a runner requests your review
              </p>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-purple-600 focus:ring-purple-500"
            />
            <div className="flex-1">
              <p className="text-white font-medium">Payment Confirmations</p>
              <p className="text-slate-400 text-sm">
                Receive notifications when payments are processed
              </p>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-purple-600 focus:ring-purple-500"
            />
            <div className="flex-1">
              <p className="text-white font-medium">Subscription Reminders</p>
              <p className="text-slate-400 text-sm">
                Get reminders before your subscription renews
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Account Actions */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
        <h3 className="text-xl font-bold text-white mb-4">Account Actions</h3>
        <div className="space-y-3">
          <button className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-all text-left px-4">
            Change Password
          </button>
          <button className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-all text-left px-4">
            Update Email Address
          </button>
        </div>
      </div>
    </div>
  );
}

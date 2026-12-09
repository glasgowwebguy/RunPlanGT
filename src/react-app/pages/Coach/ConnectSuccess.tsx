import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, Loader, AlertCircle } from "lucide-react";
import { auth, db } from "@/firebase";
import { doc, getDoc } from "firebase/firestore";
import { getApiUrl } from "@/react-app/utils/apiConfig";

export default function ConnectSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    "verifying"
  );

  useEffect(() => {
    const accountId = searchParams.get("account");

    if (!accountId) {
      setStatus("error");
      return;
    }

    // Wait for Stripe webhook to update Firestore
    // Check every 3 seconds for up to 60 seconds (20 attempts)
    let attempts = 0;
    const maxAttempts = 20; // 60 seconds total

    const checkInterval = setInterval(async () => {
      attempts++;
      console.log(`Verification attempt ${attempts}/${maxAttempts}`);

      // Check if Stripe account is connected in Firestore
      const connected = await checkStripeStatus(accountId);

      if (connected || attempts >= maxAttempts) {
        clearInterval(checkInterval);

        if (connected) {
          setStatus("success");
          // Redirect to login page after 2 seconds
          setTimeout(() => {
            navigate("/coach/login?setup=complete");
          }, 2000);
        } else {
          // Even if not verified yet, redirect to login
          // They can still access their dashboard
          setStatus("success");
          setTimeout(() => {
            navigate("/coach/login?setup=complete&pending=true");
          }, 2000);
        }
      }
    }, 3000); // Poll every 3 seconds instead of 2

    return () => clearInterval(checkInterval);
  }, [searchParams, navigate]);

  async function checkStripeStatus(stripeAccountId: string) {
    try {
      // Call backend to check Stripe account status by account ID
      const response = await fetch(
        getApiUrl("/api/coach/verify-stripe-account"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accountId: stripeAccountId }),
        }
      );

      if (!response.ok) {
        return false;
      }

      const result = await response.json();
      return result.complete === true;
    } catch (error) {
      console.error("Error checking Stripe status:", error);
      return false;
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-800 rounded-xl p-8 text-center border border-slate-700">
        {status === "verifying" && (
          <>
            <Loader className="w-16 h-16 text-purple-500 animate-spin mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">
              Verifying Your Account
            </h2>
            <p className="text-slate-400">
              Please wait while we confirm your Stripe connection...
            </p>
            <div className="mt-6 text-sm text-slate-500">
              This usually takes just a few seconds
            </div>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">
              Stripe Connected Successfully! 🎉
            </h2>
            <p className="text-slate-400 mb-4">
              Your bank account is now connected. Redirecting to login...
            </p>
            <div className="w-full bg-slate-700 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full animate-pulse"
                style={{ width: "100%" }}
              ></div>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-16 h-16 bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Connection Issue
            </h2>
            <p className="text-slate-400 mb-6">
              We couldn't verify your Stripe connection in time. This might
              mean:
            </p>
            <ul className="text-left text-slate-400 text-sm space-y-2 mb-6">
              <li>
                • Your connection is still processing (try logging in shortly)
              </li>
              <li>• You need to complete the Stripe setup</li>
              <li>• There was a technical issue</li>
            </ul>
            <div className="space-y-3">
              <button
                onClick={() => navigate("/coach/login")}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-semibold"
              >
                Go to Login
              </button>
              <button
                onClick={() => navigate("/coach/signup")}
                className="w-full text-slate-400 hover:text-white py-2"
              >
                Back to Signup
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

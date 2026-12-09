import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { getApiUrl } from "@/react-app/utils/apiConfig";

export default function StripeReturn() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );

  useEffect(() => {
    const verifyStripeOnboarding = async () => {
      const accountId = searchParams.get("account");

      if (!accountId) {
        setStatus("error");
        return;
      }

      try {
        // Verify the Stripe account with the backend
        const response = await fetch(
          getApiUrl("/api/coach/verify-stripe-account"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accountId }),
          }
        );

        if (response.ok) {
          setStatus("success");
        } else {
          setStatus("error");
        }
      } catch (error) {
        console.error("Error verifying Stripe account:", error);
        setStatus("error");
      }
    };

    verifyStripeOnboarding();
  }, [searchParams]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-12 text-center">
          <Loader2 className="w-16 h-16 text-purple-500 animate-spin mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">
            Verifying Your Account...
          </h2>
          <p className="text-slate-400">
            Please wait while we complete your setup
          </p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-8 text-center">
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">
              Setup Incomplete
            </h2>
            <p className="text-slate-300 mb-6">
              There was an issue completing your Stripe Connect setup. Please
              try again or contact support.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => navigate("/coach/dashboard")}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-semibold"
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => navigate("/")}
                className="w-full text-slate-400 hover:text-white"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-8 text-center">
          <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">
            Setup Complete! 🎉
          </h2>
          <p className="text-slate-300 mb-6">
            Your Stripe Connect account has been successfully set up. Your
            application is now complete and pending admin approval.
          </p>
          <div className="bg-blue-900 border border-blue-700 rounded-lg p-4 mb-6">
            <p className="text-blue-200 font-semibold mb-2">What's Next?</p>
            <ul className="text-blue-300 text-sm space-y-2 text-left">
              <li>✓ Your application will be reviewed within 48 hours</li>
              <li>✓ You'll receive an email notification once approved</li>
              <li>✓ Then you can start receiving review requests</li>
            </ul>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => navigate("/coach/login")}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-semibold"
            >
              Go to Login
            </button>
            <button
              onClick={() => navigate("/")}
              className="w-full text-slate-400 hover:text-white"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

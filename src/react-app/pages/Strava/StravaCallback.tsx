import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { auth } from "@/firebase";
import { Activity, CheckCircle, XCircle, Loader } from "lucide-react";
import { getApiBaseUrl } from "../../utils/apiConfig";

// Worker URL comes from VITE_WORKER_URL (see src/react-app/utils/apiConfig.ts)
const WORKER_URL = getApiBaseUrl();

export default function StravaCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [message, setMessage] = useState("Connecting to Strava...");

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      const code = searchParams.get("code");
      const state = searchParams.get("state");
      const error = searchParams.get("error");

      console.log("[Strava Callback] Code:", code ? "Present" : "Missing");
      console.log("[Strava Callback] State:", state ? "Present" : "Missing");
      console.log("[Strava Callback] Error:", error);

      if (error) {
        setStatus("error");
        setMessage(
          `Strava authorization failed: ${
            searchParams.get("error_description") || error
          }`
        );
        return;
      }

      if (!code || !state) {
        setStatus("error");
        setMessage("Missing authorization code or state");
        return;
      }

      // The worker's /api/strava/callback endpoint already handled the token exchange
      // and saved the connection to Firestore before redirecting here.
      // We just need to show success and redirect back to the plan.

      console.log(
        "[Strava Callback] Token exchange already completed by worker"
      );

      setStatus("success");
      setMessage("Successfully connected to Strava!");

      // Redirect to training plan page after 2 seconds
      setTimeout(() => {
        navigate("/plan");
      }, 2000);
    } catch (error: any) {
      console.error("Strava callback error:", error);
      setStatus("error");
      setMessage(error.message || "An unexpected error occurred");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="flex flex-col items-center text-center">
          {status === "loading" && (
            <>
              <div className="relative mb-6">
                <Activity size={64} className="text-[#FC4C02] animate-pulse" />
                <Loader
                  size={24}
                  className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-spin text-gray-600"
                />
              </div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                Connecting to Strava
              </h1>
              <p className="text-gray-600">{message}</p>
            </>
          )}

          {status === "success" && (
            <>
              <div className="bg-green-100 rounded-full p-4 mb-6">
                <CheckCircle size={64} className="text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                Success!
              </h1>
              <p className="text-gray-600 mb-4">{message}</p>
              <p className="text-sm text-gray-500">
                Redirecting to your training plan...
              </p>
            </>
          )}

          {status === "error" && (
            <>
              <div className="bg-red-100 rounded-full p-4 mb-6">
                <XCircle size={64} className="text-red-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                Connection Failed
              </h1>
              <p className="text-gray-600 mb-6">{message}</p>
              <button
                onClick={() => navigate("/plan")}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:opacity-90 transition"
              >
                Return to Training Plan
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

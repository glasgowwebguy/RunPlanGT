import React, { useState, useEffect } from "react";
import { auth } from "@/firebase";
import { signInAnonymously } from "firebase/auth";
import { Activity } from "lucide-react";
import { getApiBaseUrl } from "../../utils/apiConfig";

// Worker URL comes from VITE_WORKER_URL (see src/react-app/utils/apiConfig.ts)
const WORKER_URL = getApiBaseUrl();

interface StravaConnectionButtonProps {
  onConnectionChange?: (connected: boolean) => void;
}

// Generate or retrieve stable anonymous user ID
const getOrCreateUserId = async (): Promise<string> => {
  // Check if user is already signed in
  if (auth.currentUser) {
    return auth.currentUser.uid;
  }

  // Sign in anonymously to get a stable Firebase UID
  try {
    const userCredential = await signInAnonymously(auth);
    return userCredential.user.uid;
  } catch (error) {
    console.error("Error signing in anonymously:", error);
    // Fallback: generate local ID
    let localId = localStorage.getItem("runplan_userId");
    if (!localId) {
      localId = `local_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      localStorage.setItem("runplan_userId", localId);
    }
    return localId;
  }
};

export default function StravaConnectionButton({
  onConnectionChange,
}: StravaConnectionButtonProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [athleteId, setAthleteId] = useState<number | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    initializeAndCheck();
  }, []);

  const initializeAndCheck = async () => {
    const uid = await getOrCreateUserId();
    setUserId(uid);
    await checkConnection(uid);
  };

  const checkConnection = async (uid: string) => {
    try {
      const response = await fetch(
        `${WORKER_URL}/api/strava/status?userId=${uid}`
      );
      const data = await response.json();

      setIsConnected(data.connected);
      setAthleteId(data.athleteId || null);

      if (onConnectionChange) {
        onConnectionChange(data.connected);
      }
    } catch (error) {
      console.error("Error checking Strava connection:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!userId) {
      alert("Initializing... please try again in a moment");
      return;
    }

    // Redirect to Strava OAuth
    window.location.href = `${WORKER_URL}/api/strava/auth?userId=${userId}`;
  };

  const handleDisconnect = async () => {
    if (!confirm("Are you sure you want to disconnect Strava?")) {
      return;
    }

    try {
      if (!userId) return;

      setIsLoading(true);
      const response = await fetch(`${WORKER_URL}/api/strava/disconnect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (response.ok) {
        setIsConnected(false);
        setAthleteId(null);

        if (onConnectionChange) {
          onConnectionChange(false);
        }

        alert("Strava disconnected successfully");
      }
    } catch (error) {
      console.error("Error disconnecting Strava:", error);
      alert("Failed to disconnect Strava");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <button
        disabled
        className="flex items-center gap-2 px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed"
      >
        <Activity size={20} />
        <span>Checking connection...</span>
      </button>
    );
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg">
          <Activity size={20} className="text-green-600" />
          <span className="font-medium">Strava Connected</span>
          {athleteId && (
            <span className="text-xs text-green-600">ID: {athleteId}</span>
          )}
        </div>
        <button
          onClick={handleDisconnect}
          className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleConnect}
      className="transition-opacity hover:opacity-80 cursor-pointer border-0 bg-transparent p-0"
      style={{ outline: 'none' }}
    >
      <img
        src="/img/btn_strava_connect_with_orange_x2.png"
        alt="Connect with Strava"
        className="h-12"
      />
    </button>
  );
}

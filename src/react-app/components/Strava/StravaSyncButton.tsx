import React, { useState } from "react";
import { auth } from "@/firebase";
import { RefreshCw, CheckCircle, XCircle } from "lucide-react";
import { getApiBaseUrl } from "../../utils/apiConfig";

// Worker URL comes from VITE_WORKER_URL (see src/react-app/utils/apiConfig.ts)
const WORKER_URL = getApiBaseUrl();

interface StravaSyncButtonProps {
  weekStart: string; // ISO date string
  weekEnd: string; // ISO date string
  onSyncComplete?: (activities: any[]) => void;
  className?: string;
}

export default function StravaSyncButton({
  weekStart,
  weekEnd,
  onSyncComplete,
  className = "",
}: StravaSyncButtonProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<
    "idle" | "success" | "error" | null
  >(null);
  const [message, setMessage] = useState("");

  const handleSync = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setMessage("Please sign in to sync activities");
        setSyncStatus("error");
        return;
      }

      setIsSyncing(true);
      setSyncStatus(null);
      setMessage("");

      const response = await fetch(`${WORKER_URL}/api/strava/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          weekStart,
          weekEnd,
        }),
      });

      const data = await response.json();

      if (response.ok && data.activities) {
        setSyncStatus("success");
        setMessage(`Synced ${data.activities.length} activities`);

        if (onSyncComplete) {
          onSyncComplete(data.activities);
        }

        // Clear success message after 3 seconds
        setTimeout(() => {
          setSyncStatus(null);
          setMessage("");
        }, 3000);
      } else {
        setSyncStatus("error");
        setMessage(data.error || "Failed to sync activities");
      }
    } catch (error) {
      console.error("Sync error:", error);
      setSyncStatus("error");
      setMessage("Failed to sync activities");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        onClick={handleSync}
        disabled={isSyncing}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
          isSyncing
            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
            : "bg-[#FC4C02] hover:bg-[#E34402] text-white"
        }`}
      >
        <RefreshCw size={18} className={isSyncing ? "animate-spin" : ""} />
        <span>{isSyncing ? "Syncing..." : "Sync Strava"}</span>
      </button>

      {syncStatus === "success" && (
        <div className="flex items-center gap-1 text-green-600 text-sm">
          <CheckCircle size={16} />
          <span>{message}</span>
        </div>
      )}

      {syncStatus === "error" && (
        <div className="flex items-center gap-1 text-red-600 text-sm">
          <XCircle size={16} />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import CoachCard from "./CoachCard";
import { getApiUrl } from "@/react-app/utils/apiConfig";

export default function CoachSelectionStep({ onSelectCoach }) {
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCoaches();
  }, []);

  const fetchCoaches = async () => {
    try {
      const response = await fetch(getApiUrl("/api/coaches"));
      if (!response.ok) throw new Error("Failed to fetch coaches");
      const data = await response.json();
      setCoaches(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900 border border-red-700 rounded-lg p-4 text-red-200">
        <p>Error loading coaches: {error}</p>
        <button
          onClick={fetchCoaches}
          className="mt-2 text-sm underline hover:no-underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (coaches.length === 0) {
    return (
      <div className="bg-yellow-900 border border-yellow-700 rounded-lg p-4 text-yellow-200">
        <p>No coaches available at the moment. Please check back later.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-slate-300 mb-6">
        Choose an expert coach to review your training plan. All coaches are
        certified and experienced in marathon and ultra training.
      </p>

      <div className="grid gap-4">
        {coaches.map((coach) => (
          <CoachCard
            key={coach.id}
            coach={coach}
            onSelect={() => onSelectCoach(coach)}
          />
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { CheckCircle, X } from "lucide-react";
import { formatDistance } from "@/react-app/utils/unitConversion";
import { useUnits } from "@/react-app/hooks/useUnits";

interface RecommendationSuccessNotificationProps {
  adjustedMiles: number;
  onDismiss: () => void;
  autoHideDuration?: number; // milliseconds, default 10000 (10 seconds)
}

export default function RecommendationSuccessNotification({
  adjustedMiles,
  onDismiss,
  autoHideDuration = 10000,
}: RecommendationSuccessNotificationProps) {
  const { unit } = useUnits();
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Auto-hide after duration
    const timer = setTimeout(() => {
      handleDismiss();
    }, autoHideDuration);

    return () => clearTimeout(timer);
  }, [autoHideDuration]);

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(() => {
      onDismiss();
    }, 300); // Wait for fade out animation
  };

  return (
    <div
      className={`fixed top-4 right-4 z-50 transform transition-all duration-300 ${
        isVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      }`}
    >
      <div className="bg-green-900 border border-green-700 rounded-lg shadow-2xl max-w-md overflow-hidden">
        <div className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-green-800 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-300" />
              </div>
            </div>

            <div className="flex-1">
              <h4 className="text-green-300 font-bold text-lg mb-1">
                Recommendation Applied!
              </h4>
              <p className="text-green-200 text-sm leading-relaxed">
                Week updated with your actual activities. Next week's plan adjusted to{" "}
                <strong className="text-white">{formatDistance(adjustedMiles, unit)}</strong>.
              </p>
            </div>

            <button
              onClick={handleDismiss}
              className="flex-shrink-0 text-green-300 hover:text-green-200 transition-colors p-1 hover:bg-green-800 rounded"
              aria-label="Dismiss"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-green-800">
          <div
            className="h-full bg-green-400 transition-all"
            style={{
              animation: `shrink ${autoHideDuration}ms linear`,
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes shrink {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </div>
  );
}

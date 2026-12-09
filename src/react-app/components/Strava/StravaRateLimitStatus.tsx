import React from "react";
import { AlertTriangle, CheckCircle, Info } from "lucide-react";
import { stravaRateLimiter } from "@/react-app/utils/stravaRateLimiter";

interface StravaRateLimitStatusProps {
  compact?: boolean;
}

export default function StravaRateLimitStatus({
  compact = false,
}: StravaRateLimitStatusProps) {
  const [status, setStatus] = React.useState(stravaRateLimiter.getStatus());

  React.useEffect(() => {
    // Update status every 10 seconds
    const interval = setInterval(() => {
      setStatus(stravaRateLimiter.getStatus());
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const getColorClass = (remaining: number, max: number): string => {
    const percentage = (remaining / max) * 100;
    if (percentage > 50) return "text-green-600 dark:text-green-400";
    if (percentage > 25) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getIcon = (remaining: number, max: number) => {
    const percentage = (remaining / max) * 100;
    if (percentage > 50) return <CheckCircle className="w-4 h-4" />;
    if (percentage > 25) return <Info className="w-4 h-4" />;
    return <AlertTriangle className="w-4 h-4" />;
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm">
        {getIcon(status.fifteenMin.readRemaining, 100)}
        <span className={getColorClass(status.fifteenMin.readRemaining, 100)}>
          {status.fifteenMin.readRemaining}/100 remaining (15min)
        </span>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
      <div className="flex items-start gap-2 mb-3">
        <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
            Strava API Rate Limits
          </h4>
          <p className="text-xs text-blue-700 dark:text-blue-300">
            To prevent hitting Strava's API limits, we track your requests
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="font-medium text-gray-700 dark:text-gray-300 mb-2">
            15-Minute Window
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">
                Read requests:
              </span>
              <span
                className={getColorClass(status.fifteenMin.readRemaining, 100)}
              >
                {status.fifteenMin.read}/100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">
                Total requests:
              </span>
              <span
                className={getColorClass(
                  status.fifteenMin.overallRemaining,
                  200
                )}
              >
                {status.fifteenMin.overall}/200
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="font-medium text-gray-700 dark:text-gray-300 mb-2">
            Daily Limit
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">
                Read requests:
              </span>
              <span className={getColorClass(status.daily.readRemaining, 1000)}>
                {status.daily.read}/1,000
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">
                Total requests:
              </span>
              <span
                className={getColorClass(status.daily.overallRemaining, 2000)}
              >
                {status.daily.overall}/2,000
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

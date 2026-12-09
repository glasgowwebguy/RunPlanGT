import { Settings, Zap, Activity } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "@/react-app/hooks/useTheme";
import { ThemeType } from "@/shared/types";
import { stravaRateLimiter } from "@/react-app/utils/stravaRateLimiter";

interface SettingsMenuProps {
  isStravaConnected?: boolean;
  showDebugInfo?: boolean;
  onToggleDebugInfo?: (show: boolean) => void;
}

export default function ThemeSelector({
  isStravaConnected = false,
  showDebugInfo = false,
  onToggleDebugInfo,
}: SettingsMenuProps) {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [rateLimitStatus, setRateLimitStatus] = useState(
    stravaRateLimiter.getStatus()
  );
  const [adaptiveSettings, setAdaptiveSettings] = useState(() => {
    const stored = localStorage.getItem("adaptiveSettings");
    return stored
      ? JSON.parse(stored)
      : {
          adaptiveEnabled: true,
          autoAdjust: false,
          maxAdjustment: 10,
          minComplianceForIncrease: 80,
        };
  });

  // Update rate limit status every 10 seconds
  useEffect(() => {
    if (isStravaConnected) {
      const interval = setInterval(() => {
        setRateLimitStatus(stravaRateLimiter.getStatus());
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [isStravaConnected]);

  const themes: { value: ThemeType; label: string; color: string }[] = [
    {
      value: "default",
      label: "Default",
      color: "bg-gradient-to-r from-purple-600 to-orange-500",
    },
    {
      value: "runnva",
      label: "Dark",
      color: "bg-gradient-to-b from-[#15869a] to-[#020024]",
    },
    {
      value: "stratva",
      label: "Light",
      color: "bg-white",
    },
    {
      value: "blackmode",
      label: "BlackMode",
      color: "bg-gradient-to-r from-black via-gray-900 to-[#00d4ff]",
    },
  ];

  const handleSaveSettings = (newSettings: any) => {
    setAdaptiveSettings(newSettings);
    localStorage.setItem("adaptiveSettings", JSON.stringify(newSettings));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg hover:bg-card transition-colors"
      >
        <Settings className="w-6 h-6" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-12 right-0 z-50 w-80 card-gradient rounded-xl shadow-xl overflow-hidden">
            {/* Theme Selection */}
            <div className="p-4 border-b border-custom">
              <h3 className="text-sm font-semibold mb-3 text-secondary">
                Choose Theme
              </h3>
              <div className="space-y-2">
                {themes.map((themeOption) => (
                  <button
                    key={themeOption.value}
                    onClick={() => {
                      setTheme(themeOption.value);
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors hover:bg-secondary ${
                      theme === themeOption.value ? "ring-2 ring-accent" : ""
                    }`}
                  >
                    <div className={`w-4 h-4 rounded ${themeOption.color}`} />
                    <span className="text-sm font-medium">
                      {themeOption.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Strava API Rate Limits */}
            {isStravaConnected && (
              <div className="p-4 border-b border-custom">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4 text-green-500" />
                  <h3 className="text-sm font-semibold text-secondary">
                    Strava API Usage
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-secondary">15-Min Read Limit:</span>
                    <span
                      className={`font-semibold ${
                        rateLimitStatus.fifteenMin.readRemaining < 20
                          ? "text-red-500"
                          : rateLimitStatus.fifteenMin.readRemaining < 50
                          ? "text-yellow-500"
                          : "text-green-500"
                      }`}
                    >
                      {rateLimitStatus.fifteenMin.readRemaining}/100
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary">Daily Read Limit:</span>
                    <span
                      className={`font-semibold ${
                        rateLimitStatus.daily.readRemaining < 200
                          ? "text-red-500"
                          : rateLimitStatus.daily.readRemaining < 500
                          ? "text-yellow-500"
                          : "text-green-500"
                      }`}
                    >
                      {rateLimitStatus.daily.readRemaining}/1,000
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Debug Info Toggle */}
            <div className="p-4 border-b border-custom">
              <div className="flex items-center gap-2 mb-3">
                <Settings className="w-4 h-4 text-yellow-500" />
                <h3 className="text-sm font-semibold text-secondary">
                  Debug Info
                </h3>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm">Show Debug Info</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showDebugInfo}
                    onChange={(e) => {
                      if (onToggleDebugInfo) {
                        onToggleDebugInfo(e.target.checked);
                      }
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 dark:peer-focus:ring-yellow-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-yellow-600"></div>
                </label>
              </div>
              <p className="text-xs text-secondary mt-2">
                Display technical information below Workout Map
              </p>
            </div>

            {/* Adaptive Training Settings */}
            {isStravaConnected && (
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-4 h-4 text-blue-500" />
                  <h3 className="text-sm font-semibold text-secondary">
                    Adaptive Training
                  </h3>
                </div>

                {/* Enable/Disable */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm">Enable Adaptive</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adaptiveSettings.adaptiveEnabled}
                      onChange={(e) =>
                        handleSaveSettings({
                          ...adaptiveSettings,
                          adaptiveEnabled: e.target.checked,
                        })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {adaptiveSettings.adaptiveEnabled && (
                  <div className="space-y-4">
                    {/* Auto-Adjust */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-secondary">
                        Auto-adjust
                      </span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adaptiveSettings.autoAdjust}
                          onChange={(e) =>
                            handleSaveSettings({
                              ...adaptiveSettings,
                              autoAdjust: e.target.checked,
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                      </label>
                    </div>

                    {/* Max Adjustment */}
                    <div>
                      <label className="text-xs text-secondary block mb-1">
                        Max Adjustment: {adaptiveSettings.maxAdjustment}%
                      </label>
                      <input
                        type="range"
                        min="5"
                        max="20"
                        step="1"
                        value={adaptiveSettings.maxAdjustment}
                        onChange={(e) =>
                          handleSaveSettings({
                            ...adaptiveSettings,
                            maxAdjustment: parseInt(e.target.value),
                          })
                        }
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                      />
                      <div className="flex justify-between text-[10px] text-secondary mt-1">
                        <span>5%</span>
                        <span>20%</span>
                      </div>
                    </div>

                    {/* Min Compliance */}
                    <div>
                      <label className="text-xs text-secondary block mb-1">
                        Min Compliance:{" "}
                        {adaptiveSettings.minComplianceForIncrease}%
                      </label>
                      <input
                        type="range"
                        min="50"
                        max="100"
                        step="5"
                        value={adaptiveSettings.minComplianceForIncrease}
                        onChange={(e) =>
                          handleSaveSettings({
                            ...adaptiveSettings,
                            minComplianceForIncrease: parseInt(e.target.value),
                          })
                        }
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                      />
                      <div className="flex justify-between text-[10px] text-secondary mt-1">
                        <span>50%</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

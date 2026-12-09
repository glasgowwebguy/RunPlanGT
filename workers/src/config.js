/**
 * SUBSCRIPTION MODE CONFIGURATION (WORKER)
 *
 * IMPORTANT: Keep this in sync with src/react-app/config/subscriptionConfig.js
 */

export const SUBSCRIPTION_CONFIG = {
  // TOGGLE MODE HERE (must match frontend):
  MODE: "PAID_UPFRONT", // Changed default from FREE_TRIAL to PAID_UPFRONT

  TRIAL_DURATION_MONTHS: 8,
  ANNUAL_SUBSCRIPTION_PRICE: 100,
  PLATFORM_FEE_PERCENTAGE: 0.1,
};

export const isTrialMode = () => SUBSCRIPTION_CONFIG.MODE === "FREE_TRIAL";
export const isPaidMode = () => SUBSCRIPTION_CONFIG.MODE === "PAID_UPFRONT";

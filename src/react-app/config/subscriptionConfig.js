/**
 * SUBSCRIPTION MODE CONFIGURATION
 *
 * Toggle between FREE_TRIAL and PAID_UPFRONT modes by changing the MODE value below.
 *
 * FREE_TRIAL: Coaches get 8-month free trial, no upfront payment
 * PAID_UPFRONT: Coaches pay £100/year upfront before activation
 */

export const SUBSCRIPTION_CONFIG = {
  // TOGGLE MODE HERE (change 'FREE_TRIAL' to 'PAID_UPFRONT' to switch):
  MODE: "PAID_UPFRONT", // Changed default from FREE_TRIAL to PAID_UPFRONT

  // Settings
  TRIAL_DURATION_MONTHS: 8,
  ANNUAL_SUBSCRIPTION_PRICE: 100,
  PLATFORM_FEE_PERCENTAGE: 0.1,
  GRACE_PERIOD_DAYS: 7,
  REMINDER_DAYS_BEFORE_EXPIRY: 7,
};

export const isTrialMode = () => SUBSCRIPTION_CONFIG.MODE === "FREE_TRIAL";
export const isPaidMode = () => SUBSCRIPTION_CONFIG.MODE === "PAID_UPFRONT";
export const getTrialDuration = () => SUBSCRIPTION_CONFIG.TRIAL_DURATION_MONTHS;
export const getSubscriptionPrice = () =>
  SUBSCRIPTION_CONFIG.ANNUAL_SUBSCRIPTION_PRICE;
export const getPlatformFee = () => SUBSCRIPTION_CONFIG.PLATFORM_FEE_PERCENTAGE;

// Toggle mode (for admin panel)
export const setTrialMode = (enabled) => {
  SUBSCRIPTION_CONFIG.MODE = enabled ? "FREE_TRIAL" : "PAID_UPFRONT";
};

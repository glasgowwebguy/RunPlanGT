/**
 * Strava API Rate Limiter
 *
 * Tracks and enforces Strava API rate limits:
 * - 100 read requests per 15 minutes
 * - 1,000 read requests per day
 * - 200 total requests per 15 minutes
 * - 2,000 total requests per day
 *
 * Reference: https://developers.strava.com/docs/rate-limits/
 */

interface RateLimitWindow {
  read: number;
  readRemaining: number;
  overall: number;
  overallRemaining: number;
  resetTime: number;
}

interface RateLimitStatus {
  fifteenMin: RateLimitWindow;
  daily: RateLimitWindow;
}

class StravaRateLimiter {
  private readonly STORAGE_KEY = "stravaRateLimits";
  private readonly FIFTEEN_MIN_MS = 15 * 60 * 1000; // 15 minutes in milliseconds
  private readonly ONE_DAY_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  // Rate limit maximums
  private readonly MAX_READ_15MIN = 100;
  private readonly MAX_OVERALL_15MIN = 200;
  private readonly MAX_READ_DAILY = 1000;
  private readonly MAX_OVERALL_DAILY = 2000;

  constructor() {
    this.initializeIfNeeded();
  }

  private initializeIfNeeded(): void {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (!stored) {
      this.reset();
    } else {
      // Check if reset times have passed
      const status = this.getStatus();
      const now = Date.now();

      if (now >= status.fifteenMin.resetTime || now >= status.daily.resetTime) {
        this.reset();
      }
    }
  }

  private reset(): void {
    const now = Date.now();
    const status: RateLimitStatus = {
      fifteenMin: {
        read: 0,
        readRemaining: this.MAX_READ_15MIN,
        overall: 0,
        overallRemaining: this.MAX_OVERALL_15MIN,
        resetTime: now + this.FIFTEEN_MIN_MS,
      },
      daily: {
        read: 0,
        readRemaining: this.MAX_READ_DAILY,
        overall: 0,
        overallRemaining: this.MAX_OVERALL_DAILY,
        resetTime: now + this.ONE_DAY_MS,
      },
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(status));
  }

  /**
   * Get current rate limit status
   */
  getStatus(): RateLimitStatus {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (!stored) {
      this.reset();
      return this.getStatus();
    }

    const status: RateLimitStatus = JSON.parse(stored);
    const now = Date.now();

    // Reset 15-minute window if expired
    if (now >= status.fifteenMin.resetTime) {
      status.fifteenMin = {
        read: 0,
        readRemaining: this.MAX_READ_15MIN,
        overall: 0,
        overallRemaining: this.MAX_OVERALL_15MIN,
        resetTime: now + this.FIFTEEN_MIN_MS,
      };
    }

    // Reset daily window if expired
    if (now >= status.daily.resetTime) {
      status.daily = {
        read: 0,
        readRemaining: this.MAX_READ_DAILY,
        overall: 0,
        overallRemaining: this.MAX_OVERALL_DAILY,
        resetTime: now + this.ONE_DAY_MS,
      };
    }

    // Save updated status if any resets occurred
    if (now >= status.fifteenMin.resetTime || now >= status.daily.resetTime) {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(status));
    }

    return status;
  }

  /**
   * Record a Strava API request
   * @param isReadRequest - Whether this is a read-only request (vs write)
   * @returns Whether the request should be allowed (within rate limits)
   */
  recordRequest(isReadRequest: boolean = true): boolean {
    const status = this.getStatus();

    // Check if we're over the limits
    if (status.fifteenMin.overallRemaining <= 0 || status.daily.overallRemaining <= 0) {
      return false;
    }

    if (isReadRequest && (status.fifteenMin.readRemaining <= 0 || status.daily.readRemaining <= 0)) {
      return false;
    }

    // Increment counters
    status.fifteenMin.overall++;
    status.fifteenMin.overallRemaining = Math.max(0, this.MAX_OVERALL_15MIN - status.fifteenMin.overall);
    status.daily.overall++;
    status.daily.overallRemaining = Math.max(0, this.MAX_OVERALL_DAILY - status.daily.overall);

    if (isReadRequest) {
      status.fifteenMin.read++;
      status.fifteenMin.readRemaining = Math.max(0, this.MAX_READ_15MIN - status.fifteenMin.read);
      status.daily.read++;
      status.daily.readRemaining = Math.max(0, this.MAX_READ_DAILY - status.daily.read);
    }

    // Save updated status
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(status));

    return true;
  }

  /**
   * Check if a request can be made without recording it
   */
  canMakeRequest(isReadRequest: boolean = true): boolean {
    const status = this.getStatus();

    if (status.fifteenMin.overallRemaining <= 0 || status.daily.overallRemaining <= 0) {
      return false;
    }

    if (isReadRequest && (status.fifteenMin.readRemaining <= 0 || status.daily.readRemaining <= 0)) {
      return false;
    }

    return true;
  }

  /**
   * Get time until the next reset (in milliseconds)
   */
  getTimeUntilReset(): { fifteenMin: number; daily: number } {
    const status = this.getStatus();
    const now = Date.now();

    return {
      fifteenMin: Math.max(0, status.fifteenMin.resetTime - now),
      daily: Math.max(0, status.daily.resetTime - now),
    };
  }

  /**
   * Update rate limits from Strava API response headers
   * Strava returns these headers:
   * - X-RateLimit-Limit: 200,2000
   * - X-RateLimit-Usage: 50,500
   */
  updateFromHeaders(headers: Headers): void {
    const limitHeader = headers.get("X-RateLimit-Limit");
    const usageHeader = headers.get("X-RateLimit-Usage");

    if (!limitHeader || !usageHeader) {
      return;
    }

    const limits = limitHeader.split(",").map(Number);
    const usage = usageHeader.split(",").map(Number);

    if (limits.length !== 2 || usage.length !== 2) {
      return;
    }

    const [fifteenMinUsage, dailyUsage] = usage;
    const status = this.getStatus();

    // Update usage counts from actual Strava headers
    status.fifteenMin.overall = fifteenMinUsage;
    status.fifteenMin.overallRemaining = this.MAX_OVERALL_15MIN - fifteenMinUsage;
    status.daily.overall = dailyUsage;
    status.daily.overallRemaining = this.MAX_OVERALL_DAILY - dailyUsage;

    // Estimate read usage (assuming most requests are reads)
    // We don't have exact read/write breakdown from headers
    status.fifteenMin.read = Math.min(fifteenMinUsage, this.MAX_READ_15MIN);
    status.fifteenMin.readRemaining = this.MAX_READ_15MIN - status.fifteenMin.read;
    status.daily.read = Math.min(dailyUsage, this.MAX_READ_DAILY);
    status.daily.readRemaining = this.MAX_READ_DAILY - status.daily.read;

    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(status));
  }

  /**
   * Manually reset all rate limits (for testing purposes)
   */
  forceReset(): void {
    this.reset();
  }
}

// Export singleton instance
export const stravaRateLimiter = new StravaRateLimiter();

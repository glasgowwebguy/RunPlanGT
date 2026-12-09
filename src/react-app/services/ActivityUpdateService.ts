import { StravaActivity } from "@/shared/recommendationTypes";
import { extractActivityFeatures, ActivityFeatures } from "@/react-app/utils/activityFeatures";

/**
 * Activity update type definitions
 */
export type ActivityUpdateType = 'WORKOUT_COMPLETED' | 'WORKOUT_UPDATED' | 'WORKOUT_MISSED' | 'SYNC_STARTED' | 'SYNC_COMPLETED';

export interface ActivityUpdate {
  type: ActivityUpdateType;
  planId: string;
  weekNumber: number;
  date: string; // YYYY-MM-DD
  workoutId?: string;
  actual?: {
    distance: number;
    duration: number;
    avgHR?: number;
    maxHR?: number;
    elevationGain?: number;
    pace?: number;
    stravaActivityId: string;
    syncedAt: string;
  };
  reason?: string;
  timestamp: string;
}

interface SyncProgress {
  total: number;
  processed: number;
  completed: number;
  missed: number;
}

/**
 * ActivityUpdateService - Manages real-time workout updates from Strava activities
 *
 * This service provides:
 * - Event-driven updates for workout completion
 * - Subscription pattern for UI components
 * - Activity matching and processing
 * - Batch processing for multiple activities
 * - Progress tracking during sync
 *
 * Usage:
 * ```typescript
 * const service = ActivityUpdateService.getInstance();
 *
 * // Subscribe to updates
 * const unsubscribe = service.subscribe(planId, (update) => {
 *   console.log('Workout updated:', update);
 * });
 *
 * // Process activities
 * await service.processStravaActivity(activity, planId, userId);
 *
 * // Cleanup
 * unsubscribe();
 * ```
 */
export class ActivityUpdateService {
  private static instance: ActivityUpdateService;
  private listeners: Map<string, Set<(update: ActivityUpdate) => void>>;
  private pendingUpdates: Map<string, ActivityUpdate[]>;
  private syncProgress: Map<string, SyncProgress>;

  private constructor() {
    this.listeners = new Map();
    this.pendingUpdates = new Map();
    this.syncProgress = new Map();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ActivityUpdateService {
    if (!ActivityUpdateService.instance) {
      ActivityUpdateService.instance = new ActivityUpdateService();
    }
    return ActivityUpdateService.instance;
  }

  /**
   * Subscribe to updates for a specific plan
   *
   * @param planId - Training plan ID
   * @param callback - Function to call when updates occur
   * @returns Unsubscribe function
   *
   * @example
   * ```typescript
   * const unsubscribe = service.subscribe('plan-123', (update) => {
   *   if (update.type === 'WORKOUT_COMPLETED') {
   *     updateUI(update);
   *   }
   * });
   * ```
   */
  public subscribe(
    planId: string,
    callback: (update: ActivityUpdate) => void
  ): () => void {
    if (!this.listeners.has(planId)) {
      this.listeners.set(planId, new Set());
    }

    this.listeners.get(planId)!.add(callback);

    // Deliver any pending updates immediately
    const pending = this.pendingUpdates.get(planId) || [];
    pending.forEach((update) => callback(update));
    this.pendingUpdates.delete(planId);

    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(planId);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.listeners.delete(planId);
        }
      }
    };
  }

  /**
   * Emit update to all subscribers
   *
   * @param planId - Training plan ID
   * @param update - Activity update to emit
   */
  public emit(planId: string, update: ActivityUpdate): void {
    const callbacks = this.listeners.get(planId);

    if (callbacks && callbacks.size > 0) {
      // Deliver to active subscribers
      callbacks.forEach((callback) => {
        try {
          callback(update);
        } catch (error) {
          console.error('[ActivityUpdateService] Error in listener:', error);
        }
      });
    } else {
      // No active subscribers - queue update for later
      if (!this.pendingUpdates.has(planId)) {
        this.pendingUpdates.set(planId, []);
      }
      this.pendingUpdates.get(planId)!.push(update);

      // Limit queue size to prevent memory leaks
      const queue = this.pendingUpdates.get(planId)!;
      if (queue.length > 50) {
        queue.shift(); // Remove oldest
      }
    }
  }

  /**
   * Process a single Strava activity and update the workout
   *
   * @param activity - Strava activity from API
   * @param planId - Training plan ID
   * @param userId - User ID
   * @param userMaxHR - User's maximum heart rate (optional)
   * @returns Promise that resolves when processing is complete
   */
  public async processStravaActivity(
    activity: StravaActivity,
    planId: string,
    userId: string,
    userMaxHR?: number
  ): Promise<void> {
    try {
      console.log(`🔄 [ActivityUpdateService] Processing activity ${activity.id} for plan ${planId}`);

      // Extract features from activity
      const features = extractActivityFeatures(activity, userMaxHR);

      // Call backend to match and update workout
      const response = await fetch('/api/strava/match-activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          planId,
          activity,
          features,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to match activity: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.matched) {
        // Emit completion update
        this.emit(planId, {
          type: 'WORKOUT_COMPLETED',
          planId,
          weekNumber: result.weekNumber,
          date: features.localDate,
          workoutId: result.workoutId,
          actual: {
            distance: features.distanceMiles,
            duration: features.movingTimeSec,
            avgHR: features.avgHr,
            maxHR: features.maxHr,
            elevationGain: features.elevationGainMeters,
            pace: features.averagePacePerMile,
            stravaActivityId: String(activity.id),
            syncedAt: new Date().toISOString(),
          },
          timestamp: new Date().toISOString(),
        });

        console.log(`✅ [ActivityUpdateService] Activity matched to ${result.workoutId}`);
      } else {
        console.log(`⚠️ [ActivityUpdateService] Activity ${activity.id} did not match any workout`);
      }
    } catch (error) {
      console.error('[ActivityUpdateService] Error processing activity:', error);
      throw error;
    }
  }

  /**
   * Batch process multiple activities
   *
   * @param activities - Array of Strava activities
   * @param planId - Training plan ID
   * @param userId - User ID
   * @param userMaxHR - User's maximum heart rate (optional)
   * @returns Promise that resolves when all activities are processed
   */
  public async processBatch(
    activities: StravaActivity[],
    planId: string,
    userId: string,
    userMaxHR?: number
  ): Promise<void> {
    if (activities.length === 0) {
      return;
    }

    console.log(`🔄 [ActivityUpdateService] Processing batch of ${activities.length} activities`);

    // Initialize progress tracking
    this.syncProgress.set(planId, {
      total: activities.length,
      processed: 0,
      completed: 0,
      missed: 0,
    });

    // Emit sync started
    this.emit(planId, {
      type: 'SYNC_STARTED',
      planId,
      weekNumber: 0,
      date: '',
      timestamp: new Date().toISOString(),
    });

    // Process activities sequentially to avoid overwhelming backend
    for (const activity of activities) {
      try {
        await this.processStravaActivity(activity, planId, userId, userMaxHR);

        const progress = this.syncProgress.get(planId)!;
        progress.processed++;
        progress.completed++;

        console.log(`📊 [ActivityUpdateService] Progress: ${progress.processed}/${progress.total}`);
      } catch (error) {
        console.error(`[ActivityUpdateService] Failed to process activity ${activity.id}:`, error);

        const progress = this.syncProgress.get(planId)!;
        progress.processed++;
      }
    }

    // Emit sync completed
    const progress = this.syncProgress.get(planId)!;
    this.emit(planId, {
      type: 'SYNC_COMPLETED',
      planId,
      weekNumber: 0,
      date: '',
      reason: `Processed ${progress.completed} of ${progress.total} activities`,
      timestamp: new Date().toISOString(),
    });

    console.log(`✅ [ActivityUpdateService] Batch processing complete: ${progress.completed}/${progress.total} activities matched`);

    // Cleanup progress tracking
    this.syncProgress.delete(planId);
  }

  /**
   * Get current sync progress
   *
   * @param planId - Training plan ID
   * @returns Sync progress or null if no sync in progress
   */
  public getSyncProgress(planId: string): SyncProgress | null {
    return this.syncProgress.get(planId) || null;
  }

  /**
   * Clear all pending updates for a plan
   *
   * @param planId - Training plan ID
   */
  public clearPendingUpdates(planId: string): void {
    this.pendingUpdates.delete(planId);
  }

  /**
   * Clear all listeners for a plan
   *
   * @param planId - Training plan ID
   */
  public clearListeners(planId: string): void {
    this.listeners.delete(planId);
  }

  /**
   * Get number of active subscribers for a plan
   *
   * @param planId - Training plan ID
   * @returns Number of active subscribers
   */
  public getSubscriberCount(planId: string): number {
    return this.listeners.get(planId)?.size || 0;
  }

  /**
   * Reset the service (for testing)
   */
  public reset(): void {
    this.listeners.clear();
    this.pendingUpdates.clear();
    this.syncProgress.clear();
  }
}

// Export singleton instance
export const activityUpdateService = ActivityUpdateService.getInstance();

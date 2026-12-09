/**
 * Unit tests for ActivityUpdateService
 *
 * NOTE: This project currently has no test framework configured.
 * To run these tests, install Vitest:
 *
 *   npm install -D vitest @vitest/ui
 *
 * Then add to package.json scripts:
 *   "test": "vitest",
 *   "test:ui": "vitest --ui"
 *
 * Run tests with: npm test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ActivityUpdateService,
  ActivityUpdate,
  ActivityUpdateType,
} from './ActivityUpdateService';

// Mock fetch globally
global.fetch = vi.fn();

describe('ActivityUpdateService', () => {
  let service: ActivityUpdateService;

  beforeEach(() => {
    service = ActivityUpdateService.getInstance();
    service.reset(); // Clear state between tests
    vi.clearAllMocks();
  });

  afterEach(() => {
    service.reset();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = ActivityUpdateService.getInstance();
      const instance2 = ActivityUpdateService.getInstance();

      expect(instance1).toBe(instance2);
    });
  });

  describe('subscribe', () => {
    it('should add a subscriber and return unsubscribe function', () => {
      const planId = 'test-plan-123';
      const callback = vi.fn();

      const unsubscribe = service.subscribe(planId, callback);

      expect(typeof unsubscribe).toBe('function');
      expect(service.getSubscriberCount(planId)).toBe(1);

      unsubscribe();

      expect(service.getSubscriberCount(planId)).toBe(0);
    });

    it('should support multiple subscribers', () => {
      const planId = 'test-plan-123';
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      service.subscribe(planId, callback1);
      service.subscribe(planId, callback2);

      expect(service.getSubscriberCount(planId)).toBe(2);
    });

    it('should deliver pending updates immediately on subscribe', () => {
      const planId = 'test-plan-123';
      const update: ActivityUpdate = {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      };

      // Emit update before subscription (queued)
      service.emit(planId, update);

      const callback = vi.fn();
      service.subscribe(planId, callback);

      // Should receive pending update
      expect(callback).toHaveBeenCalledWith(update);
    });
  });

  describe('emit', () => {
    it('should deliver update to all subscribers', () => {
      const planId = 'test-plan-123';
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      service.subscribe(planId, callback1);
      service.subscribe(planId, callback2);

      const update: ActivityUpdate = {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      };

      service.emit(planId, update);

      expect(callback1).toHaveBeenCalledWith(update);
      expect(callback2).toHaveBeenCalledWith(update);
    });

    it('should not deliver updates to other plans', () => {
      const planId1 = 'plan-1';
      const planId2 = 'plan-2';
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      service.subscribe(planId1, callback1);
      service.subscribe(planId2, callback2);

      const update: ActivityUpdate = {
        type: 'WORKOUT_COMPLETED',
        planId: planId1,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      };

      service.emit(planId1, update);

      expect(callback1).toHaveBeenCalled();
      expect(callback2).not.toHaveBeenCalled();
    });

    it('should queue updates when no subscribers', () => {
      const planId = 'test-plan-123';
      const update: ActivityUpdate = {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      };

      // Emit without subscribers
      service.emit(planId, update);

      // Subscribe later and should receive queued update
      const callback = vi.fn();
      service.subscribe(planId, callback);

      expect(callback).toHaveBeenCalledWith(update);
    });

    it('should limit queued updates to 50', () => {
      const planId = 'test-plan-123';

      // Emit 60 updates
      for (let i = 0; i < 60; i++) {
        service.emit(planId, {
          type: 'WORKOUT_COMPLETED',
          planId,
          weekNumber: 4,
          date: `2024-11-${(i % 30) + 1}`,
          timestamp: new Date().toISOString(),
        });
      }

      const callback = vi.fn();
      service.subscribe(planId, callback);

      // Should only receive last 50 updates
      expect(callback).toHaveBeenCalledTimes(50);
    });

    it('should handle callback errors gracefully', () => {
      const planId = 'test-plan-123';
      const errorCallback = vi.fn(() => {
        throw new Error('Callback error');
      });
      const successCallback = vi.fn();

      service.subscribe(planId, errorCallback);
      service.subscribe(planId, successCallback);

      const update: ActivityUpdate = {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      };

      // Should not throw
      expect(() => service.emit(planId, update)).not.toThrow();

      // Other callbacks should still execute
      expect(successCallback).toHaveBeenCalled();
    });
  });

  describe('processStravaActivity', () => {
    it('should process activity and emit update on success', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activity = {
        id: 1234567890,
        name: 'Morning Run',
        distance: 6574.5,
        moving_time: 1848,
        elapsed_time: 1920,
        type: 'Run',
        start_date: '2024-11-03T07:30:00Z',
        start_date_local: '2024-11-03T07:30:00Z',
        average_heartrate: 154,
        max_heartrate: 173,
      };

      // Mock successful API response
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          matched: true,
          weekNumber: 4,
          workoutId: 'week4-Monday',
          matchQuality: 'perfect',
        }),
      });

      const callback = vi.fn();
      service.subscribe(planId, callback);

      await service.processStravaActivity(activity, planId, userId, 180);

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/strava/match-activity',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );

      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'WORKOUT_COMPLETED',
          planId,
          weekNumber: 4,
          date: '2024-11-03',
          workoutId: 'week4-Monday',
        })
      );
    });

    it('should not emit update when activity does not match', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activity = {
        id: 1234567890,
        distance: 10000,
        moving_time: 3000,
        type: 'Run',
        start_date: '2024-11-03T07:30:00Z',
      };

      // Mock non-matching response
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          matched: false,
          reason: 'Distance outside tolerance',
        }),
      });

      const callback = vi.fn();
      service.subscribe(planId, callback);

      await service.processStravaActivity(activity, planId, userId, 180);

      // Should not emit WORKOUT_COMPLETED
      expect(callback).not.toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'WORKOUT_COMPLETED',
        })
      );
    });

    it('should throw error on API failure', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activity = {
        id: 1234567890,
        distance: 6574.5,
        moving_time: 1848,
        type: 'Run',
        start_date: '2024-11-03T07:30:00Z',
      };

      // Mock API error
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Internal Server Error',
      });

      await expect(
        service.processStravaActivity(activity, planId, userId, 180)
      ).rejects.toThrow('Failed to match activity');
    });
  });

  describe('processBatch', () => {
    it('should process multiple activities sequentially', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activities = [
        {
          id: 1,
          distance: 6574.5,
          moving_time: 1848,
          type: 'Run',
          start_date: '2024-11-03T07:30:00Z',
        },
        {
          id: 2,
          distance: 8046.72,
          moving_time: 2400,
          type: 'Run',
          start_date: '2024-11-04T07:30:00Z',
        },
        {
          id: 3,
          distance: 5000,
          moving_time: 1500,
          type: 'Run',
          start_date: '2024-11-05T07:30:00Z',
        },
      ];

      // Mock all responses as successful
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ matched: true, weekNumber: 4, workoutId: 'w4-mon', matchQuality: 'perfect' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ matched: true, weekNumber: 4, workoutId: 'w4-tue', matchQuality: 'good' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ matched: true, weekNumber: 4, workoutId: 'w4-wed', matchQuality: 'perfect' }),
        });

      const callback = vi.fn();
      service.subscribe(planId, callback);

      await service.processBatch(activities, planId, userId, 180);

      // Should emit SYNC_STARTED, 3x WORKOUT_COMPLETED, SYNC_COMPLETED
      expect(callback).toHaveBeenCalledTimes(5);

      expect(callback).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ type: 'SYNC_STARTED' })
      );

      expect(callback).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ type: 'WORKOUT_COMPLETED' })
      );

      expect(callback).toHaveBeenNthCalledWith(
        5,
        expect.objectContaining({
          type: 'SYNC_COMPLETED',
          reason: expect.stringContaining('3 of 3'),
        })
      );
    });

    it('should handle partial failures', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activities = [
        { id: 1, distance: 6574.5, moving_time: 1848, type: 'Run', start_date: '2024-11-03T07:30:00Z' },
        { id: 2, distance: 8046.72, moving_time: 2400, type: 'Run', start_date: '2024-11-04T07:30:00Z' },
      ];

      // First succeeds, second fails
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ matched: true, weekNumber: 4, workoutId: 'w4-mon', matchQuality: 'perfect' }),
        })
        .mockResolvedValueOnce({
          ok: false,
          statusText: 'Internal Server Error',
        });

      const callback = vi.fn();
      service.subscribe(planId, callback);

      await service.processBatch(activities, planId, userId, 180);

      // Should emit SYNC_STARTED, 1x WORKOUT_COMPLETED, SYNC_COMPLETED
      expect(callback).toHaveBeenCalledTimes(3);

      const syncCompleted = callback.mock.calls.find(
        (call) => call[0].type === 'SYNC_COMPLETED'
      )?.[0];

      expect(syncCompleted?.reason).toContain('1 of 2');
    });

    it('should track sync progress', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activities = [
        { id: 1, distance: 6574.5, moving_time: 1848, type: 'Run', start_date: '2024-11-03T07:30:00Z' },
        { id: 2, distance: 8046.72, moving_time: 2400, type: 'Run', start_date: '2024-11-04T07:30:00Z' },
      ];

      // Mock fetch with delayed responses so progress can be checked during processing
      (global.fetch as any)
        .mockImplementationOnce(() =>
          new Promise(resolve => setTimeout(() => resolve({
            ok: true,
            json: async () => ({ matched: true, weekNumber: 4, workoutId: 'w4-mon', matchQuality: 'perfect' }),
          }), 20))
        )
        .mockImplementationOnce(() =>
          new Promise(resolve => setTimeout(() => resolve({
            ok: true,
            json: async () => ({ matched: true, weekNumber: 4, workoutId: 'w4-tue', matchQuality: 'good' }),
          }), 20))
        );

      // Start processing
      const processPromise = service.processBatch(activities, planId, userId, 180);

      // Check progress while processing (before first activity completes)
      await new Promise(resolve => setTimeout(resolve, 10));
      const progress = service.getSyncProgress(planId);

      expect(progress).toBeDefined();
      expect(progress?.total).toBe(2);

      // Wait for completion
      await processPromise;

      // Progress should be cleaned up
      expect(service.getSyncProgress(planId)).toBeNull();
    });

    it('should handle empty activity list', async () => {
      const planId = 'test-plan-123';
      const userId = 'user-456';
      const activities: any[] = [];

      const callback = vi.fn();
      service.subscribe(planId, callback);

      await service.processBatch(activities, planId, userId, 180);

      // Should not emit any updates
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('getSyncProgress', () => {
    it('should return null when no sync in progress', () => {
      const progress = service.getSyncProgress('nonexistent-plan');
      expect(progress).toBeNull();
    });
  });

  describe('clearPendingUpdates', () => {
    it('should clear pending updates for a plan', () => {
      const planId = 'test-plan-123';
      const update: ActivityUpdate = {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      };

      // Queue update
      service.emit(planId, update);

      // Clear pending
      service.clearPendingUpdates(planId);

      // Subscribe - should not receive queued update
      const callback = vi.fn();
      service.subscribe(planId, callback);

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('clearListeners', () => {
    it('should clear all listeners for a plan', () => {
      const planId = 'test-plan-123';
      const callback = vi.fn();

      service.subscribe(planId, callback);
      expect(service.getSubscriberCount(planId)).toBe(1);

      service.clearListeners(planId);
      expect(service.getSubscriberCount(planId)).toBe(0);
    });
  });

  describe('reset', () => {
    it('should clear all state', () => {
      const planId = 'test-plan-123';
      const callback = vi.fn();

      service.subscribe(planId, callback);
      service.emit(planId, {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: 4,
        date: '2024-11-03',
        timestamp: new Date().toISOString(),
      });

      service.reset();

      expect(service.getSubscriberCount(planId)).toBe(0);
    });
  });
});

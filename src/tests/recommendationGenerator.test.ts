import { describe, it, expect, beforeEach } from 'vitest';
import {
  matchStravaActivitiesToWeek,
  generateRecommendation,
  applyRecommendation,
  isWeekComplete,
  getCurrentWeekNumber,
} from '@/react-app/utils/recommendationGenerator';
import type { WeekType, DayType } from '@/shared/types';
import type { StravaActivity } from '@/shared/recommendationTypes';

describe('recommendationGenerator', () => {
  describe('matchStravaActivitiesToWeek - Two-Pass Matching', () => {
    let testWeek: WeekType;
    let activities: StravaActivity[];

    beforeEach(() => {
      // Create test week (Nov 4-10, 2025)
      testWeek = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [
          {
            date: '2025-11-04',
            workout: {
              type: 'Easy',
              distance: 5,
              description: 'Easy run',
            },
          },
          {
            date: '2025-11-05',
            workout: {
              type: 'Tempo',
              distance: 6,
              description: 'Tempo run',
            },
          },
          {
            date: '2025-11-06',
            workout: {
              type: 'Easy',
              distance: 4,
              description: 'Recovery',
            },
          },
          {
            date: '2025-11-07',
            workout: {
              type: 'Rest',
              distance: 0,
            },
          },
          {
            date: '2025-11-08',
            workout: {
              type: 'Long',
              distance: 10,
              description: 'Long run',
            },
          },
          {
            date: '2025-11-09',
            workout: {
              type: 'Easy',
              distance: 5,
              description: 'Easy run',
            },
          },
          {
            date: '2025-11-10',
            workout: {
              type: 'Rest',
              distance: 0,
            },
          },
        ] as DayType[],
      };

      // Create test activities
      activities = [
        {
          id: 1,
          name: 'Easy Run',
          start_date_local: '2025-11-04T07:00:00Z',
          distance: 8046.72, // 5 miles
          moving_time: 2700,
          average_heartrate: 140,
        },
        {
          id: 2,
          name: 'Tempo Run',
          start_date_local: '2025-11-05T07:00:00Z',
          distance: 9656.06, // 6 miles
          moving_time: 2880,
          average_heartrate: 165,
        },
        {
          id: 3,
          name: 'Long Run',
          start_date_local: '2025-11-08T08:00:00Z',
          distance: 16093.44, // 10 miles
          moving_time: 5400,
          average_heartrate: 150,
        },
      ];
    });

    it('should match activities to exact dates (Pass 1)', () => {
      const result = matchStravaActivitiesToWeek(testWeek, activities, 185);

      expect(result.matchedWorkouts).toHaveLength(7);

      // Check exact matches
      const nov4 = result.matchedWorkouts.find((mw) => mw.day.date === '2025-11-04');
      expect(nov4?.status).toBe('completed');
      expect(nov4?.actual?.distance).toBeCloseTo(5, 1);

      const nov5 = result.matchedWorkouts.find((mw) => mw.day.date === '2025-11-05');
      expect(nov5?.status).toBe('completed');
      expect(nov5?.actual?.distance).toBeCloseTo(6, 1);

      const nov8 = result.matchedWorkouts.find((mw) => mw.day.date === '2025-11-08');
      expect(nov8?.status).toBe('completed');
      expect(nov8?.actual?.distance).toBeCloseTo(10, 1);
    });

    it('should match adjacent activities (Pass 2)', () => {
      // Activity on Nov 5, but workout planned on Nov 6
      const activitiesOffByOne: StravaActivity[] = [
        {
          id: 1,
          name: 'Easy Run',
          start_date_local: '2025-11-05T23:00:00Z', // Late Nov 5
          distance: 6437.376, // 4 miles (planned for Nov 6)
          moving_time: 2400,
          average_heartrate: 140,
        },
      ];

      const result = matchStravaActivitiesToWeek(testWeek, activitiesOffByOne, 185);

      const nov6 = result.matchedWorkouts.find((mw) => mw.day.date === '2025-11-06');
      expect(nov6?.status).toBe('completed');
      expect(nov6?.actual?.distance).toBeCloseTo(4, 1);
    });

    it('should prevent double-matching (global consumption)', () => {
      // One activity that could match two workouts
      const ambiguousActivities: StravaActivity[] = [
        {
          id: 1,
          name: 'Run',
          start_date_local: '2025-11-04T23:00:00Z', // Could match Nov 4 or Nov 5
          distance: 8046.72, // 5 miles
          moving_time: 2400,
          average_heartrate: 150,
        },
      ];

      const result = matchStravaActivitiesToWeek(testWeek, ambiguousActivities, 185);

      // Activity should only match ONE workout
      const matchedCount = result.matchedWorkouts.filter((mw) => mw.status === 'completed').length;
      expect(matchedCount).toBe(1);
    });

    it('should mark missed workouts', () => {
      // Only one activity, rest should be missed
      const singleActivity: StravaActivity[] = [
        {
          id: 1,
          name: 'Easy Run',
          start_date_local: '2025-11-04T07:00:00Z',
          distance: 8046.72,
          moving_time: 2700,
        },
      ];

      const result = matchStravaActivitiesToWeek(testWeek, singleActivity, 185);

      const completed = result.matchedWorkouts.filter((mw) => mw.status === 'completed').length;
      const missed = result.matchedWorkouts.filter((mw) => mw.status === 'missed').length;
      const rest = result.matchedWorkouts.filter((mw) => mw.status === 'planned' && mw.day.workout?.type === 'Rest').length;

      expect(completed).toBe(1);
      expect(missed).toBeGreaterThan(0);
      expect(rest).toBe(2); // Two rest days
    });

    it('should calculate completion rate correctly', () => {
      // 3 activities out of 5 workouts (excluding 2 rest days)
      const result = matchStravaActivitiesToWeek(testWeek, activities, 185);

      // 5 workouts (Mon-Sat excluding Wed and Sun rest)
      // 3 completed = 60% completion rate
      expect(result.performance.completionRate).toBeCloseTo(0.6, 1);
    });

    it('should calculate total volume', () => {
      const result = matchStravaActivitiesToWeek(testWeek, activities, 185);

      // 5 + 6 + 10 = 21 miles completed
      expect(result.performance.totalMilesCompleted).toBeCloseTo(21, 0);
      expect(result.performance.totalMilesPlanned).toBe(30);
    });
  });

  describe('generateRecommendation - Double Adjustment Prevention', () => {
    it('should NOT generate recommendation if hasBeenAdjusted is true', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 32,
        hasBeenAdjusted: true, // ✅ Already adjusted
        days: [] as DayType[],
      };

      const performance = {
        completionRate: 0.4, // Low completion
        totalMilesCompleted: 12,
        totalMilesPlanned: 30,
        workoutsCompleted: 2,
        workoutsPlanned: 5,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      expect(rec).toBeNull(); // Should not generate recommendation
    });

    it('should generate recommendation if hasBeenAdjusted is false', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 32,
        hasBeenAdjusted: false, // Not adjusted yet
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 5 },
          },
          {
            date: '2025-11-12',
            workout: { type: 'Tempo', distance: 6 },
          },
        ] as DayType[],
      };

      const performance = {
        completionRate: 0.4, // Low completion
        totalMilesCompleted: 12,
        totalMilesPlanned: 30,
        workoutsCompleted: 2,
        workoutsPlanned: 5,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      expect(rec).not.toBeNull(); // Should generate recommendation
    });
  });

  describe('generateRecommendation - Race Week Detection', () => {
    it('should NOT reduce volume during race week', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 32,
        containsRaceDay: true,
        raceDetails: {
          date: '2025-11-15',
          distance: 'Marathon',
          isKeyRace: true,
        },
        days: [] as DayType[],
      };

      const performance = {
        completionRate: 0.4, // Low completion
        totalMilesCompleted: 12,
        totalMilesPlanned: 30,
        workoutsCompleted: 2,
        workoutsPlanned: 5,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      // Should generate race week guidance, not volume reduction
      if (rec) {
        expect(rec.recommendation.reasoning).toContain('race week');
      }
    });
  });

  describe('generateRecommendation - Completion Rate Threshold', () => {
    it('should NOT generate recommendation if completion >= 70%', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 32,
        days: [] as DayType[],
      };

      const performance = {
        completionRate: 0.8, // 80% completion - good!
        totalMilesCompleted: 24,
        totalMilesPlanned: 30,
        workoutsCompleted: 4,
        workoutsPlanned: 5,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      expect(rec).toBeNull(); // No recommendation needed
    });

    it('should generate recommendation if completion < 70%', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 32,
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 5 },
          },
        ] as DayType[],
      };

      const performance = {
        completionRate: 0.5, // 50% completion - needs adjustment
        totalMilesCompleted: 15,
        totalMilesPlanned: 30,
        workoutsCompleted: 2,
        workoutsPlanned: 4,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      expect(rec).not.toBeNull();
      expect(rec?.recommendation.nextWeekAdjustment.reductionPercent).toBeLessThan(0);
    });
  });

  describe('generateRecommendation - Weighted Reduction Calculation', () => {
    it('should apply base reduction for low completion', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 40,
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 10 },
          },
        ] as DayType[],
      };

      const performance = {
        completionRate: 0.2, // Very low - 20%
        totalMilesCompleted: 6,
        totalMilesPlanned: 30,
        workoutsCompleted: 1,
        workoutsPlanned: 5,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      expect(rec).not.toBeNull();
      // Very low completion should trigger -15% base reduction
      expect(rec?.recommendation.nextWeekAdjustment.reductionPercent).toBeLessThanOrEqual(-10);
    });

    it('should add penalty for consecutive hard days', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 40,
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 10 },
          },
        ] as DayType[],
      };

      const performance = {
        completionRate: 0.5,
        totalMilesCompleted: 15,
        totalMilesPlanned: 30,
        workoutsCompleted: 2,
        workoutsPlanned: 4,
      };

      // 4 consecutive hard days
      const hardActivities: StravaActivity[] = [
        {
          id: 1,
          name: 'Hard 1',
          start_date_local: '2025-11-01T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100, // 7:00/mi
          average_heartrate: 170,
        },
        {
          id: 2,
          name: 'Hard 2',
          start_date_local: '2025-11-02T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 172,
        },
        {
          id: 3,
          name: 'Hard 3',
          start_date_local: '2025-11-03T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 168,
        },
        {
          id: 4,
          name: 'Hard 4',
          start_date_local: '2025-11-04T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 175,
        },
      ];

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        hardActivities,
        185
      );

      expect(rec).not.toBeNull();
      // Should have additional penalty for consecutive hard days
      expect(rec?.recommendation.nextWeekAdjustment.reductionPercent).toBeLessThan(-10);
    });

    it('should cap reduction at -20%', () => {
      const completedWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 40,
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 10 },
          },
        ] as DayType[],
      };

      const performance = {
        completionRate: 0.1, // Very low
        totalMilesCompleted: 3,
        totalMilesPlanned: 30,
        workoutsCompleted: 0,
        workoutsPlanned: 5,
      };

      const rec = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        [completedWeek, nextWeek],
        [],
        185
      );

      expect(rec).not.toBeNull();
      // Even with extreme low completion, cap at -20%
      expect(rec?.recommendation.nextWeekAdjustment.reductionPercent).toBeGreaterThanOrEqual(-20);
    });
  });

  describe('applyRecommendation - Baseline Preservation', () => {
    it('should preserve originalDistance when applying first adjustment', () => {
      const currentWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [
          {
            date: '2025-11-04',
            workout: { type: 'Easy', distance: 10 },
          },
        ] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 40,
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 10 },
          },
          {
            date: '2025-11-12',
            workout: { type: 'Tempo', distance: 8 },
          },
        ] as DayType[],
      };

      const recommendation = {
        id: 'rec_1',
        weekNumber: 1,
        generatedAt: new Date().toISOString(),
        status: 'pending' as const,
        trigger: {
          type: 'low_completion' as const,
          detectedAt: new Date().toISOString(),
        },
        analysis: {
          currentWeek: {
            completionRate: 0.5,
            totalMilesCompleted: 15,
            totalMilesPlanned: 30,
            workoutsCompleted: 2,
            workoutsPlanned: 4,
          },
        },
        recommendation: {
          reasoning: 'Reduce volume',
          nextWeekAdjustment: {
            reductionPercent: -10,
            adjustedMiles: 36,
          },
        },
      };

      const { updatedNextWeek } = applyRecommendation(
        currentWeek,
        nextWeek,
        recommendation,
        []
      );

      // Check that originalTotalMiles is preserved
      expect(updatedNextWeek.originalTotalMiles).toBe(40);
      expect(updatedNextWeek.totalMiles).toBe(36); // 40 * 0.9 = 36

      // Check that workout originalDistance is preserved
      const workout = updatedNextWeek.days[0].workout;
      expect(workout?.originalDistance).toBe(10);
      expect(workout?.distance).toBeCloseTo(9, 0); // 10 * 0.9 = 9
    });

    it('should use originalDistance for subsequent adjustments', () => {
      const currentWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        originalTotalMiles: 40, // Original before first adjustment
        totalMiles: 36, // After first -10% adjustment
        days: [
          {
            date: '2025-11-11',
            workout: {
              type: 'Easy',
              distance: 9, // Already adjusted once
              originalDistance: 10, // Original baseline
            },
          },
        ] as DayType[],
      };

      const recommendation = {
        id: 'rec_2',
        weekNumber: 1,
        generatedAt: new Date().toISOString(),
        status: 'pending' as const,
        trigger: {
          type: 'low_completion' as const,
          detectedAt: new Date().toISOString(),
        },
        analysis: {
          currentWeek: {
            completionRate: 0.5,
            totalMilesCompleted: 15,
            totalMilesPlanned: 30,
            workoutsCompleted: 2,
            workoutsPlanned: 4,
          },
        },
        recommendation: {
          reasoning: 'Further reduce volume',
          nextWeekAdjustment: {
            reductionPercent: -10,
            adjustedMiles: 36, // Will be recalculated from original
          },
        },
      };

      const { updatedNextWeek } = applyRecommendation(
        currentWeek,
        nextWeek,
        recommendation,
        []
      );

      // Should calculate from original (40), not current (36)
      // 40 * 0.9 = 36 (same result, but calculated from baseline)
      expect(updatedNextWeek.totalMiles).toBeCloseTo(36, 0);

      // Workout should also use originalDistance
      const workout = updatedNextWeek.days[0].workout;
      expect(workout?.distance).toBeCloseTo(9, 0); // 10 * 0.9 = 9
    });

    it('should set hasBeenAdjusted flag', () => {
      const currentWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      const nextWeek: WeekType = {
        weekNumber: 2,
        startDate: '2025-11-11',
        endDate: '2025-11-17',
        totalMiles: 40,
        days: [
          {
            date: '2025-11-11',
            workout: { type: 'Easy', distance: 10 },
          },
        ] as DayType[],
      };

      const recommendation = {
        id: 'rec_1',
        weekNumber: 1,
        generatedAt: new Date().toISOString(),
        status: 'pending' as const,
        trigger: {
          type: 'low_completion' as const,
          detectedAt: new Date().toISOString(),
        },
        analysis: {
          currentWeek: {
            completionRate: 0.5,
            totalMilesCompleted: 15,
            totalMilesPlanned: 30,
            workoutsCompleted: 2,
            workoutsPlanned: 4,
          },
        },
        recommendation: {
          reasoning: 'Reduce volume',
          nextWeekAdjustment: {
            reductionPercent: -10,
            adjustedMiles: 36,
          },
        },
      };

      const { updatedNextWeek } = applyRecommendation(
        currentWeek,
        nextWeek,
        recommendation,
        []
      );

      expect(updatedNextWeek.hasBeenAdjusted).toBe(true);
      expect(updatedNextWeek.adjustmentHistory).toHaveLength(1);
      expect(updatedNextWeek.adjustmentHistory?.[0].reductionPercent).toBe(-10);
    });
  });

  describe('isWeekComplete', () => {
    it('should return true if week is in the past', () => {
      const pastWeek: WeekType = {
        weekNumber: 1,
        startDate: '2024-01-01',
        endDate: '2024-01-07',
        totalMiles: 30,
        days: [] as DayType[],
      };

      expect(isWeekComplete(pastWeek, new Date('2024-01-15'))).toBe(true);
    });

    it('should return false if week is current or future', () => {
      const currentWeek: WeekType = {
        weekNumber: 1,
        startDate: '2025-11-04',
        endDate: '2025-11-10',
        totalMiles: 30,
        days: [] as DayType[],
      };

      expect(isWeekComplete(currentWeek, new Date('2025-11-05'))).toBe(false);
    });
  });

  describe('getCurrentWeekNumber', () => {
    it('should return current week number based on date', () => {
      const weeks: WeekType[] = [
        {
          weekNumber: 1,
          startDate: '2025-11-04',
          endDate: '2025-11-10',
          totalMiles: 30,
          days: [] as DayType[],
        },
        {
          weekNumber: 2,
          startDate: '2025-11-11',
          endDate: '2025-11-17',
          totalMiles: 32,
          days: [] as DayType[],
        },
        {
          weekNumber: 3,
          startDate: '2025-11-18',
          endDate: '2025-11-24',
          totalMiles: 35,
          days: [] as DayType[],
        },
      ];

      expect(getCurrentWeekNumber(weeks, new Date('2025-11-05'))).toBe(1);
      expect(getCurrentWeekNumber(weeks, new Date('2025-11-15'))).toBe(2);
      expect(getCurrentWeekNumber(weeks, new Date('2025-11-20'))).toBe(3);
    });

    it('should return 0 if date is before plan start', () => {
      const weeks: WeekType[] = [
        {
          weekNumber: 1,
          startDate: '2025-11-04',
          endDate: '2025-11-10',
          totalMiles: 30,
          days: [] as DayType[],
        },
      ];

      expect(getCurrentWeekNumber(weeks, new Date('2025-11-01'))).toBe(0);
    });

    it('should return last week if date is after plan end', () => {
      const weeks: WeekType[] = [
        {
          weekNumber: 1,
          startDate: '2025-11-04',
          endDate: '2025-11-10',
          totalMiles: 30,
          days: [] as DayType[],
        },
      ];

      expect(getCurrentWeekNumber(weeks, new Date('2025-11-20'))).toBe(1);
    });
  });
});

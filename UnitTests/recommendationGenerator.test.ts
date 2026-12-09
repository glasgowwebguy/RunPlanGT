/**
 * Unit Tests for Adaptive Training Recommendation Generator
 *
 * Tests cover:
 * - Two-pass activity matching
 * - Multi-factor performance analysis
 * - Recommendation generation logic
 * - Loop prevention
 * - Race week detection
 * - Volume adjustment calculations
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  matchStravaActivitiesToWeek,
  generateRecommendation,
  applyRecommendation,
  isWeekComplete,
  getCurrentWeekNumber,
  type MatchResult,
} from '../src/react-app/utils/recommendationGenerator';
import type { WeekType, DayType } from '../src/react-app/shared/types';
import type { StravaActivity, CoachRecommendation } from '../src/react-app/shared/recommendationTypes';
import { parseISO, addDays, format, subDays } from 'date-fns';

// ===== TEST DATA HELPERS =====

function createMockDay(
  date: string,
  dayName: string,
  workoutType: string = 'EasyRun',
  distance: number = 5
): DayType {
  return {
    date,
    dayName,
    workout: workoutType === 'Rest' ? undefined : {
      type: workoutType,
      distance,
      pace: '9:00',
      description: `Mock ${workoutType}`,
      heartRateZone: 'Zone 2',
    },
  };
}

function createMockWeek(
  weekNumber: number,
  startDate: string,
  totalMiles: number = 25
): WeekType {
  const start = parseISO(startDate);
  const days: DayType[] = [
    createMockDay(format(start, 'yyyy-MM-dd'), 'Monday', 'EasyRun', 5),
    createMockDay(format(addDays(start, 1), 'yyyy-MM-dd'), 'Tuesday', 'Tempo', 6),
    createMockDay(format(addDays(start, 2), 'yyyy-MM-dd'), 'Wednesday', 'EasyRun', 4),
    createMockDay(format(addDays(start, 3), 'yyyy-MM-dd'), 'Thursday', 'Rest', 0),
    createMockDay(format(addDays(start, 4), 'yyyy-MM-dd'), 'Friday', 'EasyRun', 5),
    createMockDay(format(addDays(start, 5), 'yyyy-MM-dd'), 'Saturday', 'LongRun', 10),
    createMockDay(format(addDays(start, 6), 'yyyy-MM-dd'), 'Sunday', 'Rest', 0),
  ];

  return {
    weekNumber,
    startDate: format(start, 'yyyy-MM-dd'),
    endDate: format(addDays(start, 6), 'yyyy-MM-dd'),
    totalMiles,
    days,
    containsRaceDay: false,
  };
}

function createMockActivity(
  id: number,
  startDate: string,
  distanceMiles: number,
  movingTimeSec: number,
  avgHR?: number
): StravaActivity {
  return {
    id,
    name: `Morning Run ${id}`,
    distance: distanceMiles * 1609.34, // Convert miles to meters
    moving_time: movingTimeSec,
    elapsed_time: movingTimeSec + 60,
    type: 'Run',
    start_date: startDate,
    start_date_local: startDate,
    average_heartrate: avgHR,
    max_heartrate: avgHR ? avgHR + 15 : undefined,
    total_elevation_gain: 50,
  };
}

// ===== ACTIVITY MATCHING TESTS =====

describe('matchStravaActivitiesToWeek', () => {
  it('should match activities to the correct days', () => {
    const week = createMockWeek(1, '2024-11-04');
    const activities: StravaActivity[] = [
      createMockActivity(1, '2024-11-04T08:00:00Z', 5.0, 2700, 150), // Monday
      createMockActivity(2, '2024-11-05T08:00:00Z', 6.0, 3000, 165), // Tuesday
      createMockActivity(3, '2024-11-06T08:00:00Z', 4.0, 2400, 145), // Wednesday
    ];

    const result = matchStravaActivitiesToWeek(week, activities, 185);

    expect(result.matchedWorkouts).toHaveLength(7);
    expect(result.performance.completedWorkouts).toBe(3);
    expect(result.performance.plannedWorkouts).toBe(5); // 5 non-rest days
    expect(result.performance.completionRate).toBeCloseTo(0.6, 1);
  });

  it('should handle multiple activities on the same day', () => {
    const week = createMockWeek(1, '2024-11-04');
    const activities: StravaActivity[] = [
      createMockActivity(1, '2024-11-04T08:00:00Z', 3.0, 1800, 150), // Morning run
      createMockActivity(2, '2024-11-04T18:00:00Z', 3.0, 1800, 155), // Evening run
    ];

    const result = matchStravaActivitiesToWeek(week, activities, 185);

    const mondayMatch = result.matchedWorkouts.find(mw => mw.day.dayName === 'Monday');
    expect(mondayMatch).toBeDefined();
    expect(mondayMatch?.actual).toHaveLength(2);
    expect(mondayMatch?.aggregatedStats?.totalDistance).toBeCloseTo(6.0, 1);
    expect(mondayMatch?.status).toBe('completed');
  });

  it('should mark missed workouts correctly', () => {
    const week = createMockWeek(1, '2024-10-01'); // Past week
    const activities: StravaActivity[] = [
      createMockActivity(1, '2024-10-01T08:00:00Z', 5.0, 2700, 150), // Only Monday
    ];

    const result = matchStravaActivitiesToWeek(week, activities, 185);

    const missedCount = result.matchedWorkouts.filter(mw => mw.status === 'missed').length;
    expect(missedCount).toBeGreaterThan(0);
    expect(result.performance.skippedWorkouts).toBeGreaterThan(0);
  });

  it('should detect bonus activities on rest days', () => {
    const week = createMockWeek(1, '2024-11-04');
    const activities: StravaActivity[] = [
      createMockActivity(1, '2024-11-07T08:00:00Z', 3.0, 1800, 140), // Thursday (rest day)
    ];

    const result = matchStravaActivitiesToWeek(week, activities, 185);

    const thursdayMatch = result.matchedWorkouts.find(mw => mw.day.dayName === 'Thursday');
    expect(thursdayMatch?.status).toBe('bonus');
    expect(thursdayMatch?.actual).toHaveLength(1);
  });

  it('should calculate performance metrics correctly', () => {
    const week = createMockWeek(1, '2024-11-04');
    const activities: StravaActivity[] = [
      createMockActivity(1, '2024-11-04T08:00:00Z', 5.0, 2700, 150),
      createMockActivity(2, '2024-11-05T08:00:00Z', 6.0, 3000, 165),
      createMockActivity(3, '2024-11-06T08:00:00Z', 4.0, 2400, 145),
      createMockActivity(4, '2024-11-08T08:00:00Z', 5.0, 2700, 148),
      createMockActivity(5, '2024-11-09T08:00:00Z', 10.0, 5400, 155),
    ];

    const result = matchStravaActivitiesToWeek(week, activities, 185);

    expect(result.performance.completedWorkouts).toBe(5);
    expect(result.performance.plannedWorkouts).toBe(5);
    expect(result.performance.completionRate).toBe(1.0);
    expect(result.performance.actualMiles).toBeCloseTo(30.0, 1);
    expect(result.performance.avgHeartRate).toBeGreaterThan(0);
  });

  it('should handle empty activity list', () => {
    const week = createMockWeek(1, '2024-11-04');
    const activities: StravaActivity[] = [];

    const result = matchStravaActivitiesToWeek(week, activities, 185);

    expect(result.matchedWorkouts).toHaveLength(7);
    expect(result.performance.completedWorkouts).toBe(0);
    expect(result.performance.actualMiles).toBe(0);
  });
});

// ===== RECOMMENDATION GENERATION TESTS =====

describe('generateRecommendation', () => {
  let completedWeek: WeekType;
  let nextWeek: WeekType;
  let allWeeks: WeekType[];

  beforeEach(() => {
    completedWeek = createMockWeek(1, '2024-10-28', 25);
    nextWeek = createMockWeek(2, '2024-11-04', 27);
    allWeeks = [completedWeek, nextWeek];
  });

  it('should return null when completion rate is high', () => {
    const performance = {
      plannedWorkouts: 5,
      completedWorkouts: 5,
      skippedWorkouts: 0,
      plannedMiles: 25,
      actualMiles: 25,
      completionRate: 1.0,
      totalElevation: 500,
      avgHeartRate: 155,
    };

    const recommendation = generateRecommendation(
      completedWeek,
      performance,
      nextWeek,
      allWeeks,
      [],
      185
    );

    expect(recommendation).toBeNull();
  });

  it('should generate recommendation when completion rate is low', () => {
    const performance = {
      plannedWorkouts: 5,
      completedWorkouts: 2,
      skippedWorkouts: 3,
      plannedMiles: 25,
      actualMiles: 12,
      completionRate: 0.4,
      totalElevation: 200,
      avgHeartRate: 150,
    };

    const recommendation = generateRecommendation(
      completedWeek,
      performance,
      nextWeek,
      allWeeks,
      [],
      185
    );

    expect(recommendation).not.toBeNull();
    expect(recommendation?.recommendation.nextWeekAdjustment.reductionPercent).toBeLessThan(0);
    expect(recommendation?.status).toBe('pending');
  });

  it('should not recommend adjustment if week already adjusted', () => {
    const adjustedNextWeek: WeekType = {
      ...nextWeek,
      hasBeenAdjusted: true,
      adjustmentHistory: [{
        appliedAt: '2024-11-03T12:00:00Z',
        reductionPercent: -10,
        reason: 'Previous adjustment',
      }],
    };

    const performance = {
      plannedWorkouts: 5,
      completedWorkouts: 2,
      skippedWorkouts: 3,
      plannedMiles: 25,
      actualMiles: 12,
      completionRate: 0.4,
      totalElevation: 200,
      avgHeartRate: 150,
    };

    const recommendation = generateRecommendation(
      completedWeek,
      performance,
      adjustedNextWeek,
      allWeeks,
      [],
      185
    );

    expect(recommendation).toBeNull();
  });

  it('should provide race week guidance when race detected', () => {
    const raceWeek: WeekType = {
      ...nextWeek,
      containsRaceDay: true,
      raceDetails: {
        distance: 'Marathon',
        isKeyRace: true,
      },
    };

    const performance = {
      plannedWorkouts: 5,
      completedWorkouts: 3,
      skippedWorkouts: 2,
      plannedMiles: 25,
      actualMiles: 15,
      completionRate: 0.6,
      totalElevation: 200,
      avgHeartRate: 150,
    };

    const recommendation = generateRecommendation(
      completedWeek,
      performance,
      raceWeek,
      allWeeks,
      [],
      185
    );

    expect(recommendation).not.toBeNull();
    expect(recommendation?.recommendation.nextWeekAdjustment.reductionPercent).toBe(0);
    expect(recommendation?.recommendation.reasoning).toContain('race');
  });

  it('should calculate appropriate reduction based on completion rate', () => {
    const testCases = [
      { completionRate: 0.2, expectedReductionMin: -15, expectedReductionMax: -10 },
      { completionRate: 0.4, expectedReductionMin: -12, expectedReductionMax: -8 },
      { completionRate: 0.6, expectedReductionMin: -10, expectedReductionMax: -6 },
    ];

    testCases.forEach(({ completionRate, expectedReductionMin, expectedReductionMax }) => {
      const performance = {
        plannedWorkouts: 5,
        completedWorkouts: Math.round(5 * completionRate),
        skippedWorkouts: 5 - Math.round(5 * completionRate),
        plannedMiles: 25,
        actualMiles: 25 * completionRate,
        completionRate,
        totalElevation: 200,
        avgHeartRate: 150,
      };

      const recommendation = generateRecommendation(
        completedWeek,
        performance,
        nextWeek,
        allWeeks,
        [],
        185
      );

      expect(recommendation).not.toBeNull();
      const reductionPercent = recommendation!.recommendation.nextWeekAdjustment.reductionPercent;
      expect(reductionPercent).toBeGreaterThanOrEqual(expectedReductionMin);
      expect(reductionPercent).toBeLessThanOrEqual(expectedReductionMax);
    });
  });

  it('should include intensity analysis in recommendation', () => {
    const activities: StravaActivity[] = [
      createMockActivity(1, '2024-10-28T08:00:00Z', 5.0, 2400, 175), // High HR
      createMockActivity(2, '2024-10-29T08:00:00Z', 6.0, 2700, 170), // High HR
      createMockActivity(3, '2024-10-30T08:00:00Z', 4.0, 2100, 168), // High HR
    ];

    const performance = {
      plannedWorkouts: 5,
      completedWorkouts: 3,
      skippedWorkouts: 2,
      plannedMiles: 25,
      actualMiles: 15,
      completionRate: 0.6,
      totalElevation: 200,
      avgHeartRate: 171,
    };

    const recommendation = generateRecommendation(
      completedWeek,
      performance,
      nextWeek,
      allWeeks,
      activities,
      185 // maxHR
    );

    expect(recommendation).not.toBeNull();
    expect(recommendation?.recommendation.reasoning).toBeDefined();
    // Should detect high intensity and recommend additional reduction
    expect(recommendation?.recommendation.nextWeekAdjustment.reductionPercent).toBeLessThan(-8);
  });

  it('should detect recommendation loop (3+ consecutive reductions)', () => {
    // Create 3 weeks with adjustments
    const week1: WeekType = {
      ...createMockWeek(1, '2024-10-14', 20),
      hasBeenAdjusted: true,
      adjustmentHistory: [{
        appliedAt: '2024-10-20T12:00:00Z',
        reductionPercent: -10,
        reason: 'Low completion rate',
      }],
    };

    const week2: WeekType = {
      ...createMockWeek(2, '2024-10-21', 18),
      hasBeenAdjusted: true,
      adjustmentHistory: [{
        appliedAt: '2024-10-27T12:00:00Z',
        reductionPercent: -10,
        reason: 'Low completion rate',
      }],
    };

    const week3: WeekType = {
      ...createMockWeek(3, '2024-10-28', 16),
      hasBeenAdjusted: true,
      adjustmentHistory: [{
        appliedAt: '2024-11-03T12:00:00Z',
        reductionPercent: -10,
        reason: 'Low completion rate',
      }],
    };

    const week4 = createMockWeek(4, '2024-11-04', 15);
    const allWeeksWithHistory = [week1, week2, week3, week4];

    const performance = {
      plannedWorkouts: 5,
      completedWorkouts: 2,
      skippedWorkouts: 3,
      plannedMiles: 16,
      actualMiles: 8,
      completionRate: 0.4,
      totalElevation: 100,
      avgHeartRate: 150,
    };

    const recommendation = generateRecommendation(
      week3,
      performance,
      week4,
      allWeeksWithHistory,
      [],
      185
    );

    expect(recommendation).not.toBeNull();
    expect(recommendation?.recommendation.reasoning).toContain('3 weeks in a row');
    expect(recommendation?.recommendation.nextWeekAdjustment.reductionPercent).toBe(-50); // Recovery week
  });
});

// ===== APPLY RECOMMENDATION TESTS =====

describe('applyRecommendation', () => {
  it('should update current and next week correctly', () => {
    const currentWeek = createMockWeek(1, '2024-10-28', 25);
    const nextWeek = createMockWeek(2, '2024-11-04', 27);

    const recommendation: CoachRecommendation = {
      id: 'rec_1_123',
      weekNumber: 1,
      generatedAt: '2024-11-03T12:00:00Z',
      status: 'pending',
      trigger: {
        type: 'incomplete_week',
        detectedAt: '2024-11-03T12:00:00Z',
      },
      analysis: {
        currentWeek: {
          plannedWorkouts: 5,
          completedWorkouts: 3,
          skippedWorkouts: 2,
          plannedMiles: 25,
          actualMiles: 15,
          completionRate: 0.6,
          totalElevation: 200,
          avgHeartRate: 150,
        },
      },
      recommendation: {
        reasoning: 'Reduce volume due to incomplete week',
        nextWeekAdjustment: {
          originalMiles: 27,
          adjustedMiles: 24.3,
          reductionPercent: -10,
          adjustedWorkouts: [],
        },
      },
    };

    const matchedWorkouts = currentWeek.days.map(day => ({
      day,
      status: day.workout ? 'completed' : 'planned' as const,
    }));

    const result = applyRecommendation(currentWeek, nextWeek, recommendation, matchedWorkouts);

    expect(result.updatedNextWeek.hasBeenAdjusted).toBe(true);
    expect(result.updatedNextWeek.adjustmentHistory).toHaveLength(1);
    expect(result.updatedNextWeek.totalMiles).toBeCloseTo(24.3, 1);
    expect(result.updatedNextWeek.originalTotalMiles).toBe(27);
  });

  it('should proportionally adjust workout distances', () => {
    const currentWeek = createMockWeek(1, '2024-10-28', 25);
    const nextWeek = createMockWeek(2, '2024-11-04', 30);

    const recommendation: CoachRecommendation = {
      id: 'rec_1_124',
      weekNumber: 1,
      generatedAt: '2024-11-03T12:00:00Z',
      status: 'pending',
      trigger: {
        type: 'incomplete_week',
        detectedAt: '2024-11-03T12:00:00Z',
      },
      analysis: {
        currentWeek: {
          plannedWorkouts: 5,
          completedWorkouts: 2,
          skippedWorkouts: 3,
          plannedMiles: 25,
          actualMiles: 12,
          completionRate: 0.4,
          totalElevation: 200,
          avgHeartRate: 150,
        },
      },
      recommendation: {
        reasoning: 'Reduce volume',
        nextWeekAdjustment: {
          originalMiles: 30,
          adjustedMiles: 27,
          reductionPercent: -10,
          adjustedWorkouts: [],
        },
      },
    };

    const matchedWorkouts = currentWeek.days.map(day => ({
      day,
      status: day.workout ? 'completed' : 'planned' as const,
    }));

    const result = applyRecommendation(currentWeek, nextWeek, recommendation, matchedWorkouts);

    // Check that all workout distances are reduced by 10%
    result.updatedNextWeek.days.forEach(day => {
      if (day.workout && day.workout.type !== 'Rest') {
        const originalDistance = day.workout.originalDistance!;
        const adjustedDistance = day.workout.distance!;
        expect(adjustedDistance).toBeCloseTo(originalDistance * 0.9, 1);
      }
    });
  });
});

// ===== UTILITY FUNCTIONS TESTS =====

describe('isWeekComplete', () => {
  it('should return true for completed weeks', () => {
    const pastWeek = createMockWeek(1, '2024-10-01');
    expect(isWeekComplete(pastWeek)).toBe(true);
  });

  it('should return false for current/future weeks', () => {
    const futureDate = format(addDays(new Date(), 7), 'yyyy-MM-dd');
    const futureWeek = createMockWeek(1, futureDate);
    expect(isWeekComplete(futureWeek)).toBe(false);
  });

  it('should return false for week that ended today', () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const thisWeek = createMockWeek(1, format(subDays(new Date(), 6), 'yyyy-MM-dd'));
    thisWeek.endDate = today;
    expect(isWeekComplete(thisWeek)).toBe(false);
  });
});

describe('getCurrentWeekNumber', () => {
  it('should return correct week number for current date', () => {
    const today = new Date();
    const weekStart = subDays(today, 3); // Started 3 days ago
    const weeks = [
      createMockWeek(1, format(weekStart, 'yyyy-MM-dd')),
      createMockWeek(2, format(addDays(weekStart, 7), 'yyyy-MM-dd')),
      createMockWeek(3, format(addDays(weekStart, 14), 'yyyy-MM-dd')),
    ];

    const currentWeekNumber = getCurrentWeekNumber(weeks);
    expect(currentWeekNumber).toBe(1);
  });

  it('should return first week number when no match found', () => {
    const pastDate = '2024-01-01';
    const weeks = [
      createMockWeek(1, pastDate),
      createMockWeek(2, '2024-01-08'),
    ];

    const currentWeekNumber = getCurrentWeekNumber(weeks);
    expect(currentWeekNumber).toBe(1);
  });

  it('should handle empty weeks array', () => {
    const currentWeekNumber = getCurrentWeekNumber([]);
    expect(currentWeekNumber).toBe(1);
  });
});

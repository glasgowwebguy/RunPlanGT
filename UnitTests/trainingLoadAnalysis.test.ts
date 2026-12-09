/**
 * Unit Tests for Training Load Analysis (TRIMP Model)
 *
 * Tests cover:
 * - Zone-based TRIMP calculation from HR streams
 * - Zone-based TRIMP calculation from average HR
 * - ATL/CTL/TSB calculations
 * - ACWR (Acute:Chronic Workload Ratio)
 * - Injury risk assessment
 * - Training load recommendations
 * - Load-based adjustments
 */

import { describe, it, expect } from 'vitest';
import {
  groupActivitiesByDay,
  calculateTrainingLoad,
  calculateTrainingLoadFromActivities,
  getWeeklyTRIMPHistory,
  predictOptimalTrainingWindow,
  canIncreaseVolume,
  getLoadBasedAdjustment,
  type DailyTRIMP,
  type LoadMetrics,
} from '../src/react-app/utils/trainingLoadAnalysis';
import {
  extractActivityFeatures,
  calculateZoneTRIMPFromStream,
  calculateZoneTRIMPFromAverage,
  isHardWorkout,
  calculateConsecutiveHardDays,
  type ActivityFeatures,
} from '../src/react-app/utils/activityFeatures';
import type { StravaActivity } from '../src/react-app/shared/recommendationTypes';
import { subDays, format } from 'date-fns';

// ===== TEST DATA HELPERS =====

function createMockActivity(
  id: number,
  daysAgo: number,
  distanceMiles: number,
  movingTimeSec: number,
  avgHR?: number,
  maxHR?: number
): StravaActivity {
  const date = subDays(new Date(), daysAgo);
  const dateStr = date.toISOString();

  return {
    id,
    name: `Run ${id}`,
    distance: distanceMiles * 1609.34, // Convert to meters
    moving_time: movingTimeSec,
    elapsed_time: movingTimeSec + 120,
    type: 'Run',
    start_date: dateStr,
    start_date_local: dateStr,
    average_heartrate: avgHR,
    max_heartrate: maxHR || (avgHR ? avgHR + 15 : undefined),
    total_elevation_gain: 100,
  };
}

function createMockHRStream(avgHR: number, durationSec: number, variation: number = 5): number[] {
  const stream: number[] = [];
  for (let i = 0; i < durationSec; i++) {
    // Add some variation to simulate real HR data
    const hr = avgHR + (Math.random() * variation * 2 - variation);
    stream.push(Math.round(hr));
  }
  return stream;
}

// ===== ZONE-BASED TRIMP FROM STREAM TESTS =====

describe('calculateZoneTRIMPFromStream', () => {
  const maxHR = 185;

  it('should calculate TRIMP correctly for Zone 2 workout', () => {
    // Zone 2: 60-70% of max HR (111-129 bpm for maxHR=185)
    const avgHR = 120; // ~65% of max HR
    const durationMin = 60; // 60 minutes
    const hrStream = createMockHRStream(avgHR, durationMin * 60, 3);

    const trimp = calculateZoneTRIMPFromStream(hrStream, maxHR);

    // Zone 2 = 2 points per minute, so 60 min × 2 = 120 points (approximately)
    expect(trimp).toBeGreaterThan(100);
    expect(trimp).toBeLessThan(140);
  });

  it('should calculate TRIMP correctly for Zone 4 interval workout', () => {
    // Zone 4: 80-90% of max HR (148-166 bpm for maxHR=185)
    const avgHR = 160; // ~86% of max HR
    const durationMin = 30; // 30 minutes
    const hrStream = createMockHRStream(avgHR, durationMin * 60, 5);

    const trimp = calculateZoneTRIMPFromStream(hrStream, maxHR);

    // Zone 4 = 4 points per minute, so 30 min × 4 = 120 points (approximately)
    expect(trimp).toBeGreaterThan(100);
    expect(trimp).toBeLessThan(140);
  });

  it('should calculate TRIMP correctly for mixed-zone workout', () => {
    const durationMin = 60;
    const hrStream: number[] = [];

    // 20 min warmup in Zone 2 (120 bpm = 65% of 185)
    hrStream.push(...Array(20 * 60).fill(120));

    // 30 min main set in Zone 4 (160 bpm = 86% of 185)
    hrStream.push(...Array(30 * 60).fill(160));

    // 10 min cooldown in Zone 2 (115 bpm = 62% of 185)
    hrStream.push(...Array(10 * 60).fill(115));

    const trimp = calculateZoneTRIMPFromStream(hrStream, maxHR);

    // Expected: (20 × 2) + (30 × 4) + (10 × 2) = 40 + 120 + 20 = 180 points
    expect(trimp).toBeGreaterThan(170);
    expect(trimp).toBeLessThan(190);
  });

  it('should handle empty HR stream', () => {
    const trimp = calculateZoneTRIMPFromStream([], maxHR);
    expect(trimp).toBe(0);
  });

  it('should skip invalid HR data points', () => {
    const hrStream = [0, -5, 120, 125, null as any, undefined as any, 130];
    const trimp = calculateZoneTRIMPFromStream(hrStream, maxHR);

    // Should only count the 3 valid points (120, 125, 130) in Zone 2
    // 3 seconds × (2/60) = 0.1 points
    expect(trimp).toBeGreaterThan(0);
    expect(trimp).toBeLessThan(1);
  });

  it('should handle Zone 5 (90-100% max HR) correctly', () => {
    // Zone 5: 90-100% of max HR (166-185 bpm for maxHR=185)
    const avgHR = 175; // ~95% of max HR
    const durationMin = 10; // 10 minutes high intensity
    const hrStream = createMockHRStream(avgHR, durationMin * 60, 3);

    const trimp = calculateZoneTRIMPFromStream(hrStream, maxHR);

    // Zone 5 = 5 points per minute, so 10 min × 5 = 50 points (approximately)
    expect(trimp).toBeGreaterThan(45);
    expect(trimp).toBeLessThan(55);
  });
});

// ===== ZONE-BASED TRIMP FROM AVERAGE HR TESTS =====

describe('calculateZoneTRIMPFromAverage', () => {
  const maxHR = 185;

  it('should calculate TRIMP for Zone 2 easy run', () => {
    const avgHR = 120; // ~65% of max HR (Zone 2)
    const durationMin = 60;

    const trimp = calculateZoneTRIMPFromAverage(avgHR, maxHR, durationMin * 60);

    // Zone 2 = 2 points per minute, so 60 × 2 = 120 points
    expect(trimp).toBe(120);
  });

  it('should calculate TRIMP for Zone 4 tempo run', () => {
    const avgHR = 160; // ~86% of max HR (Zone 4)
    const durationMin = 40;

    const trimp = calculateZoneTRIMPFromAverage(avgHR, maxHR, durationMin * 60);

    // Zone 4 = 4 points per minute, so 40 × 4 = 160 points
    expect(trimp).toBe(160);
  });

  it('should handle invalid inputs', () => {
    expect(calculateZoneTRIMPFromAverage(0, maxHR, 3600)).toBe(0);
    expect(calculateZoneTRIMPFromAverage(120, maxHR, 0)).toBe(0);
    expect(calculateZoneTRIMPFromAverage(-10, maxHR, 3600)).toBe(0);
  });

  it('should categorize HR zones correctly', () => {
    const durationMin = 30;

    const testCases = [
      { avgHR: 100, expectedZone: 1, expectedTrimp: 30 },  // 54% = Zone 1
      { avgHR: 120, expectedZone: 2, expectedTrimp: 60 },  // 65% = Zone 2
      { avgHR: 140, expectedZone: 3, expectedTrimp: 90 },  // 76% = Zone 3
      { avgHR: 160, expectedZone: 4, expectedTrimp: 120 }, // 86% = Zone 4
      { avgHR: 175, expectedZone: 5, expectedTrimp: 150 }, // 95% = Zone 5
    ];

    testCases.forEach(({ avgHR, expectedZone, expectedTrimp }) => {
      const trimp = calculateZoneTRIMPFromAverage(avgHR, maxHR, durationMin * 60);
      expect(trimp).toBe(expectedTrimp);
    });
  });
});

// ===== ACTIVITY FEATURES EXTRACTION TESTS =====

describe('extractActivityFeatures', () => {
  const maxHR = 185;

  it('should extract features with HR stream', () => {
    const activity = createMockActivity(1, 1, 6.0, 3600, 150, 170);
    const hrStream = createMockHRStream(150, 3600);

    const features = extractActivityFeatures(activity, maxHR, hrStream);

    expect(features.distanceMiles).toBeCloseTo(6.0, 1);
    expect(features.movingTimeSec).toBe(3600);
    expect(features.avgHr).toBe(150);
    expect(features.trimp).toBeGreaterThan(0);
    expect(features.trimpMethod).toBe('stream');
  });

  it('should extract features with average HR only', () => {
    const activity = createMockActivity(1, 1, 5.0, 3000, 155, 172);

    const features = extractActivityFeatures(activity, maxHR);

    expect(features.distanceMiles).toBeCloseTo(5.0, 1);
    expect(features.avgHr).toBe(155);
    expect(features.trimp).toBeGreaterThan(0);
    expect(features.trimpMethod).toBe('average');
  });

  it('should estimate TRIMP when no HR data available', () => {
    const activity = createMockActivity(1, 1, 5.0, 2700);

    const features = extractActivityFeatures(activity, maxHR);

    expect(features.trimp).toBeGreaterThan(0);
    expect(features.trimpMethod).toBe('estimated');
    expect(features.avgHr).toBeUndefined();
  });

  it('should calculate pace correctly', () => {
    const activity = createMockActivity(1, 1, 5.0, 2400); // 5 miles in 40 min = 8:00/mile

    const features = extractActivityFeatures(activity, maxHR);

    expect(features.averagePacePerMile).toBeCloseTo(8.0, 1);
  });

  it('should calculate intensity factor correctly', () => {
    const activity = createMockActivity(1, 1, 5.0, 3000, 140, 160);

    const features = extractActivityFeatures(activity, maxHR);

    // 140 bpm = 75.6% of 185 maxHR
    expect(features.intensityFactor).toBeGreaterThan(0.6);
    expect(features.intensityFactor).toBeLessThan(0.8);
  });
});

// ===== TRAINING LOAD CALCULATION TESTS =====

describe('groupActivitiesByDay', () => {
  it('should group activities by date correctly', () => {
    const activities = [
      createMockActivity(1, 1, 5.0, 3000, 150),
      createMockActivity(2, 1, 3.0, 1800, 145), // Same day as activity 1
      createMockActivity(3, 2, 6.0, 3600, 155),
      createMockActivity(4, 4, 4.0, 2400, 148),
    ];

    const dailyHistory = groupActivitiesByDay(activities, 185, 7);

    expect(dailyHistory).toHaveLength(7);

    // Find day with 2 activities
    const dayWithMultiple = dailyHistory.find(d => d.trimp > 0 && d.distanceMiles > 7);
    expect(dayWithMultiple).toBeDefined();
    expect(dayWithMultiple!.distanceMiles).toBeCloseTo(8.0, 1);
  });

  it('should initialize all days with zero TRIMP', () => {
    const activities: StravaActivity[] = [];

    const dailyHistory = groupActivitiesByDay(activities, 185, 7);

    expect(dailyHistory).toHaveLength(7);
    dailyHistory.forEach(day => {
      expect(day.trimp).toBe(0);
      expect(day.distanceMiles).toBe(0);
    });
  });

  it('should exclude activities outside date range', () => {
    const activities = [
      createMockActivity(1, 1, 5.0, 3000, 150),
      createMockActivity(2, 50, 6.0, 3600, 155), // 50 days ago (outside 42-day window)
    ];

    const dailyHistory = groupActivitiesByDay(activities, 185, 42);

    expect(dailyHistory).toHaveLength(42);

    // Should only have TRIMP from the recent activity
    const nonZeroDays = dailyHistory.filter(d => d.trimp > 0);
    expect(nonZeroDays).toHaveLength(1);
  });
});

describe('calculateTrainingLoad', () => {
  it('should return minimal metrics for insufficient data', () => {
    const dailyHistory: DailyTRIMP[] = [
      { date: '2024-11-01', trimp: 50, distanceMiles: 5 },
      { date: '2024-11-02', trimp: 0, distanceMiles: 0 },
      { date: '2024-11-03', trimp: 60, distanceMiles: 6 },
    ];

    const metrics = calculateTrainingLoad(dailyHistory);

    expect(metrics.acute).toBe(0);
    expect(metrics.chronic).toBe(0);
    expect(metrics.tsb).toBe(0);
    expect(metrics.acwr).toBe(1);
    expect(metrics.injuryRisk).toBe('low');
    expect(metrics.recommendations).toContain('Not enough data');
  });

  it('should calculate ATL correctly (7-day exponential weighted moving average)', () => {
    // Create 7 days of consistent training (50 TRIMP per day)
    const dailyHistory: DailyTRIMP[] = Array.from({ length: 7 }, (_, i) => ({
      date: format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'),
      trimp: 50,
      distanceMiles: 5,
    }));

    const metrics = calculateTrainingLoad(dailyHistory);

    // ATL should be close to 50 (the daily average)
    expect(metrics.acute).toBeGreaterThan(40);
    expect(metrics.acute).toBeLessThan(60);
  });

  it('should calculate CTL correctly (42-day exponential weighted moving average)', () => {
    // Create 42 days of consistent training
    const dailyHistory: DailyTRIMP[] = Array.from({ length: 42 }, (_, i) => ({
      date: format(subDays(new Date(), 41 - i), 'yyyy-MM-dd'),
      trimp: 50,
      distanceMiles: 5,
    }));

    const metrics = calculateTrainingLoad(dailyHistory);

    // CTL should be close to 50 (the daily average)
    expect(metrics.chronic).toBeGreaterThan(40);
    expect(metrics.chronic).toBeLessThan(60);
  });

  it('should calculate TSB correctly (CTL - ATL)', () => {
    // Build fitness over 42 days, then taper in last 7 days
    const dailyHistory: DailyTRIMP[] = [
      // 35 days of higher load (60 TRIMP/day)
      ...Array.from({ length: 35 }, (_, i) => ({
        date: format(subDays(new Date(), 41 - i), 'yyyy-MM-dd'),
        trimp: 60,
        distanceMiles: 6,
      })),
      // Last 7 days of lower load (30 TRIMP/day) - taper
      ...Array.from({ length: 7 }, (_, i) => ({
        date: format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'),
        trimp: 30,
        distanceMiles: 3,
      })),
    ];

    const metrics = calculateTrainingLoad(dailyHistory);

    // After taper: CTL should be higher than ATL, so TSB should be positive
    expect(metrics.tsb).toBeGreaterThan(0);
  });

  it('should calculate ACWR correctly', () => {
    // Consistent training for 42 days
    const dailyHistory: DailyTRIMP[] = Array.from({ length: 42 }, (_, i) => ({
      date: format(subDays(new Date(), 41 - i), 'yyyy-MM-dd'),
      trimp: 50,
      distanceMiles: 5,
    }));

    const metrics = calculateTrainingLoad(dailyHistory);

    // ACWR should be close to 1.0 for consistent training
    expect(metrics.acwr).toBeGreaterThan(0.9);
    expect(metrics.acwr).toBeLessThan(1.1);
    expect(metrics.injuryRisk).toBe('low');
  });

  it('should detect high injury risk when ACWR > 1.5', () => {
    // Build moderate base, then spike volume sharply
    const dailyHistory: DailyTRIMP[] = [
      // 35 days of moderate load (40 TRIMP/day)
      ...Array.from({ length: 35 }, (_, i) => ({
        date: format(subDays(new Date(), 41 - i), 'yyyy-MM-dd'),
        trimp: 40,
        distanceMiles: 4,
      })),
      // Last 7 days of very high load (100 TRIMP/day) - too much too soon
      ...Array.from({ length: 7 }, (_, i) => ({
        date: format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'),
        trimp: 100,
        distanceMiles: 10,
      })),
    ];

    const metrics = calculateTrainingLoad(dailyHistory);

    expect(metrics.acwr).toBeGreaterThan(1.5);
    expect(metrics.injuryRisk).toBe('very-high');
    expect(metrics.recommendations.some(r => r.includes('overtraining'))).toBe(true);
  });

  it('should detect fatigue when TSB < -10', () => {
    // High volume for 42 days without rest
    const dailyHistory: DailyTRIMP[] = Array.from({ length: 42 }, (_, i) => {
      const daysAgo = 41 - i;
      // Increasing load over time
      const trimp = 50 + (35 - daysAgo) * 2;
      return {
        date: format(subDays(new Date(), daysAgo), 'yyyy-MM-dd'),
        trimp,
        distanceMiles: trimp / 10,
      };
    });

    const metrics = calculateTrainingLoad(dailyHistory);

    expect(metrics.tsb).toBeLessThan(-10);
    expect(metrics.recommendations.some(r => r.includes('atigued'))).toBe(true);
  });

  it('should detect increasing trend', () => {
    const dailyHistory: DailyTRIMP[] = [
      // Previous 7 days: 30 TRIMP/day
      ...Array.from({ length: 7 }, (_, i) => ({
        date: format(subDays(new Date(), 13 - i), 'yyyy-MM-dd'),
        trimp: 30,
        distanceMiles: 3,
      })),
      // Recent 7 days: 50 TRIMP/day
      ...Array.from({ length: 7 }, (_, i) => ({
        date: format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'),
        trimp: 50,
        distanceMiles: 5,
      })),
    ];

    const metrics = calculateTrainingLoad(dailyHistory);

    expect(metrics.trend).toBe('increasing');
  });

  it('should detect decreasing trend', () => {
    const dailyHistory: DailyTRIMP[] = [
      // Previous 7 days: 60 TRIMP/day
      ...Array.from({ length: 7 }, (_, i) => ({
        date: format(subDays(new Date(), 13 - i), 'yyyy-MM-dd'),
        trimp: 60,
        distanceMiles: 6,
      })),
      // Recent 7 days: 30 TRIMP/day
      ...Array.from({ length: 7 }, (_, i) => ({
        date: format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'),
        trimp: 30,
        distanceMiles: 3,
      })),
    ];

    const metrics = calculateTrainingLoad(dailyHistory);

    expect(metrics.trend).toBe('decreasing');
  });
});

// ===== HELPER FUNCTIONS TESTS =====

describe('isHardWorkout', () => {
  it('should identify hard workout by intensity factor', () => {
    const features: ActivityFeatures = {
      localDate: '2024-11-01',
      distanceMiles: 5,
      distanceMeters: 8046.72,
      movingTimeSec: 2400,
      elapsedTimeSec: 2520,
      averagePacePerMile: 8.0,
      averagePacePerKm: 5.0,
      avgHR: 165, // High HR
      maxHr: 180,
      intensityFactor: 0.85, // High intensity (>0.75)
      trimp: 150,
      trimpMethod: 'average',
      elevationGainMeters: 100,
      elevationGainFeet: 328,
      activityType: 'Run',
      activityName: 'Tempo Run',
      activityId: 1,
    };

    expect(isHardWorkout(features)).toBe(true);
  });

  it('should identify hard workout by fast pace', () => {
    const features: ActivityFeatures = {
      localDate: '2024-11-01',
      distanceMiles: 5,
      distanceMeters: 8046.72,
      movingTimeSec: 2100,
      elapsedTimeSec: 2220,
      averagePacePerMile: 7.0, // Fast pace (<8:00/mile)
      averagePacePerKm: 4.35,
      intensityFactor: 0.7,
      trimp: 120,
      trimpMethod: 'estimated',
      elevationGainMeters: 50,
      elevationGainFeet: 164,
      activityType: 'Run',
      activityName: 'Speed Work',
      activityId: 2,
    };

    expect(isHardWorkout(features)).toBe(true);
  });

  it('should identify easy workout', () => {
    const features: ActivityFeatures = {
      localDate: '2024-11-01',
      distanceMiles: 5,
      distanceMeters: 8046.72,
      movingTimeSec: 3000,
      elapsedTimeSec: 3120,
      averagePacePerMile: 10.0, // Easy pace
      averagePacePerKm: 6.21,
      avgHR: 135,
      maxHr: 150,
      intensityFactor: 0.6, // Low intensity
      trimp: 100,
      trimpMethod: 'average',
      elevationGainMeters: 30,
      elevationGainFeet: 98,
      activityType: 'Run',
      activityName: 'Easy Run',
      activityId: 3,
    };

    expect(isHardWorkout(features)).toBe(false);
  });
});

describe('calculateConsecutiveHardDays', () => {
  const maxHR = 185;

  it('should count consecutive hard days correctly', () => {
    const activities = [
      createMockActivity(1, 0, 5.0, 2400, 170), // Today - hard
      createMockActivity(2, 1, 6.0, 2700, 168), // Yesterday - hard
      createMockActivity(3, 2, 4.0, 2100, 165), // 2 days ago - hard
      createMockActivity(4, 3, 5.0, 3000, 140), // 3 days ago - easy (stops count)
    ];

    const consecutive = calculateConsecutiveHardDays(activities, maxHR);

    expect(consecutive).toBe(3);
  });

  it('should return 0 when most recent workout is easy', () => {
    const activities = [
      createMockActivity(1, 0, 5.0, 3000, 140), // Today - easy
      createMockActivity(2, 1, 6.0, 2700, 168), // Yesterday - hard
    ];

    const consecutive = calculateConsecutiveHardDays(activities, maxHR);

    expect(consecutive).toBe(0);
  });

  it('should handle empty activity list', () => {
    const consecutive = calculateConsecutiveHardDays([], maxHR);

    expect(consecutive).toBe(0);
  });
});

// ===== LOAD-BASED RECOMMENDATIONS TESTS =====

describe('getLoadBasedAdjustment', () => {
  it('should recommend reduction for very high ACWR', () => {
    const metrics: LoadMetrics = {
      acute: 80,
      chronic: 50,
      tsb: -30,
      ratio: 1.6,
      acwr: 1.6,
      trend: 'increasing',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'very-high',
      recommendations: [],
    };

    const adjustment = getLoadBasedAdjustment(metrics);

    expect(adjustment.adjustmentPercent).toBe(-15);
    expect(adjustment.reasoning).toContain('Very high');
  });

  it('should recommend reduction for high ACWR', () => {
    const metrics: LoadMetrics = {
      acute: 70,
      chronic: 50,
      tsb: -15,
      ratio: 1.4,
      acwr: 1.4,
      trend: 'increasing',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'high',
      recommendations: [],
    };

    const adjustment = getLoadBasedAdjustment(metrics);

    expect(adjustment.adjustmentPercent).toBe(-10);
    expect(adjustment.reasoning).toContain('High');
  });

  it('should recommend reduction for severe fatigue', () => {
    const metrics: LoadMetrics = {
      acute: 70,
      chronic: 45,
      tsb: -25,
      ratio: 1.55,
      acwr: 1.55,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'high',
      recommendations: [],
    };

    const adjustment = getLoadBasedAdjustment(metrics);

    expect(adjustment.adjustmentPercent).toBe(-15);
    expect(adjustment.reasoning).toContain('Severely fatigued');
  });

  it('should recommend increase when fresh and undertrained', () => {
    const metrics: LoadMetrics = {
      acute: 35,
      chronic: 50,
      tsb: 15,
      ratio: 0.7,
      acwr: 0.7,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: [],
    };

    const adjustment = getLoadBasedAdjustment(metrics);

    expect(adjustment.adjustmentPercent).toBe(5);
    expect(adjustment.reasoning).toContain('Fresh and undertrained');
  });

  it('should recommend no adjustment for optimal load', () => {
    const metrics: LoadMetrics = {
      acute: 50,
      chronic: 48,
      tsb: -2,
      ratio: 1.04,
      acwr: 1.04,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: [],
    };

    const adjustment = getLoadBasedAdjustment(metrics);

    expect(adjustment.adjustmentPercent).toBe(0);
    expect(adjustment.reasoning).toContain('Optimal');
  });
});

describe('canIncreaseVolume', () => {
  it('should allow increase when conditions are optimal', () => {
    const metrics: LoadMetrics = {
      acute: 45,
      chronic: 50,
      tsb: 5,
      ratio: 0.9,
      acwr: 0.9,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: [],
    };

    expect(canIncreaseVolume(metrics)).toBe(true);
  });

  it('should not allow increase when ACWR is high', () => {
    const metrics: LoadMetrics = {
      acute: 60,
      chronic: 50,
      tsb: -10,
      ratio: 1.25,
      acwr: 1.25,
      trend: 'increasing',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'moderate',
      recommendations: [],
    };

    expect(canIncreaseVolume(metrics)).toBe(false);
  });

  it('should not allow increase when fatigued', () => {
    const metrics: LoadMetrics = {
      acute: 55,
      chronic: 50,
      tsb: -12,
      ratio: 1.1,
      acwr: 1.1,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: [],
    };

    expect(canIncreaseVolume(metrics)).toBe(false);
  });

  it('should not allow increase when injury risk is high', () => {
    const metrics: LoadMetrics = {
      acute: 70,
      chronic: 50,
      tsb: -20,
      ratio: 1.4,
      acwr: 1.4,
      trend: 'increasing',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'high',
      recommendations: [],
    };

    expect(canIncreaseVolume(metrics)).toBe(false);
  });
});

describe('predictOptimalTrainingWindow', () => {
  it('should identify current optimal window', () => {
    const metrics: LoadMetrics = {
      acute: 50,
      chronic: 48,
      tsb: -2,
      ratio: 1.04,
      acwr: 1.04,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: [],
    };

    const prediction = predictOptimalTrainingWindow(metrics);

    expect(prediction.daysUntilOptimal).toBe(0);
    expect(prediction.recommendation).toContain('optimal');
  });

  it('should estimate recovery days when fatigued', () => {
    const metrics: LoadMetrics = {
      acute: 70,
      chronic: 50,
      tsb: -20,
      ratio: 1.4,
      acwr: 1.4,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'high',
      recommendations: [],
    };

    const prediction = predictOptimalTrainingWindow(metrics);

    expect(prediction.daysUntilOptimal).toBeGreaterThan(0);
    expect(prediction.recommendation).toContain('days');
  });

  it('should recommend high-intensity when fresh', () => {
    const metrics: LoadMetrics = {
      acute: 35,
      chronic: 50,
      tsb: 15,
      ratio: 0.7,
      acwr: 0.7,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: [],
    };

    const prediction = predictOptimalTrainingWindow(metrics);

    expect(prediction.daysUntilOptimal).toBe(0);
    expect(prediction.recommendation).toContain('high-intensity');
  });
});

describe('getWeeklyTRIMPHistory', () => {
  it('should aggregate daily TRIMP into weekly totals', () => {
    // Create 56 days of data (8 weeks)
    const dailyHistory: DailyTRIMP[] = Array.from({ length: 56 }, (_, i) => ({
      date: format(subDays(new Date(), 55 - i), 'yyyy-MM-dd'),
      trimp: 50,
      distanceMiles: 5,
    }));

    const weeklyHistory = getWeeklyTRIMPHistory(dailyHistory, 8);

    expect(weeklyHistory).toHaveLength(8);
    weeklyHistory.forEach(week => {
      expect(week.trimp).toBeCloseTo(350, 0); // 7 days × 50 TRIMP
      expect(week.miles).toBeCloseTo(35, 0); // 7 days × 5 miles
    });
  });

  it('should handle partial weeks', () => {
    const dailyHistory: DailyTRIMP[] = Array.from({ length: 10 }, (_, i) => ({
      date: format(subDays(new Date(), 9 - i), 'yyyy-MM-dd'),
      trimp: 50,
      distanceMiles: 5,
    }));

    const weeklyHistory = getWeeklyTRIMPHistory(dailyHistory, 2);

    expect(weeklyHistory).toHaveLength(1); // Only 1 complete week
  });
});

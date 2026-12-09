import { describe, it, expect } from 'vitest';
import {
  calculateIntensityFactor,
  calculateTRIMP,
  estimateHRZones,
  isHardWorkout,
  calculateConsecutiveHardDays,
  extractActivityFeatures,
} from '@/react-app/utils/activityFeatures';
import type { StravaActivity } from '@/shared/recommendationTypes';

describe('activityFeatures', () => {
  describe('calculateIntensityFactor', () => {
    it('should calculate intensity factor correctly', () => {
      // Test case: avgHR=150, maxHR=185, restingHR=60
      // Expected: (150-60)/(185-60) = 90/125 = 0.72
      const intensity = calculateIntensityFactor(150, 185, 60);
      expect(intensity).toBeCloseTo(0.72, 2);
    });

    it('should handle edge case: avgHR equals restingHR', () => {
      const intensity = calculateIntensityFactor(60, 185, 60);
      expect(intensity).toBe(0);
    });

    it('should handle edge case: avgHR equals maxHR', () => {
      const intensity = calculateIntensityFactor(185, 185, 60);
      expect(intensity).toBe(1);
    });

    it('should cap intensity at 0 for avgHR below restingHR', () => {
      const intensity = calculateIntensityFactor(50, 185, 60);
      expect(intensity).toBe(0);
    });

    it('should cap intensity at 1 for avgHR above maxHR', () => {
      const intensity = calculateIntensityFactor(200, 185, 60);
      expect(intensity).toBe(1);
    });

    it('should use default resting HR of 60', () => {
      const intensity = calculateIntensityFactor(150, 185);
      expect(intensity).toBeCloseTo(0.72, 2);
    });
  });

  describe('calculateTRIMP', () => {
    it('should calculate TRIMP using Edwards formula', () => {
      // Test case: 30min run at 150 bpm (intensity=0.72)
      // TRIMP = 30 * 0.72 * e^(1.92 * 0.72)
      // TRIMP = 30 * 0.72 * e^1.3824
      // TRIMP = 30 * 0.72 * 3.985 ≈ 86.1
      const trimp = calculateTRIMP(1800, 150, 185, 60); // 1800 sec = 30 min
      expect(trimp).toBeCloseTo(86.1, 0);
    });

    it('should handle zero duration', () => {
      const trimp = calculateTRIMP(0, 150, 185, 60);
      expect(trimp).toBe(0);
    });

    it('should handle resting heart rate workout', () => {
      // Intensity = 0, so TRIMP should be very low
      const trimp = calculateTRIMP(1800, 60, 185, 60);
      expect(trimp).toBeCloseTo(0, 0);
    });

    it('should handle max heart rate workout', () => {
      // Intensity = 1, maximum TRIMP
      // 30 min * 1.0 * e^1.92 ≈ 30 * 6.82 = 204.6
      const trimp = calculateTRIMP(1800, 185, 185, 60);
      expect(trimp).toBeGreaterThan(200);
    });

    it('should use default resting HR', () => {
      const trimp = calculateTRIMP(1800, 150, 185);
      expect(trimp).toBeCloseTo(86.1, 0);
    });
  });

  describe('estimateHRZones', () => {
    it('should estimate HR zones for easy run (avgHR=140)', () => {
      const zones = estimateHRZones(140, 185, 60);

      // Easy run should be mostly Z2-Z3
      expect(zones.zone1 + zones.zone2 + zones.zone3).toBeGreaterThan(80);
      expect(zones.zone4 + zones.zone5).toBeLessThan(20);
    });

    it('should estimate HR zones for threshold run (avgHR=165)', () => {
      const zones = estimateHRZones(165, 185, 60);

      // Threshold should be mostly Z3-Z4
      expect(zones.zone3 + zones.zone4).toBeGreaterThan(60);
    });

    it('should estimate HR zones for hard interval run (avgHR=175)', () => {
      const zones = estimateHRZones(175, 185, 60);

      // Hard intervals should have significant Z4-Z5
      expect(zones.zone4 + zones.zone5).toBeGreaterThan(50);
    });

    it('should have all zones sum to 100', () => {
      const zones = estimateHRZones(150, 185, 60);
      const total = zones.zone1 + zones.zone2 + zones.zone3 + zones.zone4 + zones.zone5;
      expect(total).toBeCloseTo(100, 0);
    });

    it('should handle resting HR edge case', () => {
      const zones = estimateHRZones(60, 185, 60);
      // Should be 100% in zone 1
      expect(zones.zone1).toBe(100);
      expect(zones.zone2 + zones.zone3 + zones.zone4 + zones.zone5).toBe(0);
    });

    it('should handle max HR edge case', () => {
      const zones = estimateHRZones(185, 185, 60);
      // Should be 100% in zone 5
      expect(zones.zone5).toBe(100);
      expect(zones.zone1 + zones.zone2 + zones.zone3 + zones.zone4).toBe(0);
    });

    it('should use default resting HR', () => {
      const zones = estimateHRZones(140, 185);
      expect(zones.zone1 + zones.zone2 + zones.zone3 + zones.zone4 + zones.zone5).toBe(100);
    });
  });

  describe('isHardWorkout', () => {
    it('should detect hard workout by intensity (>0.75)', () => {
      const features = {
        localDate: '2025-11-05',
        distanceMiles: 5,
        movingTimeSec: 2400,
        avgHr: 170,
        maxHr: 185,
        intensityFactor: 0.88, // High intensity
        trimp: 120,
        averagePacePerMile: 9.0,
        elevationGainMeters: 50,
      };

      expect(isHardWorkout(features)).toBe(true);
    });

    it('should detect hard workout by pace (<8:00/mi)', () => {
      const features = {
        localDate: '2025-11-05',
        distanceMiles: 5,
        movingTimeSec: 2400,
        intensityFactor: 0.65, // Low-moderate intensity
        trimp: 80,
        averagePacePerMile: 7.5, // Fast pace
        elevationGainMeters: 50,
      };

      expect(isHardWorkout(features)).toBe(true);
    });

    it('should detect hard workout by HR zones (Z4+Z5 > 40%)', () => {
      const features = {
        localDate: '2025-11-05',
        distanceMiles: 5,
        movingTimeSec: 2400,
        intensityFactor: 0.70,
        trimp: 85,
        averagePacePerMile: 8.5,
        hrZones: {
          zone1: 5,
          zone2: 15,
          zone3: 35,
          zone4: 30,
          zone5: 15, // Z4+Z5 = 45% > 40%
        },
        elevationGainMeters: 50,
      };

      expect(isHardWorkout(features)).toBe(true);
    });

    it('should NOT detect easy workout as hard', () => {
      const features = {
        localDate: '2025-11-05',
        distanceMiles: 5,
        movingTimeSec: 2700, // Slower
        intensityFactor: 0.60, // Easy intensity
        trimp: 70,
        averagePacePerMile: 9.5, // Easy pace
        hrZones: {
          zone1: 10,
          zone2: 60,
          zone3: 25,
          zone4: 5,
          zone5: 0, // Z4+Z5 = 5% < 40%
        },
        elevationGainMeters: 50,
      };

      expect(isHardWorkout(features)).toBe(false);
    });

    it('should handle missing HR zones', () => {
      const features = {
        localDate: '2025-11-05',
        distanceMiles: 5,
        movingTimeSec: 2400,
        intensityFactor: 0.65,
        trimp: 80,
        averagePacePerMile: 8.5,
        elevationGainMeters: 50,
      };

      // Should still evaluate based on intensity and pace
      expect(isHardWorkout(features)).toBe(false);
    });
  });

  describe('calculateConsecutiveHardDays', () => {
    it('should count 3 consecutive hard days', () => {
      const activities: StravaActivity[] = [
        {
          id: 1,
          name: 'Hard Run 1',
          start_date_local: '2025-11-01T07:00:00Z',
          distance: 8046.72, // 5 miles
          moving_time: 2100, // 7:00/mi pace
          average_heartrate: 170,
          max_heartrate: 185,
        },
        {
          id: 2,
          name: 'Hard Run 2',
          start_date_local: '2025-11-02T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 168,
          max_heartrate: 185,
        },
        {
          id: 3,
          name: 'Hard Run 3',
          start_date_local: '2025-11-03T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 172,
          max_heartrate: 185,
        },
        {
          id: 4,
          name: 'Easy Run',
          start_date_local: '2025-11-04T07:00:00Z',
          distance: 8046.72,
          moving_time: 2700, // 9:00/mi easy pace
          average_heartrate: 140,
          max_heartrate: 185,
        },
      ];

      const consecutive = calculateConsecutiveHardDays(activities, 185);
      expect(consecutive).toBe(3);
    });

    it('should reset count on easy day', () => {
      const activities: StravaActivity[] = [
        {
          id: 1,
          name: 'Hard Run 1',
          start_date_local: '2025-11-01T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 170,
          max_heartrate: 185,
        },
        {
          id: 2,
          name: 'Easy Run',
          start_date_local: '2025-11-02T07:00:00Z',
          distance: 8046.72,
          moving_time: 2700,
          average_heartrate: 140,
          max_heartrate: 185,
        },
        {
          id: 3,
          name: 'Hard Run 2',
          start_date_local: '2025-11-03T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 172,
          max_heartrate: 185,
        },
      ];

      const consecutive = calculateConsecutiveHardDays(activities, 185);
      expect(consecutive).toBe(1); // Only the last hard run
    });

    it('should handle empty activities', () => {
      const consecutive = calculateConsecutiveHardDays([], 185);
      expect(consecutive).toBe(0);
    });

    it('should handle single activity', () => {
      const activities: StravaActivity[] = [
        {
          id: 1,
          name: 'Hard Run',
          start_date_local: '2025-11-01T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 170,
          max_heartrate: 185,
        },
      ];

      const consecutive = calculateConsecutiveHardDays(activities, 185);
      expect(consecutive).toBe(1);
    });

    it('should use default maxHR of 185', () => {
      const activities: StravaActivity[] = [
        {
          id: 1,
          name: 'Hard Run',
          start_date_local: '2025-11-01T07:00:00Z',
          distance: 8046.72,
          moving_time: 2100,
          average_heartrate: 170,
          max_heartrate: 185,
        },
      ];

      const consecutive = calculateConsecutiveHardDays(activities);
      expect(consecutive).toBeGreaterThanOrEqual(0);
    });
  });

  describe('extractActivityFeatures', () => {
    it('should extract all features from activity with HR data', () => {
      const activity: StravaActivity = {
        id: 123,
        name: 'Morning Run',
        start_date_local: '2025-11-05T07:00:00Z',
        distance: 8046.72, // 5 miles
        moving_time: 2400, // 40 minutes = 8:00/mi
        average_heartrate: 150,
        max_heartrate: 185,
        total_elevation_gain: 100,
      };

      const features = extractActivityFeatures(activity, 185);

      expect(features.localDate).toBe('2025-11-05');
      expect(features.distanceMiles).toBeCloseTo(5, 1);
      expect(features.movingTimeSec).toBe(2400);
      expect(features.avgHr).toBe(150);
      expect(features.maxHr).toBe(185);
      expect(features.intensityFactor).toBeCloseTo(0.72, 2);
      expect(features.trimp).toBeGreaterThan(0);
      expect(features.averagePacePerMile).toBeCloseTo(8.0, 1);
      expect(features.elevationGainMeters).toBe(100);
      expect(features.hrZones).toBeDefined();
    });

    it('should extract features from activity without HR data', () => {
      const activity: StravaActivity = {
        id: 123,
        name: 'Morning Run',
        start_date_local: '2025-11-05T07:00:00Z',
        distance: 8046.72,
        moving_time: 2400,
        total_elevation_gain: 50,
      };

      const features = extractActivityFeatures(activity, 185);

      expect(features.localDate).toBe('2025-11-05');
      expect(features.distanceMiles).toBeCloseTo(5, 1);
      expect(features.movingTimeSec).toBe(2400);
      expect(features.avgHr).toBeUndefined();
      expect(features.maxHr).toBeUndefined();
      expect(features.intensityFactor).toBeCloseTo(0.5, 1); // Default moderate
      expect(features.trimp).toBe(0); // No TRIMP without HR
      expect(features.averagePacePerMile).toBeCloseTo(8.0, 1);
      expect(features.elevationGainMeters).toBe(50);
      expect(features.hrZones).toBeUndefined();
    });

    it('should handle zero distance', () => {
      const activity: StravaActivity = {
        id: 123,
        name: 'Treadmill Run',
        start_date_local: '2025-11-05T07:00:00Z',
        distance: 0,
        moving_time: 1800,
        average_heartrate: 150,
        max_heartrate: 185,
      };

      const features = extractActivityFeatures(activity, 185);

      expect(features.distanceMiles).toBe(0);
      expect(features.averagePacePerMile).toBe(0);
    });

    it('should use default maxHR of 185', () => {
      const activity: StravaActivity = {
        id: 123,
        name: 'Morning Run',
        start_date_local: '2025-11-05T07:00:00Z',
        distance: 8046.72,
        moving_time: 2400,
        average_heartrate: 150,
      };

      const features = extractActivityFeatures(activity);

      expect(features.intensityFactor).toBeGreaterThan(0);
      expect(features.trimp).toBeGreaterThan(0);
    });
  });
});

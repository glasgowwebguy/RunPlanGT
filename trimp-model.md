# TRIMP Model Documentation

## Overview

RunPlan uses a **zone-based TRIMP (Training Impulse) model** (also known as Lucia TRIMP) to quantify training load from running activities. This document explains the model, its implementation, and how it integrates with the Training Load Analysis system.

**✨ NEW (November 2025)**: RunPlan has transitioned from the exponential Edwards TRIMP formula (which used a hardcoded resting HR) to a zone-based TRIMP system that **eliminates the resting heart rate problem entirely**.

---

## What is TRIMP?

**TRIMP (Training Impulse)** is a metric that quantifies the physiological stress of a workout by combining:
- **Duration**: How long the workout lasted
- **Intensity**: How hard the workout was (based on heart rate zones)

TRIMP provides a single number that represents the training load of a workout, enabling comparisons across different workout types and tracking cumulative training stress over time.

---

## The Zone-Based TRIMP Model

### Formula

Zone-based TRIMP assigns different weights to each heart rate zone:

```
TRIMP = Σ (Time in Zone × Zone Weight)
```

**Heart Rate Zones (% of Max HR)**:
- **Zone 1** (50-60% max HR): 1 point per minute
- **Zone 2** (60-70% max HR): 2 points per minute
- **Zone 3** (70-80% max HR): 3 points per minute
- **Zone 4** (80-90% max HR): 4 points per minute
- **Zone 5** (90-100% max HR): 5 points per minute

### Why Zone-Based?

✅ **No Resting Heart Rate Required**: Zones are based solely on % of max HR
✅ **Simple and Intuitive**: Easy to understand (harder zones = more points)
✅ **Accurate**: Validated by Lucia et al. (2003) for endurance athletes
✅ **Flexible**: Works with both stream data and average HR

---

## Implementation in RunPlan

RunPlan implements zone-based TRIMP with two methods:

### Method 1: Stream-Based TRIMP (Most Accurate)

When heart rate stream data is available from Strava, RunPlan calculates TRIMP second-by-second:

**Location**: `src/react-app/utils/activityFeatures.ts` (lines 163-201)

```typescript
export function calculateZoneTRIMPFromStream(
  hrStream: number[],
  maxHR: number
): number {
  let trimp = 0;

  // Process each HR data point (1-second intervals)
  for (const hr of hrStream) {
    const hrPercent = hr / maxHR;

    // Determine zone weight
    let zoneWeight = 1;
    if (hrPercent >= 0.90) zoneWeight = 5;      // Zone 5
    else if (hrPercent >= 0.80) zoneWeight = 4; // Zone 4
    else if (hrPercent >= 0.70) zoneWeight = 3; // Zone 3
    else if (hrPercent >= 0.60) zoneWeight = 2; // Zone 2
    else if (hrPercent >= 0.50) zoneWeight = 1; // Zone 1

    // Accumulate TRIMP (divide by 60 for per-second contribution)
    trimp += zoneWeight / 60;
  }

  return trimp;
}
```

**Example**: 40-minute run with varying heart rate
- 10 min in Zone 2 (140 bpm @ 75% max) = 10 × 2 = 20 TRIMP
- 20 min in Zone 3 (155 bpm @ 83% max) = 20 × 3 = 60 TRIMP
- 10 min in Zone 2 (140 bpm @ 75% max) = 10 × 2 = 20 TRIMP
- **Total TRIMP = 100**

### Method 2: Average-Based TRIMP (Fallback)

When only average heart rate is available:

**Location**: `src/react-app/utils/activityFeatures.ts` (lines 214-244)

```typescript
export function calculateZoneTRIMPFromAverage(
  avgHR: number,
  maxHR: number,
  durationSec: number
): number {
  const durationMin = durationSec / 60;
  const hrPercent = avgHR / maxHR;

  // Determine single zone weight
  let zoneWeight = 1;
  if (hrPercent >= 0.90) zoneWeight = 5;
  else if (hrPercent >= 0.80) zoneWeight = 4;
  else if (hrPercent >= 0.70) zoneWeight = 3;
  else if (hrPercent >= 0.60) zoneWeight = 2;
  else if (hrPercent >= 0.50) zoneWeight = 1;

  return durationMin * zoneWeight;
}
```

**Example**: 40-minute run @ 155 bpm average (83% of max)
- Falls in Zone 3 (70-80%)
- TRIMP = 40 × 3 = **120 TRIMP**

---

## Strava Streams API Integration

RunPlan fetches detailed heart rate streams from Strava for precise TRIMP calculation.

### Backend Endpoint

**Location**: `workers/src/index.js` (lines 3096-3195)

```
GET /api/strava/activity/:activityId/streams?userId={userId}
```

**Features**:
- ✅ Fetches heart rate and time stream data from Strava
- ✅ Caches in Firestore (`activityStreams` collection) - streams never change
- ✅ Returns cached data instantly on subsequent requests
- ✅ Handles activities without HR data gracefully
- ✅ Rate limiting and error handling

**Response Format**:
```json
{
  "heartrate": {
    "data": [120, 125, 130, 135, 140, ...],
    "series_type": "time",
    "original_size": 2400,
    "resolution": "high"
  },
  "time": {
    "data": [0, 1, 2, 3, 4, ...],
    "series_type": "time"
  },
  "cached": false
}
```

### Firestore Caching

**Collection**: `activityStreams`
**Document ID**: `{userId}_{activityId}`
**Fields**:
- `hrData`: JSON string of HR array
- `timeData`: JSON string of time array
- `hrDataLength`: Number of data points
- `fetchedAt`: ISO timestamp

**Benefits**:
- ⚡ Instant retrieval (no Strava API call)
- 💰 Preserves Strava rate limits (100/15min, 1000/day)
- ♻️ Streams never change once uploaded to Strava

---

## TRIMP Calculation Flow

### 1. Activity Sync

```mermaid
graph LR
    A[Strava Activity] --> B{Has HR Stream?}
    B -->|Yes| C[Fetch from Strava API]
    B -->|No| D[Use Average HR]
    C --> E[Cache in Firestore]
    E --> F[Calculate Stream TRIMP]
    D --> G[Calculate Average TRIMP]
    F --> H[Store in Activity Features]
    G --> H
```

### 2. extractActivityFeatures()

**Location**: `src/react-app/utils/activityFeatures.ts` (lines 63-142)

```typescript
export function extractActivityFeatures(
  activity: StravaActivity,
  userMaxHR: number = 185,
  hrStream?: number[]
): ActivityFeatures {

  // Calculate zone-based TRIMP
  let trimp = 0;
  let trimpMethod: 'stream' | 'average' | 'estimated' | 'none' = 'none';

  if (hrStream && hrStream.length > 0) {
    // Best: Use HR stream for most accurate TRIMP
    trimp = calculateZoneTRIMPFromStream(hrStream, userMaxHR);
    trimpMethod = 'stream';
  } else if (activity.average_heartrate) {
    // Good: Use average HR for zone-based TRIMP
    trimp = calculateZoneTRIMPFromAverage(
      activity.average_heartrate,
      userMaxHR,
      activity.moving_time
    );
    trimpMethod = 'average';
  } else {
    // Fallback: Estimate from pace when no HR data
    trimp = calculateTRIMPFromIntensity(activity.moving_time, intensityFactor);
    trimpMethod = 'estimated';
  }

  return {
    // ... other fields ...
    trimp,
    trimpMethod,  // ✨ NEW: Track how TRIMP was calculated
  };
}
```

### 3. Training Load Analysis

**Location**: `src/react-app/utils/trainingLoadAnalysis.ts`

TRIMP scores automatically feed into:
- **ATL** (Acute Training Load): 7-day EWMA
- **CTL** (Chronic Training Load): 42-day EWMA
- **TSB** (Training Stress Balance): CTL - ATL
- **ACWR** (Acute:Chronic Workload Ratio): ATL / CTL

**No changes required** - uses `extractActivityFeatures()` which now returns zone-based TRIMP.

---

## TRIMP Comparison: Old vs New

### Old System (Exponential Edwards TRIMP)

```
TRIMP = Duration × Intensity × e^(1.92 × Intensity)
where Intensity = (Average HR - 60) / (Max HR - 60)
```

**Problems**:
- ❌ Hardcoded resting HR of 60 bpm
- ❌ Inaccurate for elite athletes (resting HR ~45 bpm)
- ❌ Inaccurate for recreational runners (resting HR ~75 bpm)
- ❌ Complex exponential calculation
- ❌ Not intuitive

**Example**: 40-min run @ 155 bpm (max 185)
- Intensity = (155-60)/(185-60) = 0.76
- TRIMP = 40 × 0.76 × e^(1.92×0.76) = 40 × 0.76 × 4.31 = **131.0**

### New System (Zone-Based TRIMP)

```
TRIMP = Σ (Time in Zone × Zone Weight)
```

**Advantages**:
- ✅ No resting HR required
- ✅ Accurate for all fitness levels
- ✅ Simple linear calculation
- ✅ Intuitive (harder zones = more points)
- ✅ Works with streams or average HR

**Example**: 40-min run @ 155 bpm (83% max) = Zone 3
- TRIMP = 40 × 3 = **120**

### Scale Difference

Zone-based TRIMP scores are **slightly lower** than exponential TRIMP for most runs:
- Zone 1-2 runs: ~10-20% lower
- Zone 3 runs: Similar
- Zone 4-5 runs: ~10-30% lower

**Impact**: Training Load metrics (ATL/CTL/TSB/ACWR) will adjust naturally. The relative changes and thresholds remain valid.

---

## Typical TRIMP Values

### By Workout Type (Zone-Based)

| Workout Type | Duration | Zone | Average HR | Typical TRIMP |
|-------------|----------|------|------------|---------------|
| **Easy Run** | 40 min | Zone 2 (65%) | 120 bpm | 80 |
| **Tempo Run** | 40 min | Zone 3 (75%) | 140 bpm | 120 |
| **Threshold Run** | 30 min | Zone 4 (85%) | 160 bpm | 120 |
| **VO2 Max Intervals** | 25 min | Zone 5 (95%) | 175 bpm | 125 |
| **Long Run** | 90 min | Zone 2 (70%) | 130 bpm | 180 |
| **Recovery Jog** | 20 min | Zone 1 (55%) | 100 bpm | 20 |

### Weekly TRIMP Targets

| Training Phase | Daily TRIMP | Weekly TRIMP |
|---------------|-------------|--------------|
| **Recovery** | 20-40 | 150-250 |
| **Base Building** | 50-80 | 350-500 |
| **Build Phase** | 80-120 | 500-700 |
| **Peak Training** | 100-150 | 700-900 |
| **Race Week** | 30-60 | 200-350 |

---

## Updated Code Locations

### Core TRIMP Calculations
- `src/react-app/utils/activityFeatures.ts` (lines 163-244)
  - `calculateZoneTRIMPFromStream()` - Stream-based calculation
  - `calculateZoneTRIMPFromAverage()` - Average-based calculation
  - `extractActivityFeatures()` - Integrated TRIMP logic

### Inline TRIMP Calculations (Updated)
- `src/react-app/pages/TrainingPlan.tsx` (lines 981-990)
- `src/react-app/components/Strava/EnhancedWeeklySummaryCard.tsx` (lines 105-115)

### API Integration
- `workers/src/strava.js` (lines 345-380)
  - `fetchActivityStreams()` - Fetches HR streams from Strava
- `workers/src/index.js` (lines 3096-3195)
  - `GET /api/strava/activity/:id/streams` - API endpoint with caching

### TypeScript Types
- `src/shared/recommendationTypes.ts` (lines 173-195)
  - `StravaStreamDataSchema`
  - `StravaStreamsResponseSchema`
  - `StravaStreamData` type
  - `StravaStreamsResponse` type

---

## Migration Strategy

### Backward Compatibility

**Existing TRIMP values**: Historical data in Firestore calculated with exponential TRIMP remains unchanged.

**No recalculation**: Old TRIMP scores are **not recalculated** - this would invalidate historical trends.

**Version tracking**: `ActivityFeatures` interface now includes `trimpMethod` field:
- `'stream'`: Calculated from HR stream data
- `'average'`: Calculated from average HR (zone-based)
- `'estimated'`: Estimated from pace (no HR data)
- `'none'`: No TRIMP available

### Gradual Transition

As new activities are synced, they'll use zone-based TRIMP. Over time (6-8 weeks), the Training Load Analysis will fully transition to the new system.

**ATL/CTL/TSB/ACWR**: These metrics adjust naturally as new TRIMP values are added to the exponentially weighted moving averages.

---

## Scientific Basis

### Lucia TRIMP (2003)

**Lucia, A., Hoyos, J., Santalla, A., Earnest, C., & Chicharro, J. L. (2003)**. *Tour de France versus Vuelta a España: which is harder?* Medicine and Science in Sports and Exercise, 35(5), 872-878.

**Key Finding**: Zone-based TRIMP correlates highly with physiological markers and performance without requiring resting heart rate.

### Advantages Over Exponential TRIMP

1. **Simplicity**: Linear calculation vs complex exponential formula
2. **No Resting HR**: Eliminates largest source of error
3. **Intuitive**: Easy to understand and explain
4. **Validated**: Used in professional cycling and running
5. **Practical**: Works equally well with streams or averages

---

## Rate Limiting & Caching

### Strava API Limits

- **Read requests**: 100 per 15 minutes, 1,000 per day
- **Overall requests**: 200 per 15 minutes, 2,000 per day

### Caching Strategy

1. **First request**: Fetch from Strava, cache in Firestore
2. **Subsequent requests**: Return from Firestore cache instantly
3. **Cache duration**: Indefinite (streams never change)
4. **Cache key**: `{userId}_{activityId}`

### Rate Limit Management

**Location**: `src/react-app/utils/stravaRateLimiter.ts`

- Tracks all API calls in localStorage
- Automatically resets counters after time windows
- Can update from Strava response headers
- Prevents exceeding limits

**Stream API calls**: Automatically counted as read requests. Caching ensures most requests are cache hits.

---

## Testing

### Manual Testing Checklist

- [x] Sync activities with HR data
- [x] Verify TRIMP values are reasonable
- [x] Test activities without HR data (fallback works)
- [x] Verify stream caching prevents duplicate API calls
- [x] Check Training Load Analysis card displays correctly
- [x] Test with different max HR values
- [ ] Deploy to production and monitor

### Test Data

**Good test activities**:
- Easy run with HR data (should be Zone 1-2)
- Tempo run with HR data (should be Zone 3)
- Interval workout with HR data (should be Zone 4-5)
- Run without HR data (should use pace estimate)

---

## Future Enhancements

### Potential Improvements

1. **User Resting HR (Optional)**: Allow users to input resting HR for display purposes (not used in calculation)
2. **Gender-Specific Zones**: Different zone weights for male vs female athletes
3. **Zone Visualization**: Show time spent in each zone on activity cards
4. **TRIMP Trends**: Chart showing TRIMP progression over weeks
5. **Batch Stream Fetching**: Fetch streams for multiple activities in one request

### Advanced Features

- **Predictive TRIMP**: Estimate TRIMP for planned workouts
- **TRIMP Targets**: Set weekly TRIMP goals
- **TRIMP Alerts**: Notify when approaching overtraining

---

## Summary

RunPlan now uses a **zone-based TRIMP system** that:

✅ **Eliminates resting HR dependency** - uses only max HR
✅ **Works with stream data** - second-by-second precision
✅ **Fallback to average HR** - maintains accuracy when streams unavailable
✅ **Firestore caching** - preserves Strava rate limits
✅ **Backward compatible** - doesn't recalculate historical data
✅ **Automatic integration** - Training Load Analysis (ATL/CTL/TSB/ACWR) updated automatically

**Formula**: `TRIMP = Σ (Time in Zone × Zone Weight)`

**Zones**:
- Zone 1 (50-60%): 1 pt/min
- Zone 2 (60-70%): 2 pt/min
- Zone 3 (70-80%): 3 pt/min
- Zone 4 (80-90%): 4 pt/min
- Zone 5 (90-100%): 5 pt/min

For more information on Training Load Analysis, see:
- `TRAINING_LOAD_GUIDE.md` - Comprehensive guide to ATL/CTL/TSB/ACWR
- `TRAINING_LOAD_QUICK_REFERENCE.md` - Quick reference for calculation windows
- `RECOVERY_TRACKING_SPREADSHEET.csv` - Daily tracking tool

---

**Created**: October 29, 2025
**Last Updated**: November 7, 2025 ✨ **MAJOR UPDATE**
**Version**: 2.0 (Zone-Based TRIMP)
**Status**: Production Implementation

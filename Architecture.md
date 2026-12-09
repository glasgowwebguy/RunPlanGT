# RunPlan - Project Architecture Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture Components](#architecture-components)
4. [System Architecture](#system-architecture)
5. [Strava Integration](#strava-integration)
6. [Data Models](#data-models)
7. [Key Features](#key-features)
8. [File Structure](#file-structure)
9. [API Endpoints](#api-endpoints)
10. [Deployment](#deployment)

---

## Project Overview

**RunPlan** is an adaptive training platform for runners that provides personalized training plans with intelligent Strava integration. The application generates customized training plans based on race goals, experience level, and available training days, then automatically syncs with Strava activities to track progress and provide adaptive recommendations.

### Core Functionality
- **Training Plan Generation**: Creates personalized 16-week or 26-week training plans for distances from 5K to 100 miles
- **Strava Integration**: OAuth-based connection to automatically sync running activities
- **Adaptive Recommendations**: AI-powered coaching recommendations based on actual training performance
- **Coach Network**: Platform for certified coaches to review and customize runner's training plans
- **Multi-platform Support**: Responsive web application with metric/imperial unit support

---

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Zod** - Runtime type validation
- **date-fns** - Date manipulation

### Backend
- **Cloudflare Workers** - Serverless edge computing platform
- **Hono** - Lightweight web framework for Cloudflare Workers
- **Firebase Firestore** - NoSQL database for data persistence
- **Firebase Authentication** - User authentication (coaches)

### Third-Party Services
- **Strava API** - Activity tracking integration
- **Stripe** - Payment processing for coach subscriptions
- **Cloudflare KV** - Key-value storage for caching and rate limiting

### Programming Languages
- **TypeScript** - Frontend and shared types
- **JavaScript (ES Modules)** - Backend worker services

---

## Architecture Components

### 1. Frontend Application (`/src/react-app`)

The React application provides the user interface for runners and coaches.

#### Key Pages
- **Home Page** (`pages/Home.tsx`) - Landing page and plan selection
- **Create Plan** (`pages/CreatePlan.tsx`) - Training plan configuration wizard
- **Training Plan** (`pages/TrainingPlan.tsx`) - Main workout calendar and tracking view
- **Coach Dashboard** (`pages/Coach/CoachDashboard.tsx`) - Coach management interface
- **Community Page** (`pages/CommunityPage.tsx`) - Coach marketplace

#### Core Hooks
- **`useTrainingPlan`** - Manages training plan state and persistence
- **`useLiveStravaSync`** - Real-time synchronization of Strava activities with workouts
- **`useAdaptiveRecommendations`** - Generates coaching recommendations from activity data
- **`useUnits`** - Handles metric/imperial unit conversion
- **`useTheme`** - Theme management (runnva, stratva, blackmode, default)

#### Services
- **`ActivityUpdateService`** - Event-driven workout update system
  - Singleton pattern for managing activity sync events
  - Subscription-based updates for UI components
  - Real-time workout completion notifications

### 2. Backend Workers (`/workers/src`)

Cloudflare Workers handle API requests, authentication, and external service integration.

#### Main Components
- **`index.js`** - Main Hono application with all API routes
- **`strava.js`** - Strava OAuth and API integration
- **`stravaHelpers.js`** - Activity matching and workout update logic
- **`config.js`** - Subscription and feature configuration

#### Key Functions
- **Firestore Integration**: REST API client for Firebase operations
- **Rate Limiting**: Manages Strava API rate limits (200 req/15min, 2000 req/day)
- **Token Management**: Encryption/decryption of Strava OAuth tokens
- **Caching**: KV-based caching for sync results and connections

### 3. Firebase Firestore Database

Two Firebase projects are used for different purposes:

#### Main Project (`your-main-project-id`)
- **Collections**:
  - `runningPlans` - Training plan documents
  - `stravaConnections` - Strava OAuth tokens and athlete data
  - `userProfiles` - Runner profile information
  - `dailyRecommendations` - Cached adaptive recommendations

#### Coach Dashboard Project (`your-coach-project-id`)
- **Collections**:
  - `coaches` - Coach profiles and credentials
  - `coachReviews` - Training plan review requests
  - `subscriptions` - Coach subscription status

### 4. Shared Type System (`/src/shared`)

TypeScript types and Zod schemas ensure type safety across the stack.

#### Core Types
- **`types.ts`** - Training plan, workout, and week schemas
- **`recommendationTypes.ts`** - Adaptive coaching recommendation types
- **`dailyRecommendationTypes.ts`** - Daily workout recommendation types
- **`adaptiveTypes.ts`** - Performance analysis types

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      React Frontend                          │
│  ┌────────────┐  ┌─────────────┐  ┌──────────────┐         │
│  │ Home Page  │  │ Create Plan │  │ Training Plan│         │
│  └────────────┘  └─────────────┘  └──────────────┘         │
│         │                │                  │                │
│         └────────────────┴──────────────────┘                │
│                          │                                   │
└──────────────────────────┼───────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Cloudflare Workers (Edge API)                   │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────┐         │
│  │ Strava API │  │ Stripe API   │  │ Coach API   │         │
│  └────────────┘  └──────────────┘  └─────────────┘         │
│         │                │                  │                │
│         ├────────────────┴──────────────────┤                │
│         │       Firestore REST Client       │                │
│         └───────────────────────────────────┘                │
└──────────────────────────┼───────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                 │
          ▼                ▼                 ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Firebase   │  │  Strava API  │  │  Stripe API  │
│  Firestore   │  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘
```

### Data Flow

1. **User Action** → React frontend handles user interaction
2. **API Request** → Frontend calls Cloudflare Worker endpoint
3. **Worker Processing** → Worker authenticates, validates, and processes request
4. **External Services** → Worker calls Firebase, Strava, or Stripe as needed
5. **Response** → Data flows back through worker to frontend
6. **UI Update** → React components re-render with new data

---

## Strava Integration

The Strava integration is a core feature that automatically syncs running activities with the training plan. This section details how Strava activities are fetched and processed.

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Strava Integration Flow                   │
└─────────────────────────────────────────────────────────────┘

1. AUTHENTICATION (OAuth 2.0)
   User → Frontend → Worker → Strava OAuth → Token Storage

2. ACTIVITY SYNC
   Timer/User → Worker → Strava API → Activity Cache → Frontend

3. ACTIVITY MATCHING
   Activities → Matcher → Training Plan → Workout Updates

4. REAL-TIME UPDATES
   ActivityUpdateService → UI Components → Live Sync
```

### 1. Strava OAuth Authentication

#### Flow
1. **User Initiates Connection** (`TrainingPlan.tsx`)
   - User clicks "Connect Strava" button
   - Frontend calls `GET /api/strava/auth?userId={userId}`

2. **Worker Generates OAuth URL** (`workers/src/index.js:2660`)
   ```javascript
   app.get("/api/strava/auth", async (c) => {
     const userId = c.req.query("userId");
     const state = generateState(userId, frontendUrl);

     const authUrl = new URL("https://www.strava.com/oauth/authorize");
     authUrl.searchParams.set("client_id", STRAVA_CLIENT_ID);
     authUrl.searchParams.set("redirect_uri", `${workerUrl}/api/strava/callback`);
     authUrl.searchParams.set("response_type", "code");
     authUrl.searchParams.set("scope", "activity:read_all");
     authUrl.searchParams.set("state", state);

     return c.redirect(authUrl.toString());
   });
   ```

3. **User Authorizes on Strava**
   - User is redirected to Strava's authorization page
   - User grants permission for RunPlan to read activities

4. **Callback Processing** (`workers/src/index.js:2728`)
   - Strava redirects to `/api/strava/callback?code={code}&state={state}`
   - Worker exchanges authorization code for access/refresh tokens
   - Tokens are encrypted using base64 encoding
   - Connection data is stored in Firestore `stravaConnections` collection

#### Data Stored in Firestore
```javascript
{
  userId: "user123",
  accessToken: "encrypted_token",
  refreshToken: "encrypted_token",
  expiresAt: 1234567890000, // timestamp
  athleteId: 987654,
  athleteName: "John Doe",
  athleteProfile: "https://...",
  connectedAt: "2024-01-01T00:00:00Z",
  lastSyncAt: "2024-01-01T00:00:00Z",
  syncEnabled: true
}
```

### 2. Fetching Strava Activities

#### Activity Sync Endpoint (`workers/src/index.js:2874`)

The sync endpoint fetches activities for a specific date range:

```javascript
app.post("/api/strava/sync", async (c) => {
  const { userId, weekStart, weekEnd } = await c.req.json();

  // 1. Check KV cache first
  const cached = await getCachedSyncResult(env, userId, weekStart, weekEnd);
  if (cached) {
    return c.json(cached); // Return cached result
  }

  // 2. Prevent duplicate in-flight requests
  const requestKey = `${userId}_${weekStart}_${weekEnd}`;
  if (await checkInFlightRequest(env, requestKey)) {
    return c.json({ message: "Sync in progress" }, 202);
  }

  // 3. Check Strava rate limits
  const rateLimiter = new StravaRateLimiter(env);
  await rateLimiter.checkLimit();

  // 4. Get and refresh connection if needed
  const connection = await getCachedStravaConnection(env, userId);

  // 5. Fetch activities from Strava API
  const activities = await fetchStravaActivities(
    connection.accessToken,
    weekStart,
    weekEnd
  );

  // 6. Cache result for future requests
  await cacheSyncResult(env, userId, weekStart, weekEnd, activities);

  return c.json({ activities });
});
```

#### Token Refresh Mechanism (`workers/src/strava.js:266`)

Before making API requests, the system checks if tokens need refresh:

```javascript
async function getStravaConnection(userId, env) {
  const connection = await firestoreMainRequest(
    env,
    "GET",
    `/stravaConnections/${userId}`
  );

  // Check if token expires in less than 15 minutes
  if (connection.expiresAt < Date.now() + 15 * 60 * 1000) {
    const tokens = await refreshAccessToken(
      await decryptToken(connection.refreshToken, env),
      env
    );

    // Update Firestore with new tokens
    await firestoreMainRequest(
      env,
      "PATCH",
      `/stravaConnections/${userId}`,
      objectToFirestore({
        accessToken: await encryptToken(tokens.access_token, env),
        refreshToken: await encryptToken(tokens.refresh_token, env),
        expiresAt: Date.now() + tokens.expires_in * 1000
      })
    );

    return { ...connection, accessToken: tokens.access_token };
  }

  return connection;
}
```

#### Strava API Request (`workers/src/strava.js:236`)

```javascript
async function fetchStravaActivities(accessToken, after, before) {
  const params = new URLSearchParams({
    after: Math.floor(new Date(after).getTime() / 1000).toString(),
    before: Math.floor(new Date(before).getTime() / 1000).toString(),
    per_page: "50"
  });

  const response = await fetch(
    `https://www.strava.com/api/v3/athlete/activities?${params}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  const activities = await response.json();

  // Filter for running activities only
  return activities.filter(a => a.type === "Run");
}
```

#### Rate Limiting (`workers/src/strava.js:184`)

The rate limiter uses Cloudflare KV to track API usage:

```javascript
class StravaRateLimiter {
  async checkLimit() {
    const minuteKey = `strava:limit:15min:${Math.floor(Date.now() / (15 * 60 * 1000))}`;
    const dayKey = `strava:limit:day:${new Date().toISOString().split('T')[0]}`;

    const [minuteCount, dayCount] = await Promise.all([
      this.kvNamespace.get(minuteKey),
      this.kvNamespace.get(dayKey)
    ]);

    // Check limits: 200/15min, 2000/day
    if (parseInt(minuteCount || "0") >= 200) {
      throw new Error("Strava rate limit exceeded (15-minute window)");
    }
    if (parseInt(dayCount || "0") >= 2000) {
      throw new Error("Strava rate limit exceeded (daily limit)");
    }

    // Increment counters
    await Promise.all([
      this.kvNamespace.put(minuteKey, (parseInt(minuteCount || "0") + 1).toString(), {
        expirationTtl: 15 * 60
      }),
      this.kvNamespace.put(dayKey, (parseInt(dayCount || "0") + 1).toString(), {
        expirationTtl: 24 * 60 * 60
      })
    ]);
  }
}
```

### 3. Processing Strava Activities

#### Activity Feature Extraction (`src/react-app/utils/activityFeatures.ts`)

Raw Strava activities are transformed into feature-rich objects:

```typescript
export function extractActivityFeatures(
  activity: StravaActivity,
  userMaxHR: number = 185
): ActivityFeatures {
  // Convert distance from meters to miles
  const distanceMiles = activity.distance * 0.000621371;

  // Calculate pace (minutes per mile)
  const averagePacePerMile = distanceMiles > 0
    ? (activity.moving_time / 60) / distanceMiles
    : 0;

  // Calculate intensity factor (% of max HR)
  const intensityFactor = activity.average_heartrate
    ? calculateIntensityFactor(activity.average_heartrate, userMaxHR)
    : estimateIntensityFromPace(averagePacePerMile);

  // Calculate TRIMP (Training Impulse)
  const trimp = activity.average_heartrate
    ? calculateTRIMP(activity.moving_time, activity.average_heartrate, userMaxHR)
    : calculateTRIMPFromIntensity(activity.moving_time, intensityFactor);

  return {
    localDate: activity.start_date.split('T')[0],
    distanceMiles,
    movingTimeSec: activity.moving_time,
    averagePacePerMile,
    avgHr: activity.average_heartrate,
    maxHr: activity.max_heartrate,
    intensityFactor,
    trimp,
    elevationGainMeters: activity.total_elevation_gain || 0,
    activityId: activity.id
  };
}
```

### 4. Matching Activities to Workouts

#### Two-Pass Matching Algorithm (`src/react-app/utils/recommendationGenerator.ts`)

The system uses a sophisticated two-pass algorithm to match activities to planned workouts:

**Pass 1: Exact Date Matching**
```typescript
// Group activities by local date
const activitiesByDate = new Map<string, StravaActivity[]>();
activities.forEach(activity => {
  const activityDate = format(startOfDay(parseISO(activity.start_date_local)), 'yyyy-MM-dd');
  if (!activitiesByDate.has(activityDate)) {
    activitiesByDate.set(activityDate, []);
  }
  activitiesByDate.get(activityDate)!.push(activity);
});

// Match activities to workout days
for (const day of week.days) {
  const dayActivities = activitiesByDate.get(day.date) || [];

  if (dayActivities.length > 0) {
    // Aggregate all activities for this day
    const aggregatedStats = {
      totalDistance: dayActivities.reduce((sum, a) =>
        sum + (a.distance * 0.000621371), 0),
      totalTime: dayActivities.reduce((sum, a) =>
        sum + a.moving_time, 0),
      avgHeartRate: average(dayActivities.map(a => a.average_heartrate)),
      totalElevation: dayActivities.reduce((sum, a) =>
        sum + (a.total_elevation_gain || 0), 0)
    };

    // Check if distance matches planned workout (±30% tolerance)
    const plannedDistance = day.workout?.distance || 0;
    const distanceDiff = Math.abs(aggregatedStats.totalDistance - plannedDistance);
    const tolerance = plannedDistance * 0.3;

    if (distanceDiff <= tolerance) {
      status = 'completed';
    }
  } else if (isPastDate(day.date) && day.workout?.type !== 'Rest') {
    status = 'missed';
  }
}
```

**Distance Tolerance:**
- **Perfect Match**: Within 10% of planned distance
- **Good Match**: Within 20% of planned distance
- **Partial Match**: Within 30% of planned distance
- **No Match**: Beyond 30% tolerance

#### Backend Activity Matcher (`workers/src/stravaHelpers.js:21`)

For server-side processing, activities are matched to workouts:

```javascript
export async function matchActivityToWorkout(planId, date, distance, env) {
  // 1. Fetch training plan from Firestore
  const planDoc = await firestoreMainRequest(env, 'GET', `/runningPlans/${planId}`);
  const plan = firestoreToObject(planDoc);

  // 2. Find the week containing this date
  let matchedWeek = null;
  for (let i = 0; i < plan.weeks.length; i++) {
    const week = plan.weeks[i];
    const weekStart = new Date(week.startDate);
    const weekEnd = new Date(week.endDate);
    const activityDate = new Date(date);

    if (activityDate >= weekStart && activityDate <= weekEnd) {
      matchedWeek = week;
      break;
    }
  }

  // 3. Find the day matching the activity date
  let matchedDay = null;
  for (let i = 0; i < matchedWeek.days.length; i++) {
    if (matchedWeek.days[i].date === date) {
      matchedDay = matchedWeek.days[i];
      break;
    }
  }

  // 4. Check distance tolerance (±30%)
  const plannedDistance = matchedDay.workout.distance || 0;
  const tolerance = plannedDistance * 0.3;
  const distanceDiff = Math.abs(distance - plannedDistance);

  if (distanceDiff <= tolerance) {
    return {
      matched: true,
      weekIndex,
      dayIndex,
      matchQuality: distanceDiff < plannedDistance * 0.1 ? 'perfect' : 'good'
    };
  }

  return { matched: false };
}
```

### 5. Updating Workouts with Actual Data

#### Workout Completion Update (`workers/src/stravaHelpers.js:166`)

When an activity matches, the workout is updated in Firestore:

```javascript
export async function updateWorkoutCompletion(
  planId,
  weekIndex,
  dayIndex,
  actualData,
  status,
  env
) {
  // 1. Get the training plan
  const planDoc = await firestoreMainRequest(env, 'GET', `/runningPlans/${planId}`);
  const plan = firestoreToObject(planDoc);

  // 2. Update the specific workout
  const workout = plan.weeks[weekIndex].days[dayIndex].workout;

  if (status === 'completed' && actualData) {
    // Store original distance before modification
    if (!workout.originalDistance) {
      workout.originalDistance = workout.distance;
    }

    // Update with actual Strava data
    workout.distance = actualData.distance;
    workout.actual = {
      stravaActivityId: actualData.stravaActivityId,
      distance: actualData.distance,
      duration: actualData.duration,
      elevationGain: actualData.elevationGain,
      averageHeartrate: actualData.avgHR,
      maxHeartrate: actualData.maxHR,
      pace: actualData.pace,
      completedAt: actualData.syncedAt,
      matchedAutomatically: true,
      matchQuality: actualData.matchQuality
    };

    // Update visual status
    workout.customName = `${workout.type} (Completed)`;
  }

  // 3. Recalculate week total miles
  const week = plan.weeks[weekIndex];
  week.totalMiles = week.days.reduce((sum, d) => {
    if (d.workout && d.workout.type !== 'Rest') {
      return sum + (d.workout.distance || 0);
    }
    return sum;
  }, 0);

  // 4. Save back to Firestore
  await firestoreMainRequest(
    env,
    'PATCH',
    `/runningPlans/${planId}`,
    objectToFirestore(plan)
  );

  return plan;
}
```

### 6. Real-Time Live Sync

#### Frontend Live Sync Hook (`src/react-app/hooks/useLiveStravaSync.ts`)

The `useLiveStravaSync` hook continuously updates the training plan as activities are synced:

```typescript
export function useLiveStravaSync(
  trainingPlan: TrainingPlanType | null,
  stravaActivities: StravaActivity[]
): TrainingPlanType | null {
  const syncedPlan = useMemo(() => {
    if (!trainingPlan || !stravaActivities.length) {
      return trainingPlan;
    }

    // Sync each week with matching Strava activities
    const syncedWeeks = trainingPlan.weeks.map(week =>
      syncWeekWithStrava(week, stravaActivities)
    );

    return {
      ...trainingPlan,
      weeks: syncedWeeks
    };
  }, [trainingPlan, stravaActivities]);

  return syncedPlan;
}

function syncWeekWithStrava(
  week: WeekType,
  stravaActivities: StravaActivity[]
): WeekType {
  // Match activities to workouts
  const { matchedWorkouts } = matchStravaActivitiesToWeek(week, stravaActivities);

  // Only update weeks with completed activities
  const hasCompletedActivities = matchedWorkouts.some(
    mw => mw.status === "completed"
  );

  if (!hasCompletedActivities) {
    return week; // Leave unchanged
  }

  // Update each day with actual data
  const updatedDays = week.days.map(day => {
    const matchedWorkout = matchedWorkouts.find(
      mw => mw.day.date === day.date
    );

    if (!matchedWorkout || !day.workout) {
      return day;
    }

    if (matchedWorkout.status === "completed") {
      const totalDistance = matchedWorkout.aggregatedStats?.totalDistance || 0;

      return {
        ...day,
        workout: {
          ...day.workout,
          distance: totalDistance,
          originalDistance: day.workout.originalDistance ?? day.workout.distance,
          customName: `${day.workout.type} (Completed)`
        }
      };
    }

    if (matchedWorkout.status === "missed") {
      return {
        ...day,
        workout: {
          ...day.workout,
          distance: 0,
          customName: `${day.workout.type} (Missed)`
        }
      };
    }

    return day;
  });

  // Recalculate total miles
  const totalMiles = updatedDays.reduce((sum, day) => {
    if (day.workout && day.workout.type !== "Rest") {
      return sum + (day.workout.distance || 0);
    }
    return sum;
  }, 0);

  return {
    ...week,
    days: updatedDays,
    totalMiles
  };
}
```

### 7. Activity Update Service

The `ActivityUpdateService` provides real-time notifications when workouts are completed:

```typescript
class ActivityUpdateService {
  private listeners: Map<string, Set<(update: ActivityUpdate) => void>>;

  // Subscribe to updates for a plan
  public subscribe(
    planId: string,
    callback: (update: ActivityUpdate) => void
  ): () => void {
    if (!this.listeners.has(planId)) {
      this.listeners.set(planId, new Set());
    }
    this.listeners.get(planId)!.add(callback);

    return () => {
      this.listeners.get(planId)?.delete(callback);
    };
  }

  // Emit update to all subscribers
  public emit(planId: string, update: ActivityUpdate): void {
    const callbacks = this.listeners.get(planId);
    callbacks?.forEach(callback => callback(update));
  }

  // Process Strava activity
  public async processStravaActivity(
    activity: StravaActivity,
    planId: string,
    userId: string
  ): Promise<void> {
    const features = extractActivityFeatures(activity);

    // Call backend to match and update
    const response = await fetch('/api/strava/match-activity', {
      method: 'POST',
      body: JSON.stringify({ userId, planId, activity, features })
    });

    const result = await response.json();

    if (result.matched) {
      // Emit completion event
      this.emit(planId, {
        type: 'WORKOUT_COMPLETED',
        planId,
        weekNumber: result.weekNumber,
        date: features.localDate,
        workoutId: result.workoutId,
        actual: { /* activity data */ },
        timestamp: new Date().toISOString()
      });
    }
  }
}
```

### Strava Data Flow Summary

```
┌──────────────────────────────────────────────────────────────┐
│                   STRAVA DATA FLOW                            │
└──────────────────────────────────────────────────────────────┘

1. OAUTH AUTHENTICATION
   User → Frontend → Worker → Strava → Tokens → Firestore

2. FETCH ACTIVITIES
   Frontend → POST /api/strava/sync → Worker
   Worker → Check Cache → Check Rate Limit → Refresh Token if needed
   Worker → GET Strava API → Filter Running Activities
   Worker → Cache Result → Return to Frontend

3. EXTRACT FEATURES
   Raw Activity → extractActivityFeatures()
   → Distance, Pace, Heart Rate, TRIMP, Intensity

4. MATCH TO WORKOUTS
   Activities → matchStravaActivitiesToWeek()
   → Group by Date → Check Distance Tolerance
   → Mark as Completed/Missed/Planned

5. UPDATE WORKOUTS
   Matched Activity → updateWorkoutCompletion()
   → Update Firestore → Preserve originalDistance
   → Recalculate Week Totals → Update UI

6. LIVE SYNC
   useLiveStravaSync() → Continuous Re-sync
   → Update UI in Real-Time → Show Completed/Missed Status
```

---

## Data Models

### Training Plan Structure

```typescript
interface TrainingPlan {
  id: string;
  name: string;
  raceDate: string;
  raceDistance: "5K" | "10K" | "HalfMarathon" | "Marathon" | "50K" | "50Mile" | "100K" | "100Mile";
  experienceLevel: "beginner" | "intermediate" | "advanced";
  daysPerWeek: 4 | 5 | 6 | 7;
  startDate: string;
  duration: 16 | 26; // weeks
  peakMileage: number;
  weeks: Week[];
  userId: string;
  createdAt: string;
  theme: "runnva" | "stratva" | "default" | "blackmode";
  distanceUnit: "miles" | "kilometers";
}

interface Week {
  weekNumber: number;
  phase: "Build" | "Peak" | "Taper";
  startDate: string;
  endDate: string;
  totalMiles: number;
  originalTotalMiles?: number; // Before adaptive adjustments
  hasBeenAdjusted?: boolean;
  adjustmentHistory?: Array<{
    appliedAt: string;
    reductionPercent: number;
    reason?: string;
  }>;
  days: Day[];
}

interface Day {
  date: string; // YYYY-MM-DD
  dayName: string;
  workout: Workout | null;
}

interface Workout {
  id: string;
  type: "EasyRun" | "LongRun" | "TempoRun" | "Intervals" | "HillRepeats" | "Rest" | "CrossTraining" | "Custom";
  customName: string | null;
  distance: number | null; // miles
  originalDistance?: number; // Planned distance before Strava sync
  heartRateZone: "Zone1" | "Zone2" | "Zone3" | "Zone4" | "Zone5" | null;
  description: string;
  useMinutes?: boolean; // For custom workouts
  isDoubleDay: boolean;
  workout2?: Workout | null; // For double days
  actual?: {
    stravaActivityId: string;
    distance: number;
    duration: number;
    elevationGain: number;
    averageHeartrate?: number;
    maxHeartrate?: number;
    pace: number;
    completedAt: string;
    matchedAutomatically: boolean;
    matchQuality: "perfect" | "good" | "partial";
  };
}
```

### Strava Connection

```typescript
interface StravaConnection {
  userId: string;
  accessToken: string; // Encrypted
  refreshToken: string; // Encrypted
  expiresAt: number; // Timestamp
  athleteId: number;
  athleteName: string;
  athleteProfile: string;
  connectedAt: string;
  lastSyncAt: string;
  syncEnabled: boolean;
}
```

### Adaptive Recommendation

```typescript
interface CoachRecommendation {
  weekNumber: number;
  date: string;
  summary: string;
  analysis: {
    completionRate: number;
    avgIntensity: number;
    totalVolume: number;
    recoveryScore: number;
  };
  nextWeekAdjustment: {
    adjustmentType: "increase" | "decrease" | "maintain";
    volumeChangePercent: number;
    reason: string;
    workoutChanges: WorkoutAdjustment[];
  };
  warnings: string[];
  positives: string[];
}
```

---

## Key Features

### 1. Adaptive Training System

The platform analyzes Strava activity data to provide intelligent coaching recommendations:

- **Completion Rate Analysis**: Tracks percentage of planned workouts completed
- **Intensity Monitoring**: Calculates TRIMP scores and heart rate zone distribution
- **Volume Management**: Adjusts weekly mileage based on performance
- **Recovery Tracking**: Detects consecutive hard days and recommends rest
- **Injury Prevention**: Identifies overtraining patterns and reduces load

### 2. Training Plan Templates

Pre-built templates for various race distances and experience levels:

- **Distances**: 5K, 10K, Half Marathon, Marathon, 50K, 50 Mile, 100K, 100 Mile
- **Experience Levels**: Beginner, Intermediate, Advanced
- **Training Days**: 4, 5, 6, or 7 days per week
- **Duration**: 16-week or 26-week plans
- **Workout Types**: Easy Run, Long Run, Tempo, Intervals, Hill Repeats, Cross Training

### 3. Coach Network

Platform for certified coaches to provide personalized feedback:

- **Stripe Integration**: Subscription-based payment for coaches ($100/year)
- **Review System**: Coaches review and customize runner's plans
- **Email Notifications**: Automated emails for new review requests
- **Dashboard**: Manage clients, reviews, and earnings
- **Trial Mode**: 8-month free trial for initial coaches

### 4. Multi-Unit Support

Seamless conversion between metric and imperial units:

- **Distance**: Miles ↔ Kilometers
- **Pace**: Min/mile ↔ Min/km
- **Elevation**: Feet ↔ Meters
- **User Preference**: Stored per-plan and persisted

### 5. Theme Customization

Four distinct visual themes:

- **Runnva**: Purple gradient (default)
- **Stratva**: Orange Strava-inspired theme
- **Default**: Teal professional theme
- **Blackmode**: Dark mode for low-light training

---

## File Structure

```
RunPlan-01/
├── src/
│   ├── firebase.js                    # Firebase configuration
│   ├── firebase.d.ts                  # Firebase type definitions
│   ├── react-app/
│   │   ├── App.tsx                    # Main React application
│   │   ├── components/
│   │   │   ├── Coach/                 # Coach-specific components
│   │   │   ├── Charts/                # Training metrics charts
│   │   │   ├── EnhancedWorkoutCard.tsx
│   │   │   ├── RecommendationModal.tsx
│   │   │   └── RecommendationSummary.tsx
│   │   ├── config/
│   │   │   ├── firebase-coach.js      # Coach Firebase config
│   │   │   └── subscriptionConfig.js  # Subscription settings
│   │   ├── contexts/
│   │   │   └── UnitsContext.tsx       # Unit conversion context
│   │   ├── data/
│   │   │   └── templates/             # Training plan templates
│   │   │       ├── 16-week-plans/
│   │   │       └── 26-week-plans/
│   │   ├── hooks/
│   │   │   ├── useAdaptiveRecommendations.ts
│   │   │   ├── useLiveStravaSync.ts
│   │   │   ├── useTheme.ts
│   │   │   ├── useTrainingPlan.ts
│   │   │   └── useUnits.ts
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── CreatePlan.tsx
│   │   │   ├── TrainingPlan.tsx
│   │   │   ├── CommunityPage.tsx
│   │   │   ├── Coach/                 # Coach pages
│   │   │   ├── Strava/
│   │   │   │   └── StravaCallback.tsx
│   │   │   └── Admin/
│   │   ├── services/
│   │   │   ├── ActivityUpdateService.ts
│   │   │   ├── ActivityUpdateService.test.ts
│   │   │   └── authService.js
│   │   └── utils/
│   │       ├── activityFeatures.ts    # Activity data extraction
│   │       ├── adaptiveAlgorithm.ts   # Recommendation engine
│   │       ├── calendarUtils.ts
│   │       ├── exportUtils.ts
│   │       ├── fullTemplateLoader.ts
│   │       ├── historicalBaseline.ts  # Baseline performance tracking
│   │       ├── hrZones.ts
│   │       ├── paceCalculator.ts
│   │       ├── recommendationGenerator.ts
│   │       ├── stravaRateLimiter.ts
│   │       ├── stravaWorkoutMatcher.ts
│   │       ├── trainingLoadAnalysis.ts
│   │       └── unitConversion.ts
│   ├── shared/
│   │   ├── types.ts                   # Core type definitions
│   │   ├── recommendationTypes.ts
│   │   ├── dailyRecommendationTypes.ts
│   │   └── adaptiveTypes.ts
│   ├── tests/
│   │   ├── activityFeatures.test.ts
│   │   └── recommendationGenerator.test.ts
│   └── utils/                         # Utility scripts
│       ├── createTestCoaches.js
│       ├── seedCoaches.ts
│       ├── seedPlans.js
│       └── setupTestCoachAuth.ts
├── workers/
│   ├── src/
│   │   ├── index.js                   # Main Cloudflare Worker
│   │   ├── strava.js                  # Strava OAuth & API
│   │   ├── stravaHelpers.js           # Activity matching logic
│   │   └── config.js                  # Worker configuration
│   └── package.json
└── Architecture.md                     # This file
```

---

## API Endpoints

### Strava Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/strava/auth?userId={id}` | Initiate OAuth flow |
| GET | `/api/strava/callback` | OAuth callback handler |
| POST | `/api/strava/sync` | Fetch activities for date range |
| POST | `/api/strava/match-activity` | Match single activity to workout |
| POST | `/api/strava/disconnect` | Disconnect Strava account |
| GET | `/api/strava/status?userId={id}` | Check connection status |

### Coach Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/coaches` | List all available coaches |
| POST | `/api/coach/signup` | Register new coach |
| GET | `/api/coach/profile?coachId={id}` | Get coach profile |
| POST | `/api/coach/update-profile` | Update coach information |
| GET | `/api/coach/reviews?coachId={id}` | Get coach's review queue |
| POST | `/api/coach/submit-review` | Submit completed review |
| POST | `/api/coach/connect` | Request coach connection |
| POST | `/api/coach/create-stripe-account` | Create Stripe Connect account |
| POST | `/api/coach/verify-stripe-account` | Verify Stripe onboarding |
| POST | `/api/coach/create-subscription-checkout` | Create subscription session |
| POST | `/api/coach/create-portal-session` | Create billing portal session |

### Admin Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/pending-coaches` | List coaches pending approval |
| POST | `/api/admin/approve-coach` | Approve coach account |
| POST | `/api/admin/check-stripe-status` | Verify coach Stripe status |

### Recommendation Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/recommendations/daily?userId={id}` | Get daily recommendations |
| POST | `/api/recommendations/:id/accept` | Accept recommendation |

### Payment Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/create-payment-intent` | Create Stripe payment intent |
| POST | `/api/webhook` | Stripe webhook handler |

### Utility Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/debug/env` | Environment debug info |

---

## Deployment

### Frontend Deployment

The React application is built with Vite and can be deployed to:
- **Cloudflare Pages** (recommended for integration with Workers)
- **Vercel**
- **Netlify**

Build command:
```bash
npm run build
```

### Backend Deployment

Cloudflare Workers are deployed using Wrangler:

```bash
cd workers
npx wrangler deploy
```

### Environment Variables

#### Worker Environment Variables
```bash
STRAVA_CLIENT_SECRET=<strava_secret>
STRIPE_SECRET_KEY=<stripe_key>
FIREBASE_PROJECT_ID=your-main-project-id
COACH_FIREBASE_PROJECT_ID=your-coach-project-id
```

#### Cloudflare KV Namespaces
- `STRAVA_RATE_LIMIT` - Rate limiting storage
- `SYNC_CACHE` - Activity sync result cache
- `CONNECTION_CACHE` - Strava connection cache

### Database Setup

1. Create Firebase projects:
   - Main project for runner data
   - Coach project for coach authentication

2. Initialize Firestore collections:
   - `runningPlans`
   - `stravaConnections`
   - `userProfiles`
   - `dailyRecommendations`
   - `coaches`
   - `coachReviews`
   - `subscriptions`

3. Set up Firestore security rules for data access control

### Third-Party Service Setup

1. **Strava API**:
   - Register application at https://www.strava.com/settings/api
   - Set callback URL to worker endpoint
   - Obtain Client ID and Secret

2. **Stripe**:
   - Create account at https://stripe.com
   - Enable Stripe Connect for coach payments
   - Configure webhooks for subscription events
   - Obtain API keys (publishable and secret)

---

## Development Setup

### Prerequisites
- Node.js 18+
- npm or yarn
- Cloudflare account (for Workers and KV)
- Firebase account
- Strava API credentials
- Stripe account

### Local Development

1. **Clone repository**:
   ```bash
   git clone https://github.com/yourusername/RunPlan-01.git
   cd RunPlan-01
   ```

2. **Install frontend dependencies**:
   ```bash
   npm install
   ```

3. **Install worker dependencies**:
   ```bash
   cd workers
   npm install
   cd ..
   ```

4. **Start frontend dev server**:
   ```bash
   npm run dev
   # Runs on http://localhost:5174
   ```

5. **Start worker dev server**:
   ```bash
   cd workers
   npx wrangler dev
   # Runs on http://localhost:8787
   ```

6. **Configure environment variables**:
   - Create `.env` file in root for frontend
   - Create `wrangler.toml` in workers/ for backend secrets

---

## Performance Optimizations

### Caching Strategy

1. **Strava Activity Cache** (KV):
   - Cache duration: 5 minutes
   - Reduces API calls by 95%
   - Invalidated on manual sync

2. **Connection Cache** (KV):
   - Cache duration: 15 minutes
   - Reduces Firestore reads
   - Auto-refresh on token expiry

3. **Template Preloading**:
   - Training plan templates loaded at build time
   - Reduces initial load time

### Rate Limiting

- **Strava API**: 200 requests/15min, 2000 requests/day
- **Cloudflare Workers**: No cold starts, edge-based execution
- **Firestore**: Batched reads and writes to minimize operations

### Code Splitting

- React components lazy-loaded by route
- Vite automatically splits chunks
- Reduces initial bundle size

---

## Testing

### Unit Tests
- `activityFeatures.test.ts` - Activity feature extraction
- `recommendationGenerator.test.ts` - Recommendation algorithm
- `ActivityUpdateService.test.ts` - Event service

### Running Tests
```bash
npm test
```

---

## Contributing

### Code Style
- TypeScript for type safety
- ESLint for code quality
- Prettier for formatting

### Commit Guidelines
- Use conventional commits
- Include descriptive messages
- Reference issues when applicable

---

## License

Copyright © 2024 RunPlan. All rights reserved.

---

## Support

For issues, feature requests, or questions:
- Email: support@runplan.run
- GitHub Issues: https://github.com/yourusername/RunPlan-01/issues

---

**Last Updated**: November 6, 2025
**Version**: 1.0.0

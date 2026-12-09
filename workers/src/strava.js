// Strava API Integration for RunPlan Adaptive Training
// Handles OAuth, token management, and activity syncing

// 👉 Your Strava API app's Client ID is read from env.STRAVA_CLIENT_ID
//    (a [vars] entry in wrangler config; see wrangler.jsonc.example).
const STRAVA_API_BASE = "https://www.strava.com/api/v3";
const STRAVA_AUTH_URL = "https://www.strava.com/oauth";

// Main Firebase project for Strava tokens (public feature for runners).
// 👉 Set env.FIREBASE_MAIN_PROJECT_ID (.dev.vars / wrangler vars).
// Note: the coach dashboard project (COACH_FIREBASE_PROJECT_ID) is ONLY for coach authentication.

/**
 * Firestore helper for Main project (Strava token storage)
 */
async function firestoreMainRequest(env, method, path, body = null) {
  const url = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_MAIN_PROJECT_ID}/databases/(default)/documents${path}`;

  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Dashboard Firestore error: ${error}`);
  }

  return response.json();
}

/**
 * Convert Firestore document to plain object
 */
function firestoreToObject(doc) {
  if (!doc.fields) return null;

  const obj = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    if (value.stringValue !== undefined) obj[key] = value.stringValue;
    else if (value.integerValue !== undefined)
      obj[key] = parseInt(value.integerValue);
    else if (value.doubleValue !== undefined) obj[key] = value.doubleValue;
    else if (value.booleanValue !== undefined) obj[key] = value.booleanValue;
    else if (value.timestampValue !== undefined)
      obj[key] = value.timestampValue;
  }
  return obj;
}

/**
 * Convert plain object to Firestore document
 */
function objectToFirestore(obj) {
  const fields = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;

    if (typeof value === "string") {
      fields[key] = { stringValue: value };
    } else if (typeof value === "number") {
      if (Number.isInteger(value)) {
        fields[key] = { integerValue: value.toString() };
      } else {
        fields[key] = { doubleValue: value };
      }
    } else if (typeof value === "boolean") {
      fields[key] = { booleanValue: value };
    }
  }
  return { fields };
}

/**
 * Simple token encryption using Web Crypto API
 * In production, consider using a more robust encryption method
 */
async function encryptToken(token, env) {
  // For now, we'll use base64 encoding
  // In production, implement proper encryption with env.ENCRYPTION_KEY
  return btoa(token);
}

async function decryptToken(encryptedToken, env) {
  try {
    return atob(encryptedToken);
  } catch (error) {
    throw new Error("Failed to decrypt token");
  }
}

/**
 * Generate secure random state for OAuth
 * Now includes the frontend URL for proper redirect after callback
 */
function generateState(userId, frontendUrl) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  // Use JSON to avoid issues with colons in URLs
  return btoa(JSON.stringify({ userId, timestamp, random, frontendUrl }));
}

/**
 * Verify and parse OAuth state
 */
function verifyState(state) {
  try {
    const decoded = atob(state);
    const data = JSON.parse(decoded);
    const { userId, timestamp, random, frontendUrl } = data;

    // Check if state is not older than 10 minutes
    const age = Date.now() - parseInt(timestamp);
    if (age > 10 * 60 * 1000) {
      throw new Error("State expired");
    }

    return { userId, timestamp, random, frontendUrl };
  } catch (error) {
    throw new Error("Invalid state");
  }
}

/**
 * Exchange authorization code for tokens
 */
async function exchangeCodeForTokens(code, env) {
  const response = await fetch(`${STRAVA_AUTH_URL}/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Strava token exchange failed: ${error}`);
  }

  return response.json();
}

/**
 * Refresh expired access token
 */
async function refreshAccessToken(refreshToken, env) {
  const response = await fetch(`${STRAVA_AUTH_URL}/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Strava token refresh failed: ${error}`);
  }

  return response.json();
}

/**
 * Rate limiter for Strava API
 * Strava limits: 200 requests/15min, 2000 requests/day
 */
class StravaRateLimiter {
  constructor(env) {
    this.env = env;
    this.kvNamespace = env.STRAVA_RATE_LIMIT; // KV namespace for rate limiting
  }

  async checkLimit() {
    if (!this.kvNamespace) {
      // Skip rate limiting if KV not configured (local dev)
      return true;
    }

    const now = Date.now();
    const minuteKey = `strava:limit:15min:${Math.floor(
      now / (15 * 60 * 1000)
    )}`;
    const dayKey = `strava:limit:day:${new Date().toISOString().split("T")[0]}`;

    // Get current counts
    const [minuteCount, dayCount] = await Promise.all([
      this.kvNamespace.get(minuteKey),
      this.kvNamespace.get(dayKey),
    ]);

    const minute = parseInt(minuteCount || "0");
    const day = parseInt(dayCount || "0");

    // Check limits
    if (minute >= 200) {
      throw new Error("Strava rate limit exceeded (15-minute window)");
    }
    if (day >= 2000) {
      throw new Error("Strava rate limit exceeded (daily limit)");
    }

    // Increment counters
    await Promise.all([
      this.kvNamespace.put(minuteKey, (minute + 1).toString(), {
        expirationTtl: 15 * 60, // 15 minutes
      }),
      this.kvNamespace.put(dayKey, (day + 1).toString(), {
        expirationTtl: 24 * 60 * 60, // 24 hours
      }),
    ]);

    return true;
  }
}

/**
 * Fetch activities from Strava
 *
 * ✅ FIX: The 'before' parameter is now INCLUSIVE by adding +1 day
 * Strava's API uses exclusive 'before' timestamp, meaning activities must have
 * start times BEFORE (not including) the given timestamp. To include activities
 * on the 'before' date, we add 86400 seconds (1 day) to shift the boundary
 * to midnight of the NEXT day.
 *
 * Example:
 * - Request range: Nov 2 to Nov 6
 * - Strava API call: after=Nov2_00:00, before=Nov7_00:00 (Nov 6 + 1 day)
 * - Result: Includes all activities from Nov 2 through Nov 6 (inclusive)
 */
async function fetchStravaActivities(accessToken, after, before) {
  const afterTimestamp = Math.floor(new Date(after).getTime() / 1000);
  const beforeTimestamp = Math.floor(new Date(before).getTime() / 1000) + 86400; // +1 day to make inclusive

  const params = new URLSearchParams({
    after: afterTimestamp.toString(),
    before: beforeTimestamp.toString(),
    per_page: "50",
  });

  const response = await fetch(
    `${STRAVA_API_BASE}/athlete/activities?${params}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Strava API error: ${error}`);
  }

  const activities = await response.json();

  // Filter for running activities only
  return activities.filter((a) => a.type === "Run");
}

/**
 * Get or refresh Strava connection
 */
async function getStravaConnection(userId, env) {
  // Get connection from Main Firebase
  const doc = await firestoreMainRequest(
    env,
    "GET",
    `/stravaConnections/${userId}`
  );
  const connection = firestoreToObject(doc);

  if (!connection) {
    throw new Error("Strava not connected");
  }

  // Check if token needs refresh (15 min buffer)
  const now = Date.now();
  if (connection.expiresAt < now + 15 * 60 * 1000) {
    console.log("Refreshing Strava token");

    const decryptedRefreshToken = await decryptToken(
      connection.refreshToken,
      env
    );
    const tokens = await refreshAccessToken(decryptedRefreshToken, env);

    // Update connection with new tokens
    const newConnection = {
      ...connection,
      accessToken: await encryptToken(tokens.access_token, env),
      refreshToken: await encryptToken(tokens.refresh_token, env),
      expiresAt: Date.now() + tokens.expires_in * 1000,
      lastSyncAt: new Date().toISOString(),
    };

    await firestoreMainRequest(
      env,
      "PATCH",
      `/stravaConnections/${userId}`,
      objectToFirestore(newConnection)
    );

    return {
      ...newConnection,
      accessToken: tokens.access_token, // Return decrypted token
    };
  }

  // Decrypt and return connection
  return {
    ...connection,
    accessToken: await decryptToken(connection.accessToken, env),
  };
}

/**
 * Fetch heart rate and time streams for a specific activity
 *
 * Returns detailed heart rate data over time for precise TRIMP calculation.
 * Stream data includes:
 * - heartrate.data: Array of HR values (bpm) - one per second
 * - time.data: Array of time values (seconds from start)
 *
 * @param {string} accessToken - Valid Strava access token
 * @param {number} activityId - Strava activity ID
 * @returns {Promise<Object|null>} Stream data or null if not available
 */
async function fetchActivityStreams(accessToken, activityId) {
  const params = new URLSearchParams({
    keys: 'time,heartrate',
    key_by_type: 'true',
  });

  const response = await fetch(
    `${STRAVA_API_BASE}/activities/${activityId}/streams?${params}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  // Activity might not have HR data - this is not an error
  if (response.status === 404) {
    console.log(`No stream data for activity ${activityId}`);
    return null;
  }

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Strava Streams API error: ${error}`);
  }

  const streams = await response.json();

  // Validate that we got heartrate data
  if (!streams.heartrate || !streams.heartrate.data || streams.heartrate.data.length === 0) {
    console.log(`Activity ${activityId} has no heart rate stream data`);
    return null;
  }

  return streams;
}

/**
 * Disconnect Strava account
 */
async function disconnectStrava(userId, env) {
  await firestoreMainRequest(env, "DELETE", `/stravaConnections/${userId}`);
}

export {
  generateState,
  verifyState,
  exchangeCodeForTokens,
  refreshAccessToken,
  encryptToken,
  decryptToken,
  StravaRateLimiter,
  fetchStravaActivities,
  fetchActivityStreams,
  getStravaConnection,
  disconnectStrava,
  firestoreMainRequest,
  objectToFirestore,
  firestoreToObject,
};

# Strava Custom Configuration Feature - Revised Specification

## Problem Statement

The RunPlan web application has a hardcoded Strava API integration limited to **1 athlete** (the developer). Users who want to connect their own Strava accounts cannot do so without the developer manually increasing the athlete limit on the Strava API application.

### Current State

| Aspect | Value |
|--------|-------|
| Client ID | `YOUR_STRAVA_CLIENT_ID` (hardcoded in `strava.js`) |
| Application Name | RunPlan |
| Category | Data Importer |
| Callback Domain | `YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev` |
| Athlete Limit | 1 |

### Current Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  React App      │────▶│  Worker API      │────▶│  Strava API     │
│                 │     │                  │     │                 │
│ Connect Button  │     │ Hardcoded:       │     │ Client ID YOUR_STRAVA_CLIENT_ID │
│                 │     │ STRAVA_CLIENT_ID │     │ 1 athlete max   │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

**Key Files:**
- `workers/src/strava.js:4` - Hardcoded `STRAVA_CLIENT_ID = "YOUR_STRAVA_CLIENT_ID"`
- `workers/src/index.js` - OAuth endpoints (`/api/strava/auth`, `/api/strava/callback`)
- `src/react-app/components/Strava/StravaConnectionButton.tsx` - Connect UI

---

## Solution Overview

Allow users to configure their **own Strava API credentials** stored securely on the backend. The default developer credentials remain as a fallback.

### Key Principles

1. **Secrets stay server-side** - Client secrets and tokens never exposed to browser
2. **Encrypted storage** - All credentials encrypted at rest in Firestore
3. **Graceful fallback** - Default credentials used when no custom config exists
4. **Validation first** - Credentials tested before being saved
5. **Complete credential sets** - Enforce all required fields for each flow type

---

## Architecture

### Proposed Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND                                    │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────────┐  │
│  │ Settings Page   │    │ StravaConfig    │    │ StravaConnection    │  │
│  │                 │───▶│ Modal           │    │ Button              │  │
│  │ "Configure      │    │                 │    │                     │  │
│  │  Strava API"    │    │ Client ID       │    │ Shows status:       │  │
│  │                 │    │ Client Secret   │    │ • Using default     │  │
│  └─────────────────┘    │ [Optional]      │    │ • Using custom      │  │
│                         │ Access Token    │    │ • Connected         │  │
│                         │ Refresh Token   │    └─────────────────────┘  │
│                         └────────┬────────┘                              │
│                                  │                                       │
└──────────────────────────────────┼───────────────────────────────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │     POST /api/strava/config │
                    │     (credentials in body)   │
                    └──────────────┬──────────────┘
                                   │
┌──────────────────────────────────▼───────────────────────────────────────┐
│                              BACKEND                                      │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────────┐   │
│  │ /api/strava/    │    │ Firestore       │    │ Encryption Layer    │   │
│  │ config          │───▶│ stravaConfigs/  │◀───│                     │   │
│  │                 │    │ {userId}        │    │ AES-256-GCM         │   │
│  │ Validates creds │    │                 │    │                     │   │
│  │ before storing  │    │ clientId        │    └─────────────────────┘   │
│  └─────────────────┘    │ clientSecret*   │                              │
│                         │ accessToken*    │    * = encrypted             │
│  ┌─────────────────┐    │ refreshToken*   │                              │
│  │ /api/strava/    │    │ configuredAt    │                              │
│  │ auth            │    │ isCustom        │                              │
│  │                 │    └─────────────────┘                              │
│  │ Checks for      │                                                     │
│  │ custom config   │    ┌─────────────────┐                              │
│  │ Uses state      │───▶│ OAuth State     │                              │
│  │ parameter       │    │ {userId, ts}    │                              │
│  └─────────────────┘    └─────────────────┘                              │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

### Storage Architecture

**Frontend (localStorage) - Flags only, no secrets:**
```javascript
{
  hasCustomStravaConfig: true,        // Quick check without API call
  stravaConfigLastUpdated: "2025-..."  // Cache invalidation
}
```

**Backend (Firestore `stravaConfigs/{visitorId}`) - Encrypted secrets:**
```javascript
{
  clientId: "12345",                           // Plain text (not sensitive)
  clientSecret: "enc:aes256:iv:ciphertext",    // Encrypted
  accessToken: "enc:aes256:iv:ciphertext",     // Encrypted (optional)
  refreshToken: "enc:aes256:iv:ciphertext",    // Encrypted (optional)
  configType: "oauth" | "direct",              // Which flow to use
  configuredAt: "2025-12-26T00:00:00.000Z",
  lastValidated: "2025-12-26T00:00:00.000Z",
  isCustom: true
}
```

---

## Configuration Types

Users can configure Strava in two ways:

### Type 1: OAuth Flow (Recommended)

User provides Client ID and Client Secret. They go through Strava's OAuth authorization to generate tokens.

| Field | Required | Stored Where |
|-------|----------|--------------|
| Client ID | Yes | Firestore (plain) |
| Client Secret | Yes | Firestore (encrypted) |
| Access Token | Generated | Firestore (encrypted) |
| Refresh Token | Generated | Firestore (encrypted) |

**Flow:**
1. User enters Client ID + Client Secret in modal
2. Backend validates by checking Strava API metadata endpoint
3. Credentials stored encrypted in Firestore
4. User clicks "Connect to Strava"
5. OAuth flow uses their credentials
6. Tokens stored encrypted alongside credentials

### Type 2: Direct Token Entry (Advanced)

User has already generated tokens externally (via Postman, Strava's API playground, etc.) and enters them directly.

| Field | Required | Stored Where |
|-------|----------|--------------|
| Client ID | Yes | Firestore (plain) |
| Client Secret | Yes | Firestore (encrypted) |
| Access Token | Yes | Firestore (encrypted) |
| Refresh Token | Yes | Firestore (encrypted) |

**Why require all 4?** Access tokens expire (~6 hours). Without Client ID + Client Secret + Refresh Token, we cannot refresh the token automatically.

---

## API Endpoints

### New Endpoints

#### `POST /api/strava/config`

Save custom Strava configuration.

**Request:**
```javascript
{
  clientId: "12345",
  clientSecret: "abcdef123456",
  accessToken: "optional_token",      // Required if configType = "direct"
  refreshToken: "optional_refresh",   // Required if configType = "direct"
  configType: "oauth" | "direct"
}
```

**Response (Success):**
```javascript
{
  success: true,
  message: "Strava configuration saved",
  configType: "oauth",
  validatedAt: "2025-12-26T00:00:00.000Z"
}
```

**Response (Validation Failed):**
```javascript
{
  success: false,
  error: "Invalid credentials",
  details: "Client ID not found or Client Secret incorrect"
}
```

**Validation Steps:**
1. Check required fields present
2. If `configType === "direct"`, verify access token works:
   ```javascript
   GET https://www.strava.com/api/v3/athlete
   Authorization: Bearer {accessToken}
   ```
3. If `configType === "oauth"`, verify client credentials by attempting a token refresh (if refresh token provided) or store for later OAuth validation
4. Encrypt secrets with AES-256-GCM
5. Store in Firestore

#### `GET /api/strava/config`

Check if custom configuration exists.

**Response:**
```javascript
{
  hasCustomConfig: true,
  configType: "oauth",
  clientId: "12345",           // Safe to expose
  configuredAt: "2025-12-26T00:00:00.000Z",
  isConnected: true,           // Has valid tokens
  lastSyncAt: "2025-12-26T12:00:00.000Z"
}
```

#### `DELETE /api/strava/config`

Remove custom configuration and revert to default.

**Response:**
```javascript
{
  success: true,
  message: "Custom configuration removed. Using default Strava connection."
}
```

### Modified Endpoints

#### `GET /api/strava/auth`

**Current:** Uses hardcoded `STRAVA_CLIENT_ID`

**Modified:**
1. Check if user has custom config in Firestore
2. Use custom `clientId` if exists, otherwise default
3. Encode user identifier in OAuth `state` parameter

```javascript
// State parameter (base64 encoded JSON)
{
  visitorId: "abc123",
  timestamp: 1703548800000,
  useCustom: true
}
```

#### `GET /api/strava/callback`

**Current:** Uses hardcoded credentials for token exchange

**Modified:**
1. Decode `state` parameter to get user ID
2. Fetch user's config from Firestore (if `useCustom: true`)
3. Use appropriate credentials for token exchange
4. Store tokens in `stravaConnections/{visitorId}` (existing)

#### `POST /api/strava/sync`

**Current:** Uses stored tokens only

**Modified:**
1. Before API call, check if tokens need refresh
2. If refresh needed, fetch custom credentials from `stravaConfigs`
3. Use appropriate Client ID/Secret for token refresh
4. Update stored tokens

---

## Frontend Components

### New: `StravaConfigModal.tsx`

Location: `src/react-app/components/Strava/StravaConfigModal.tsx`

```typescript
interface StravaConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigSaved: () => void;
  existingConfig?: {
    clientId: string;
    configType: 'oauth' | 'direct';
    configuredAt: string;
  };
}

interface ConfigFormData {
  clientId: string;
  clientSecret: string;
  accessToken: string;
  refreshToken: string;
  configType: 'oauth' | 'direct';
}
```

**UI States:**

1. **Initial/Empty** - Form with all fields, OAuth tab selected by default
2. **Loading** - Validating credentials with backend
3. **Error** - Show validation error message
4. **Success** - Show confirmation, close modal
5. **Existing Config** - Show current config with option to update or remove

**Tabs:**
- **OAuth Flow** (default): Client ID + Client Secret fields only
- **Direct Entry**: All 4 fields required

### New: `StravaSettingsSection.tsx`

Location: `src/react-app/components/Strava/StravaSettingsSection.tsx`

A dedicated settings section (not in ThemeSelector) for Strava configuration.

```tsx
<div className="p-4 border-b border-custom">
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      <Activity className="w-4 h-4 text-orange-500" />
      <h3 className="text-sm font-semibold text-secondary">
        Strava Integration
      </h3>
    </div>
    {hasCustomConfig && (
      <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">
        Custom API
      </span>
    )}
  </div>

  <p className="text-xs text-tertiary mb-3">
    {hasCustomConfig
      ? `Using your Strava API (Client ID: ${clientId})`
      : "Using default Strava connection (limited to 1 athlete)"
    }
  </p>

  <button
    onClick={() => setShowConfigModal(true)}
    className="w-full px-4 py-2 bg-orange-500 text-white rounded-lg
               hover:bg-orange-600 transition flex items-center justify-center gap-2"
  >
    <Settings className="w-4 h-4" />
    {hasCustomConfig ? "Update Strava API Config" : "Configure Your Strava API"}
  </button>

  {hasCustomConfig && (
    <button
      onClick={handleRemoveConfig}
      className="w-full mt-2 px-4 py-2 text-red-500 border border-red-200
                 rounded-lg hover:bg-red-50 transition text-sm"
    >
      Remove Custom Configuration
    </button>
  )}
</div>
```

### Modified: `StravaConnectionButton.tsx`

Add indicator for which credentials are being used:

```tsx
// After the connect button
{isConnected && (
  <div className="flex items-center gap-1 text-xs text-tertiary mt-1">
    {hasCustomConfig ? (
      <>
        <Shield className="w-3 h-3 text-green-500" />
        <span>Connected with your API credentials</span>
      </>
    ) : (
      <>
        <Info className="w-3 h-3" />
        <span>Connected with default credentials</span>
      </>
    )}
  </div>
)}
```

---

## Backend Implementation

### New: Encryption Utilities

Location: `workers/src/encryption.js`

```javascript
/**
 * Encrypt sensitive data using AES-256-GCM
 * Uses Web Crypto API available in Cloudflare Workers
 */
export async function encrypt(plaintext, secretKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secretKey).slice(0, 32),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext)
  );

  // Format: enc:aes256gcm:base64(iv):base64(ciphertext)
  const ivB64 = btoa(String.fromCharCode(...iv));
  const ctB64 = btoa(String.fromCharCode(...new Uint8Array(ciphertext)));

  return `enc:aes256gcm:${ivB64}:${ctB64}`;
}

export async function decrypt(encrypted, secretKey) {
  const [prefix, algo, ivB64, ctB64] = encrypted.split(':');

  if (prefix !== 'enc' || algo !== 'aes256gcm') {
    throw new Error('Invalid encrypted format');
  }

  const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
  const ciphertext = Uint8Array.from(atob(ctB64), c => c.charCodeAt(0));

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secretKey).slice(0, 32),
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );

  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(plaintext);
}
```

**Required Environment Variable:**
```bash
STRAVA_CONFIG_ENCRYPTION_KEY=<32-character-random-string>
```

### Modified: `workers/src/strava.js`

```javascript
const DEFAULT_STRAVA_CLIENT_ID = "YOUR_STRAVA_CLIENT_ID";

/**
 * Get Strava credentials for a user
 * Checks for custom config first, falls back to default
 */
export async function getStravaCredentials(visitorId, env) {
  // Check for custom config
  const customConfig = await getCustomStravaConfig(visitorId, env);

  if (customConfig && customConfig.isCustom) {
    return {
      clientId: customConfig.clientId,
      clientSecret: await decrypt(customConfig.clientSecret, env.STRAVA_CONFIG_ENCRYPTION_KEY),
      isCustom: true
    };
  }

  // Fall back to default
  return {
    clientId: DEFAULT_STRAVA_CLIENT_ID,
    clientSecret: env.STRAVA_CLIENT_SECRET,
    isCustom: false
  };
}

/**
 * Fetch custom config from Firestore
 */
async function getCustomStravaConfig(visitorId, env) {
  const url = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/stravaConfigs/${visitorId}`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${await getFirebaseToken(env)}`,
    }
  });

  if (!response.ok) {
    return null;
  }

  const doc = await response.json();
  return firestoreToObject(doc.fields);
}

/**
 * Save custom config to Firestore
 */
export async function saveCustomStravaConfig(visitorId, config, env) {
  const encryptedConfig = {
    clientId: config.clientId,
    clientSecret: await encrypt(config.clientSecret, env.STRAVA_CONFIG_ENCRYPTION_KEY),
    configType: config.configType,
    configuredAt: new Date().toISOString(),
    lastValidated: new Date().toISOString(),
    isCustom: true
  };

  if (config.accessToken) {
    encryptedConfig.accessToken = await encrypt(config.accessToken, env.STRAVA_CONFIG_ENCRYPTION_KEY);
  }
  if (config.refreshToken) {
    encryptedConfig.refreshToken = await encrypt(config.refreshToken, env.STRAVA_CONFIG_ENCRYPTION_KEY);
  }

  // Save to Firestore
  await firestoreRequest(
    `stravaConfigs/${visitorId}`,
    'PATCH',
    encryptedConfig,
    env
  );

  return encryptedConfig;
}

/**
 * Validate Strava credentials
 */
export async function validateStravaCredentials(config) {
  if (config.configType === 'direct') {
    // Verify access token works
    const response = await fetch('https://www.strava.com/api/v3/athlete', {
      headers: {
        'Authorization': `Bearer ${config.accessToken}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Invalid access token: ${error.message || 'Unknown error'}`);
    }

    return { valid: true, athlete: await response.json() };
  }

  // For OAuth flow, we can't fully validate without completing OAuth
  // But we can do a basic format check
  if (!config.clientId || !config.clientSecret) {
    throw new Error('Client ID and Client Secret are required');
  }

  if (!/^\d+$/.test(config.clientId)) {
    throw new Error('Client ID must be numeric');
  }

  if (config.clientSecret.length < 20) {
    throw new Error('Client Secret appears to be invalid (too short)');
  }

  return { valid: true, pendingOAuth: true };
}
```

### Modified: `workers/src/index.js`

Add new endpoints and modify existing ones:

```javascript
// ============================================
// STRAVA CUSTOM CONFIG ENDPOINTS
// ============================================

// Save custom Strava configuration
app.post('/api/strava/config', async (c) => {
  const visitorId = c.req.header('X-Visitor-ID');
  if (!visitorId) {
    return c.json({ success: false, error: 'Visitor ID required' }, 400);
  }

  const body = await c.req.json();
  const { clientId, clientSecret, accessToken, refreshToken, configType } = body;

  // Validate required fields
  if (!clientId || !clientSecret) {
    return c.json({
      success: false,
      error: 'Client ID and Client Secret are required'
    }, 400);
  }

  if (configType === 'direct' && (!accessToken || !refreshToken)) {
    return c.json({
      success: false,
      error: 'Direct entry requires Access Token and Refresh Token'
    }, 400);
  }

  try {
    // Validate credentials
    const validation = await validateStravaCredentials({
      clientId, clientSecret, accessToken, refreshToken, configType
    });

    // Save encrypted config
    await saveCustomStravaConfig(visitorId, {
      clientId, clientSecret, accessToken, refreshToken, configType
    }, c.env);

    return c.json({
      success: true,
      message: 'Strava configuration saved',
      configType,
      validatedAt: new Date().toISOString(),
      ...(validation.athlete && { athleteName: validation.athlete.firstname })
    });

  } catch (error) {
    return c.json({
      success: false,
      error: 'Validation failed',
      details: error.message
    }, 400);
  }
});

// Get custom Strava configuration status
app.get('/api/strava/config', async (c) => {
  const visitorId = c.req.header('X-Visitor-ID');
  if (!visitorId) {
    return c.json({ hasCustomConfig: false });
  }

  const config = await getCustomStravaConfig(visitorId, c.env);

  if (!config || !config.isCustom) {
    return c.json({ hasCustomConfig: false });
  }

  // Check if connected (has tokens in stravaConnections)
  const connection = await getStravaConnection(visitorId, c.env);

  return c.json({
    hasCustomConfig: true,
    configType: config.configType,
    clientId: config.clientId,
    configuredAt: config.configuredAt,
    isConnected: !!connection?.accessToken,
    lastSyncAt: connection?.lastSyncAt
  });
});

// Delete custom Strava configuration
app.delete('/api/strava/config', async (c) => {
  const visitorId = c.req.header('X-Visitor-ID');
  if (!visitorId) {
    return c.json({ success: false, error: 'Visitor ID required' }, 400);
  }

  try {
    // Delete config document
    await firestoreRequest(
      `stravaConfigs/${visitorId}`,
      'DELETE',
      null,
      c.env
    );

    // Optionally: Also disconnect Strava (delete tokens)
    // await firestoreRequest(`stravaConnections/${visitorId}`, 'DELETE', null, c.env);

    return c.json({
      success: true,
      message: 'Custom configuration removed. Using default Strava connection.'
    });

  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to remove configuration'
    }, 500);
  }
});

// ============================================
// MODIFIED: /api/strava/auth
// ============================================

app.get('/api/strava/auth', async (c) => {
  const visitorId = c.req.query('visitorId');
  const redirectUri = c.req.query('redirectUri') || `${c.env.FRONTEND_URL}/strava/callback`;

  // Get credentials (custom or default)
  const credentials = await getStravaCredentials(visitorId, c.env);

  // Create state with user info (for callback)
  const state = Buffer.from(JSON.stringify({
    visitorId,
    timestamp: Date.now(),
    useCustom: credentials.isCustom
  })).toString('base64');

  const authUrl = new URL('https://www.strava.com/oauth/authorize');
  authUrl.searchParams.set('client_id', credentials.clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'read,activity:read_all');
  authUrl.searchParams.set('state', state);

  return c.json({ authUrl: authUrl.toString() });
});

// ============================================
// MODIFIED: /api/strava/callback
// ============================================

app.get('/api/strava/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const error = c.req.query('error');

  if (error) {
    return c.redirect(`${c.env.FRONTEND_URL}?strava_error=${error}`);
  }

  // Decode state
  let stateData;
  try {
    stateData = JSON.parse(Buffer.from(state, 'base64').toString());
  } catch {
    return c.redirect(`${c.env.FRONTEND_URL}?strava_error=invalid_state`);
  }

  const { visitorId, useCustom } = stateData;

  // Get appropriate credentials
  const credentials = await getStravaCredentials(visitorId, c.env);

  // Exchange code for tokens
  const tokenResponse = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      code,
      grant_type: 'authorization_code'
    })
  });

  if (!tokenResponse.ok) {
    const error = await tokenResponse.text();
    console.error('Token exchange failed:', error);
    return c.redirect(`${c.env.FRONTEND_URL}?strava_error=token_exchange_failed`);
  }

  const tokens = await tokenResponse.json();

  // Store tokens in stravaConnections (existing pattern)
  await saveStravaConnection(visitorId, {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: tokens.expires_at,
    athleteId: tokens.athlete.id,
    athleteName: `${tokens.athlete.firstname} ${tokens.athlete.lastname}`,
    connectedAt: new Date().toISOString(),
    usesCustomCredentials: useCustom
  }, c.env);

  return c.redirect(`${c.env.FRONTEND_URL}?strava_connected=true`);
});
```

---

## Migration & Edge Cases

### Scenario: User Switches from Default to Custom

1. User connects with default credentials
2. Later, user configures custom credentials
3. **Behavior:** Existing connection remains valid until next token refresh
4. **On next refresh:** System detects custom config, uses those credentials
5. **If refresh fails:** Prompt user to re-authenticate with new credentials

### Scenario: User Removes Custom Config

1. User has custom config and active connection
2. User removes custom config
3. **Behavior:**
   - Config deleted from `stravaConfigs`
   - Connection in `stravaConnections` remains (tokens still valid)
   - On next refresh: Falls back to default credentials
   - **If refresh fails:** User must reconnect with default flow

### Scenario: Custom Credentials Become Invalid

1. User's Strava API app is deleted/revoked on Strava's side
2. **Detection:** Token refresh fails with specific error code
3. **Handling:**
   - Mark config as `needsRevalidation: true`
   - Show warning in UI: "Your Strava API credentials need attention"
   - Prompt user to update credentials or remove custom config

### Scenario: Rate Limiting

Each Strava app has separate rate limits:
- 100 requests / 15 minutes
- 1000 requests / day

**Benefit of custom config:** User's rate limit is separate from developer's app.

**Handling:** Track rate limit headers per credential set:
```javascript
{
  // In stravaConfigs/{visitorId}
  rateLimitRemaining: 95,
  rateLimitResetAt: "2025-12-26T12:15:00.000Z"
}
```

---

## Security Considerations

### Encryption

| Data | Storage | Encryption |
|------|---------|------------|
| Client ID | Firestore | Plain text (not sensitive) |
| Client Secret | Firestore | AES-256-GCM |
| Access Token | Firestore | AES-256-GCM |
| Refresh Token | Firestore | AES-256-GCM |

### Access Control

- Custom configs stored per `visitorId`
- No cross-user access possible
- Backend validates visitor ID on all requests

### Secrets Never in Browser

- Client Secret only sent once (during config save)
- Transmitted over HTTPS
- Immediately encrypted on backend
- Never returned to frontend

### Encryption Key Management

```bash
# Generate a secure key
openssl rand -base64 32

# Set in Cloudflare Workers
wrangler secret put STRAVA_CONFIG_ENCRYPTION_KEY
```

---

## User Documentation

### How to Create Your Strava API Application

1. Go to [https://www.strava.com/settings/api](https://www.strava.com/settings/api)
2. Click **Create an App** (or **Edit** if you have one)
3. Fill in the required fields:

| Field | Value |
|-------|-------|
| Application Name | Any name (e.g., "My RunPlan") |
| Category | "Data Importer" or "Training Analysis" |
| Website | Any URL (e.g., `https://example.com`) |
| Description | Brief description of usage |
| **Authorization Callback Domain** | `YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev` |

4. After creation, note your **Client ID** and **Client Secret**

### How to Configure in RunPlan

1. Click the **Settings** icon in RunPlan
2. Find the **Strava Integration** section
3. Click **Configure Your Strava API**
4. Choose your method:

**OAuth Flow (Recommended):**
- Enter Client ID and Client Secret
- Click Save
- Click "Connect to Strava" to authorize

**Direct Entry (Advanced):**
- Switch to "Direct Entry" tab
- Enter all 4 values (Client ID, Secret, Access Token, Refresh Token)
- Click Save
- Connection is immediate (no OAuth redirect needed)

### How to Get Tokens Directly (Advanced)

1. Go to your Strava API settings page
2. Your Access Token and Refresh Token are shown (if you have an app)
3. Or use the Strava OAuth playground
4. Or use a tool like Postman to complete the OAuth flow manually

---

## Files to Create/Modify

### New Files

| File | Purpose |
|------|---------|
| `workers/src/encryption.js` | AES encryption/decryption utilities |
| `src/react-app/components/Strava/StravaConfigModal.tsx` | Configuration modal |
| `src/react-app/components/Strava/StravaSettingsSection.tsx` | Settings UI section |

### Modified Files

| File | Changes |
|------|---------|
| `workers/src/strava.js` | Add `getStravaCredentials()`, `saveCustomStravaConfig()`, `validateStravaCredentials()` |
| `workers/src/index.js` | Add config endpoints, modify auth/callback endpoints |
| `src/react-app/components/Strava/StravaConnectionButton.tsx` | Show credential source indicator |
| `src/react-app/components/ThemeSelector.tsx` | Import and include `StravaSettingsSection` |

### Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `STRAVA_CONFIG_ENCRYPTION_KEY` | AES encryption key (32 chars) | Yes (new) |
| `STRAVA_CLIENT_SECRET` | Default app secret | Yes (existing) |

---

## Testing Plan

### Unit Tests

1. **Encryption round-trip:** Encrypt → Decrypt returns original
2. **Credential validation:** Test valid/invalid credentials
3. **Config storage:** Save and retrieve from Firestore

### Integration Tests

| Test | Steps | Expected |
|------|-------|----------|
| Default flow | Connect without custom config | Uses Client ID YOUR_STRAVA_CLIENT_ID |
| Custom OAuth flow | Configure custom creds → Connect | Uses custom Client ID in OAuth URL |
| Custom direct flow | Enter all 4 values | Immediate connection, no OAuth |
| Fallback | Remove custom config | Falls back to default |
| Invalid creds | Enter wrong secret | Error message, not saved |
| Token refresh | Wait for token expiry | Refresh uses correct credentials |

### Manual Testing Checklist

- [ ] Configure custom credentials (OAuth type)
- [ ] Configure custom credentials (Direct type)
- [ ] Connect to Strava with custom credentials
- [ ] Verify activities sync correctly
- [ ] Remove custom configuration
- [ ] Verify fallback to default works
- [ ] Test with invalid credentials (expect error)
- [ ] Test token refresh with custom credentials
- [ ] Verify encryption (check Firestore - secrets should be `enc:...`)

---

## Implementation Order

### Phase 1: Backend Infrastructure
1. Create `encryption.js` with encrypt/decrypt functions
2. Add `STRAVA_CONFIG_ENCRYPTION_KEY` to environment
3. Add config CRUD functions to `strava.js`
4. Add `/api/strava/config` endpoints to `index.js`

### Phase 2: OAuth Flow Modification
1. Modify `/api/strava/auth` to use custom credentials
2. Modify `/api/strava/callback` to decode state and use correct credentials
3. Modify token refresh logic to check for custom credentials

### Phase 3: Frontend UI
1. Create `StravaConfigModal.tsx`
2. Create `StravaSettingsSection.tsx`
3. Add settings section to app (in ThemeSelector or separate settings page)
4. Update `StravaConnectionButton.tsx` with credential indicator

### Phase 4: Testing & Polish
1. Test all flows manually
2. Add error handling and edge cases
3. Update user documentation
4. Deploy to production

---

## Rollback Plan

If issues arise:

1. **Disable custom config UI:** Hide the settings section
2. **Force default credentials:** Modify `getStravaCredentials()` to always return default
3. **Keep data:** Custom configs remain in Firestore but aren't used
4. **Fix forward:** Address issues and re-enable

No data loss occurs; users simply use default credentials until fixed.

---

**Last Updated:** December 26, 2025
**Status:** Specification Complete - Ready for Implementation

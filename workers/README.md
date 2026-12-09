# RunPlan Cloudflare Worker

Backend API for the RunPlan training platform, built with [Hono](https://hono.dev/) and deployed on Cloudflare Workers.

## Quick Start

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Deploy to production
npm run deploy
```

## Development

### Local Development

```bash
npm run dev
```

Server runs on http://localhost:8787

Test the health endpoint:
```bash
curl http://localhost:8787/api/health
```

### Testing

```bash
# Test local server
npm run test:local

# Test production
npm run test:prod
```

## Deployment

### Simple Deployment

```bash
npm run deploy
```

This runs the automated deployment script with:
- ✅ Authentication checks
- ✅ Configuration validation
- ✅ Confirmation prompt
- ✅ Deployment to Cloudflare
- ✅ Health check verification

### Force Deployment (No Confirmation)

```bash
npm run deploy:force
```

### Update Secrets

```bash
npm run secrets
```

Updates production secrets from `.dev.vars` file.

## Monitoring

### View Live Logs

```bash
npm run tail
# or
npm run logs
```

### View Deployment History

```bash
wrangler deployments list
```

### Rollback

```bash
wrangler rollback
```

## Project Structure

```
workers/
├── src/
│   ├── index.js          # Main API handler (Hono app)
│   └── strava.js         # Strava integration module
├── deploy.sh             # Automated deployment script
├── update-secrets.sh     # Secrets management script
├── test-endpoints.sh     # API testing script
├── .dev.vars            # Local environment variables (not committed)
├── wrangler.jsonc        # Cloudflare Worker configuration
├── package.json          # npm scripts and dependencies
├── DEPLOYMENT.md         # Comprehensive deployment guide
└── README.md            # This file
```

## API Endpoints

### Core
- `GET /api/health` - Health check

### Strava Integration
- `GET /api/strava/auth` - OAuth authorization URL
- `GET /api/strava/callback` - OAuth callback
- `POST /api/strava/sync` - Sync activities
- `GET /api/strava/activity/:id/streams` - **NEW**: Fetch HR streams
- `POST /api/strava/disconnect` - Disconnect Strava
- `GET /api/strava/status` - Connection status

### Coach Operations
- `POST /api/coach/signup` - Coach registration
- `GET /api/coach/profile` - Get coach profile
- `POST /api/coach/update-profile` - Update profile
- `GET /api/coach/reviews` - List review requests
- `POST /api/coach/submit-review` - Submit review

### Payment Processing
- `POST /api/create-payment-intent` - Create payment
- `POST /api/coach/create-subscription-checkout` - Subscription checkout
- `POST /api/webhook` - Stripe webhook handler

## Environment Variables

Create a `.dev.vars` file for local development:

```bash
# Main Firebase Project
FIREBASE_API_KEY=your_api_key
FIREBASE_PROJECT_ID=your-main-project-id

# Coach Firebase Project
COACH_FIREBASE_API_KEY=your_coach_api_key
COACH_FIREBASE_PROJECT_ID=your-coach-project-id

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Resend Email
RESEND_API_KEY=re_...

# Strava OAuth
STRAVA_CLIENT_ID=your_strava_client_id
STRAVA_CLIENT_SECRET=your_secret

# Application URLs
FRONTEND_URL=http://localhost:5174  # or https://runplan.run
```

**Never commit `.dev.vars` to git!**

## New Features (November 2025)

### Zone-Based TRIMP System

The worker now supports fetching heart rate streams from Strava for accurate zone-based TRIMP calculation.

**New Endpoint**:
```
GET /api/strava/activity/:activityId/streams?userId={userId}
```

**Features**:
- Fetches detailed HR stream data from Strava
- Caches in Firestore (`activityStreams` collection)
- Returns cached data instantly on subsequent requests
- Preserves Strava rate limits (100/15min, 1000/day)

See `DEPLOYMENT.md` for full documentation.

## Documentation

- **DEPLOYMENT.md** - Comprehensive deployment guide
- **[CLAUDE.md](../CLAUDE.md)** - Project documentation
- **[trimp-model.md](../trimp-model.md)** - TRIMP calculation documentation

## Tech Stack

- **Runtime**: Cloudflare Workers
- **Framework**: Hono 4.9
- **Database**: Firebase Firestore (REST API)
- **Payments**: Stripe API
- **Email**: Resend API
- **OAuth**: Strava API

## Useful Commands

```bash
# Development
npm run dev              # Start local server

# Deployment
npm run deploy           # Deploy with confirmation
npm run deploy:force     # Deploy without confirmation
npm run secrets          # Update production secrets

# Testing
npm run test             # Test production
npm run test:local       # Test local server
npm run test:prod        # Test production server

# Monitoring
npm run tail             # Stream live logs
npm run logs             # Alias for tail
```

## Troubleshooting

### "wrangler: command not found"

```bash
npm install -g wrangler
```

### "Not authenticated with Cloudflare"

```bash
wrangler login
```

### Deployment fails

1. Check syntax: `node --check src/index.js`
2. Verify configuration: `cat wrangler.jsonc`
3. Check logs: `wrangler tail`
4. See DEPLOYMENT.md for more

## Support

- **Cloudflare Workers**: https://developers.cloudflare.com/workers/
- **Hono Documentation**: https://hono.dev/
- **Strava API**: https://developers.strava.com/

---

**Last Updated**: November 7, 2025

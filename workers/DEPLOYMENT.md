# Worker Deployment Guide

This guide covers automated deployment of the RunPlan Cloudflare Worker API.

---

## Quick Start

### Deploy to Production

```bash
cd workers
npm run deploy
```

This will:
- ✅ Check authentication
- ✅ Validate configuration
- ✅ Show deployment preview
- ✅ Ask for confirmation
- ✅ Deploy to Cloudflare
- ✅ Test health endpoint
- ✅ Show deployment info

### Deploy Without Confirmation

```bash
npm run deploy:force
```

---

## Setup (First Time Only)

### 1. Install Wrangler CLI

```bash
npm install -g wrangler
```

### 2. Login to Cloudflare

```bash
wrangler login
```

This opens a browser for authentication.

### 3. Configure Secrets

Create `.dev.vars` file in `workers/` directory:

```bash
# Main Firebase Project (your-main-project-id)
FIREBASE_API_KEY=your_api_key
FIREBASE_PROJECT_ID=your-main-project-id

# Coach Firebase Project (your-coach-project-id)
COACH_FIREBASE_API_KEY=your_coach_api_key
COACH_FIREBASE_PROJECT_ID=your-coach-project-id

# Stripe (Test Mode for development, Production keys for deployment)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Resend Email
RESEND_API_KEY=re_...

# Strava OAuth
STRAVA_CLIENT_ID=your_strava_client_id
STRAVA_CLIENT_SECRET=your_secret

# Application URLs
FRONTEND_URL=https://runplan.run  # or http://localhost:5174 for dev
```

### 4. Upload Secrets to Production

```bash
npm run secrets
```

This reads `.dev.vars` and uploads each secret to Cloudflare.

**⚠️ WARNING**: Make sure `.dev.vars` contains **production** values before running this!

---

## Deployment Scripts

### `deploy.sh`

Main deployment script with safety checks.

**Features**:
- Checks Cloudflare authentication
- Optionally checks for uncommitted changes
- Validates configuration
- Shows deployment preview
- Asks for confirmation
- Deploys to production
- Tests health endpoint
- Shows deployment info

**Usage**:
```bash
./deploy.sh           # Interactive (asks for confirmation)
./deploy.sh --yes     # Non-interactive (auto-confirm)
./deploy.sh -y        # Short form
```

### `update-secrets.sh`

Updates production secrets from `.dev.vars`.

**Features**:
- Reads `.dev.vars` file
- Shows secrets to be updated
- Asks for confirmation
- Uploads each secret
- Shows success/failure

**Usage**:
```bash
./update-secrets.sh
```

---

## NPM Scripts

All scripts should be run from the `workers/` directory:

```bash
# Development
npm run dev          # Start local development server (port 8787)

# Deployment
npm run deploy       # Deploy with confirmation
npm run deploy:force # Deploy without confirmation

# Secrets Management
npm run secrets      # Update production secrets

# Monitoring
npm run tail         # Stream live logs from production
npm run logs         # Alias for tail
```

---

## Deployment Checklist

### Before Each Deployment

- [ ] Test locally: `npm run dev`
- [ ] Verify endpoints work on localhost:8787
- [ ] Check for TypeScript errors (if applicable)
- [ ] Review changed files
- [ ] Update version in package.json (optional)

### First Time Deployment

- [ ] Install wrangler: `npm install -g wrangler`
- [ ] Login to Cloudflare: `wrangler login`
- [ ] Create `.dev.vars` with production secrets
- [ ] Upload secrets: `npm run secrets`
- [ ] Deploy worker: `npm run deploy`
- [ ] Test production endpoints

### Regular Deployments

- [ ] Test locally
- [ ] Run deployment: `npm run deploy`
- [ ] Test production endpoints
- [ ] Monitor logs: `npm run tail`

---

## Testing Deployment

### Health Check

```bash
curl https://runplan.run/api/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-11-07T12:00:00.000Z"
}
```

### Strava Status

```bash
curl "https://runplan.run/api/strava/status?userId=your_user_id"
```

### Activity Streams (New Endpoint)

```bash
curl "https://runplan.run/api/strava/activity/12345/streams?userId=your_user_id"
```

---

## Monitoring

### View Live Logs

```bash
npm run tail
```

This streams logs in real-time from production. Use Ctrl+C to exit.

### Filter Logs

```bash
wrangler tail --format pretty
wrangler tail --format json
```

### View Deployment History

```bash
wrangler deployments list
```

### Rollback to Previous Version

```bash
wrangler rollback
```

---

## Troubleshooting

### Authentication Errors

```bash
# Re-login to Cloudflare
wrangler logout
wrangler login
```

### Secret Upload Failures

```bash
# Update individual secret manually
echo "secret_value" | wrangler secret put SECRET_NAME
```

### Deployment Fails

1. **Check syntax errors**:
   ```bash
   # Look for JavaScript syntax errors in worker code
   node --check src/index.js
   ```

2. **Check wrangler.jsonc**:
   ```bash
   # Validate JSON configuration
   cat wrangler.jsonc | jsonc-parser
   ```

3. **Check account permissions**:
   ```bash
   wrangler whoami
   ```

4. **View detailed logs**:
   ```bash
   wrangler deploy --verbose
   ```

### API Endpoint Not Working

1. **Check route configuration** in `wrangler.jsonc`:
   ```jsonc
   {
     "routes": [
       { "pattern": "runplan.run/api/*", "zone_name": "runplan.run" }
     ]
   }
   ```

2. **Check DNS settings** in Cloudflare dashboard

3. **Wait for propagation** (can take 1-2 minutes)

4. **Check worker logs**:
   ```bash
   wrangler tail
   ```

---

## Deployment Workflow

### Development → Production

```bash
# 1. Test locally
cd workers
npm run dev
# Test on localhost:8787

# 2. Make changes
vim src/index.js

# 3. Test again
npm run dev

# 4. Deploy to production
npm run deploy

# 5. Monitor logs
npm run tail

# 6. Test production
curl https://runplan.run/api/health
```

### Emergency Rollback

```bash
# View deployments
wrangler deployments list

# Rollback to previous version
wrangler rollback

# Or rollback to specific version
wrangler rollback --message "deployment message"
```

---

## Environment Variables

### Development (.dev.vars)

Used for local development with `wrangler dev`.

```bash
# Local development URLs
FRONTEND_URL=http://localhost:5174
STRIPE_SECRET_KEY=sk_test_...  # Test mode
```

### Production (Cloudflare Secrets)

Uploaded via `npm run secrets` or `wrangler secret put`.

```bash
# Production URLs
FRONTEND_URL=https://runplan.run
STRIPE_SECRET_KEY=sk_live_...  # Live mode (when ready)
```

**Important**: Never commit `.dev.vars` to git!

---

## CI/CD (Future)

For automated deployments via GitHub Actions (when using GitHub):

```yaml
# .github/workflows/deploy-worker.yml
name: Deploy Worker

on:
  push:
    branches: [ main ]
    paths:
      - 'workers/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - name: Install Wrangler
        run: npm install -g wrangler
      - name: Deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
        run: |
          cd workers
          wrangler deploy
```

---

## Security Best Practices

1. **Never commit secrets**:
   - `.dev.vars` is in `.gitignore`
   - Use Cloudflare Secrets for production
   - Rotate secrets regularly

2. **Use different keys for dev/prod**:
   - Test mode Stripe keys for development
   - Production keys only in Cloudflare Secrets

3. **Audit access**:
   - Review Cloudflare account members
   - Use role-based access control
   - Enable 2FA on Cloudflare account

4. **Monitor logs**:
   - Watch for suspicious activity
   - Set up alerts for errors
   - Review logs regularly

---

## Useful Commands

```bash
# Development
wrangler dev                    # Start local server
wrangler dev --port 8788        # Custom port

# Deployment
wrangler deploy                 # Deploy to production
wrangler deploy --dry-run       # Preview changes

# Secrets
wrangler secret list            # List all secrets
wrangler secret put KEY         # Add/update secret
wrangler secret delete KEY      # Remove secret

# Monitoring
wrangler tail                   # Stream logs
wrangler tail --format json     # JSON format
wrangler tail --status error    # Only errors

# Account
wrangler whoami                 # Show logged-in account
wrangler login                  # Login to Cloudflare
wrangler logout                 # Logout

# Deployments
wrangler deployments list       # List deployments
wrangler rollback              # Rollback to previous

# Analytics
wrangler metrics                # View worker metrics
```

---

## Support

- **Cloudflare Workers Docs**: https://developers.cloudflare.com/workers/
- **Wrangler CLI Docs**: https://developers.cloudflare.com/workers/wrangler/
- **RunPlan Worker Code**: `workers/src/index.js`
- **Strava Integration**: `workers/src/strava.js`

---

**Last Updated**: November 7, 2025
**Maintainer**: RunPlan Development Team

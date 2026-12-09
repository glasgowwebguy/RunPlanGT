# RunPlan

RunPlan is a web app that builds 16-week running training plans, from 5K to
100 miles, and adapts them to the runs you actually do. It also includes a coach
marketplace where runners can pay a coach to review their plan.

> **Status: no longer maintained.** The hosted RunPlan service has been retired.
> The code is published as-is so others can learn from it or build on it.

## What's inside

| Path | What it is |
| --- | --- |
| `src/react-app/` | React + TypeScript web app (Vite, Tailwind) |
| `src/react-app/data/templates/` | 16-week plan templates for 4, 5 and 6 training days a week |
| `src/react-app/utils/` | Plan generation, training load (TRIMP, ACWR), adaptive recommendations, Strava workout matching |
| `workers/` | Cloudflare Worker API (Hono): Strava OAuth and sync, coach accounts, Stripe Connect payments, Resend email |
| `functions/api/` | Cloudflare Pages Function that proxies `/api/*` to the Worker |
| `firestore.rules` | Firestore security rules |
| `TRAINING_LOAD_GUIDE.md`, `trimp-model.md` | How the training load model works |

## Configuration

No API keys, Worker URLs or project IDs are included. Everything private is
read from config files that are gitignored. Copy each example and fill in your
own values:

| Copy | To | Holds |
| --- | --- | --- |
| `.env.example` | `.env.local` | Web app: your Worker URL, two Firebase web configs, Stripe publishable key |
| `wrangler.jsonc.example` | `wrangler.jsonc` | Worker: name, Strava Client ID, Firebase project IDs, KV namespace |
| `.dev.vars.example` | `.dev.vars` | Worker secrets for local dev (Strava secret, Stripe, Resend, encryption key) |

In production, set the Worker secrets with `npx wrangler secret put NAME`, and
set `WORKER_URL` as an environment variable on your Cloudflare Pages project so
`functions/api/[[path]].ts` knows where to proxy.

RunPlan uses **two Firebase projects**: a main one for runners' plans and
Strava data, and a separate one for coach accounts.

> ⚠️ **Admin endpoints are not protected.** The Worker's `/api/admin/*` routes
> don't check who is calling, and the `/admin` page uses a client-side password
> only. Add real server-side authentication before running this publicly.

## Building

```bash
npm install
npm run dev            # web app on http://localhost:5173
npx wrangler dev       # Worker on http://localhost:8787 (needs wrangler.jsonc and .dev.vars)
npm run build          # production build into dist/
npm test               # unit tests (Vitest)
```

Some unit tests in `src/tests/` are out of date with the code and currently
fail. Run them with `npx vitest run --environment node`.

## Importing workouts: Strava limits and a recommended alternative

**Building on Strava's API is not recommended.** Strava has repeatedly made
life hard for the developers and partners who helped build its ecosystem:

- **It turns developers away without explanation.** A new API app can only
  connect a handful of athletes until Strava approves more capacity, and many
  developers have had those requests refused with no reason given.
- **It locked down third-party apps.** Its November 2024 API agreement
  stopped apps showing a user's Strava data to anyone but that user, and
  banned using it in AI features, catching established training apps off
  guard ([DC Rainmaker](https://dcrainmaker.com/2024/11/stravas-changes-to-kill-off-apps.html)).
- **It even took on Garmin, then backed down.** In September 2025 Strava sued
  Garmin over patents after Garmin insisted on credit for data from its
  watches. Strava dropped the case 21 days later
  ([BikeRadar](https://www.bikeradar.com/news/strava-drops-lawsuit-against-garmin-21-days-after-filing-it)) and now credits Garmin
  and other device makers on activities recorded with their watches
  ([Cycling Weekly](https://www.cyclingweekly.com/news/strava-adds-garmin-attribution-to-activities-after-dropping-legal-action)).

**Recommendation: use the [intervals.icu](https://forum.intervals.icu/t/api-access-to-intervals-icu/609) API instead.** Many runners
already sync their watch (Garmin, COROS, Suunto, Polar, Wahoo and others) to
intervals.icu, and its API is open to developers. If you build on this code,
it's suggested you replace the Strava integration with an intervals.icu one:

1. **Sign-in.** Either let each runner paste their own intervals.icu API key,
   or use intervals.icu's OAuth by adapting the Strava OAuth routes in
   `workers/src/index.js` and `workers/src/strava.js`. The Worker keeps the
   client secret and refreshes tokens, so the browser never holds it.
2. **Data.** Point the activity list and stream calls in `workers/src/strava.js`
   at the intervals.icu API instead of Strava's. The matching and training
   load code in `src/react-app/utils/` works on activities and can stay as it is.
3. **Terms.** Read the [intervals.icu API terms](https://www.intervals.icu/api-terms/) before you ship.

**One catch:** activities that reach intervals.icu *only* through Strava
[can't be read through its API](https://forum.intervals.icu/t/solved-data-misssing-through-api-strava-restrictions/108827), because Strava's terms
don't allow them to be passed on. Runners should connect their watch to
intervals.icu directly.

Pull requests that add an intervals.icu integration are welcome.

## Related projects

RunPlan's sister project UltraPlan is also open source:
[iOS](https://github.com/glasgowwebguy/UltraplanIOS) ·
[Android](https://github.com/glasgowwebguy/UltraPlanAndroid).

## Licence

Licensed under the [Apache License 2.0](LICENSE). The RunPlan name and logo are
not covered by the licence; see [NOTICE](NOTICE) before you publish a modified
version.

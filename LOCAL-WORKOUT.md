# Fitness 7 Motion

This account-free build keeps the existing workout and has two empty slots for trainer plans. Checkmarks, exercise choices, and session history are stored in the current browser. Moving from localhost to Vercel, using a different phone or browser, or clearing site data does not transfer those records.

Workout cards use animated illustrations where available. Exercise details show Movement only, with official embedded players or two credited local real-person clips where available. Not every exercise has video. See [the coverage inventory](WEEK-MEDIA.md) and [local clip attribution](assets/exercise-demos/ATTRIBUTION.txt).

## Run locally

Use Node.js 22 or newer.

```sh
node scripts/build-member-public.mjs
python3 -m http.server 4178 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:4178/. Use Playwright and Chromium for the browser smoke checks: `node scripts/test-local-workout.mjs` and `node scripts/test-workout-progress.mjs`.

## Release to Vercel

Use the intended Fitness 7 project and stage a preview first. The build command writes an allowlisted site to `public/`. Deploy that folder as a **static artifact**, not this entire checkout: the repository still contains the legacy coach and member APIs and database migrations. Motion needs no backend functions or environment variables. Check that the homepage, workout progress, movement media and mobile layout work from the Vercel URL before assigning a production domain. Keep historical app deployments unchanged.

# Fitness 7 trainer plans

The workout selector keeps the original progression under **Existing plan**. Gym plan 1 and Gym plan 2 are independent content slots in `trainer-plans.js`. Empty slots do not generate workouts or write session records. Unlock a slot by adding its trainer-approved days to the configuration, not by changing the existing progression or replacing its data.

## Content fields

Each day takes an integer `dayIndex` (Monday 0, Sunday 6), optional `label`, `focus`, and arrays named `warmup`, `tendon`, `exercises` and `recovery`. Use stable day indexes and exercise IDs once progress exists. At least one main exercise is required for a workout day. A rest day does not need a synthetic exercise.

Each movement record takes `id`, exact `name`, trainer-written `scheme` (or structured prescriptions), `equipment`, `movementInstruction`, optional `safetyCue` and `progression`. Preserve prescribed dose and equipment rather than inheriting or silently changing the old plan. The optional `imageSet: {start, movement}` points to distinct reviewed, low-weight assets under `assets/exercises/trainer/`. A start frame supports thumbnail motion; it does not create a visible Setup tab. Missing images or videos are allowed while reviewing, but don't substitute footage for a different movement.

An optional `media` record declares an approved publisher `reference` (HTTPS), `referenceLabel`, optional `referenceNote`, and `embed: {provider:"youtube", id, start, end, short, portrait, loop}`. Omit the embed for link-only reference. Review the real-person rep and fit before assigning the ID, prefer an exact Short, and set timestamps to exclude intros and unrelated chapters. Keep the publisher's official player; don't download and trim a copy unless its reuse rights are verified. Artwork and source reviews should run in parallel per plan only after the exercise lists arrive.

## Verification

`test-workout-plan-switcher.mjs` tests empty slots and existing checkmarks. `test-trainer-plan-fixture.mjs` uses browser-only fixture content to verify populated trainer plans and separate same-day checkmarks without exposing any demo exercises in the shipped build. `test-week-media.mjs` inventories and checks coverage for the current A–B–A–C rotation week. It uses fixture embeds to verify behavior without requesting many third-party streams. External clips are probed individually; source availability can change.

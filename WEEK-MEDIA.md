# Fitness 7 Motion video coverage

Scope: unique reachable exercise names in the Existing plan’s Main, Alternative and Option 2 slots across A/B/A/C and all training levels. Guided warm-up and recovery are checked separately.

Pinned baseline: 30 of 162 names had a video. This build: **122 of 162**. A matching video means it has a bundled licensed local clip or an official publisher player. It does not mean every third-party stream was played on a physical phone.

Detail screens use the approved start/end illustrations and available cues rather than a source link when there is no in-app video. The application does not substitute a different exercise to fill a gap.

## Main, Alternative or Option 2 names without an in-app video

- Bayesian Cable Curl
- Cable Side Crunch on Mat
- Cable Upright Row (Wide-Grip)
- Cable Upright Row (Wide)
- Extended Plank
- Ez-Bar Curl & Skullcrushers
- Floor Bodyweight Twist
- Goblet Squat to Box
- Half-Kneeling Cable Pallof Press with Overhead Raise
- Incline Bench Plank Vacuum
- Incline DB Curl & Rope Pressdown
- Incline Machine Fly
- Incline Smith Machine Press 45°
- Kas Glute Bridge
- Leg Press
- Leg Raise
- Low Incline Cable Fly
- Lying Pelvic-Tilt Leg Raise
- Machine Row
- Neutral-Grip Mag Pulldown
- Neutral-Grip Mag-Grip Lat Pulldown
- Plank Vacuum
- Romanian Deadlift
- Russian Twists
- Seated Cable Row (Sternum)
- Seated Cable Row to Sternum (Neutral Grip)
- Seated Stomach Vacuum
- Side Plank Hip Dips with Rotation
- Single-Arm Cable Pulldown
- Single-Arm Iliac Cable Lat Pulldown
- Standard Forearm Plank to RKC Hardstyle Plank
- Standing & Seated Transverse Abdominis Stomach Vacuum
- Standing Stomach Vacuum
- Step-Ups on Bench
- Stick Lateral Side Bends
- Stick Russian Twists
- Stick Seated Russian Twists
- Stick Side Bends
- Stick Standing Lateral Side Bends
- Wide-Stance Sumo Leg Press

Reproduce this inventory with `node scripts/report-motion-variant-media.mjs`. Run `node scripts/test-week-media.mjs` for the current default week, including guided cards. The latter uses player fixtures; separate publisher tests exercise actual playback.

# Monday exercise media review

Monday exercise detail now has a single Movement view. The separate Setup module/illustrations were removed; the start pose remains available only for animated thumbnails. The two dumbbell presses still autoplay muted and loop their reviewed under-10-second reps in synchronized two-angle videos. Reduced Motion prevents autoplay and looping.

The other 11 in-app real-person demos use official YouTube players without rehosting the footage. Publisher playback requires a connection. For longer guides the catalog records the relevant segment. The short Carle PVC drills use the official player’s repeat option.

The only link-only exercise is **Stick Overhead Thoracic Spine Extensions**. Physitrack shows the matching seated movement but does not provide an official embed for this exercise; do not frame or hotlink its video. The app keeps the movement illustration. Add another source only if it demonstrates the same move with the stick overhead; a foam-roller drill or a dowel held against the upper back is not the same exercise.

For live playback verification: `node scripts/test-monday-media-coverage.mjs --live`. The default test intercepts external players and checks coverage, mobile fit and cleanup independently of the network. The approved local files and their permissions are documented in the footage attribution file.

## Shorts and inline autoplay

Movement is the default on exercise detail. The app mounts only the current official player when over half of its reserved frame is in view, with muted inline autoplay (no extra app button), except in Reduce Motion. Returning to the workout or hiding the tab, unloads that embed. Playback can still be blocked by the browser or publisher; the official controls and source link remain. No third-party video requests are made from the workout list.

Rank source choices by exact position and equipment, at least one complete movement cycle, clear mobile framing, and proven in-app playback. Use verified Shorts first. The Carle PVC drills and FM Physiotherapy doorway clip were already Shorts, now with portrait framing. The chest-supported row uses DeltaBolic; it starts at the correct rep after the setup comparisons. The CU Anschutz walking Short starts at the positive example, not its preceding mistakes. Two local press demos keep their side-by-side views. Do not replace exact demos with other exercises or animated illustrations merely to use a Short. PERFORMOBILITY's thoracic video shows a supported floor/supine variant rather than the exact seated/kneeling overhead drill, so that card keeps the matching illustrated treatment and Physitrack link.

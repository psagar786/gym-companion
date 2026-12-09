# Monday exercise media

Exercise detail has one Movement view. Publisher video, when available, plays within the app. Approved start and end illustrations appear beneath it. Where no matching video is available, the illustrations lead. There is no separate Setup tab or outbound source link. Required local-footage attribution is available in Media credits on Home.

The incline and flat dumbbell presses use credited DVIDS clips; the other in-app demonstrations use the publishers' official players without copying or rehosting. Stick Overhead Thoracic Spine Extensions uses the illustrated movement because the matching Physitrack reference does not provide an official embed.

Use `node scripts/test-monday-media-coverage.mjs --live` for live Monday publisher playback. The default fixture tests mounting, mobile sizing and cleanup without relying on the external network. Reduce Motion prevents autoplay. There are no third-party media loads on the workout list.

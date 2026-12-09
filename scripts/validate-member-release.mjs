import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const browserFiles = ['member-app.js', 'bootstrap.js', 'index.html', 'styles.css', 'workout-store.js', 'workout-ui.js', 'human-exercise-demo.js', 'human-demo-catalog.js', 'thumbnail-motion.js', 'trainer-plans.js'];
const forbidden = /SUPABASE_SERVICE_ROLE_KEY|service[_-]?role/i;
const failures = [];

for (const file of browserFiles) {
  const contents = await readFile(join(root, file), 'utf8');
  if (forbidden.test(contents)) failures.push(`${file}: service-role credential reference found in browser-delivered code`);
}

const app = await readFile(join(root, 'member-app.js'), 'utf8');
if (!/RELEASE_VERSION\s*=\s*['"]6\.0 Motion preview['"]/.test(app)) failures.push('member-app.js: Motion release marker is missing');
const bootstrap = await readFile(join(root, 'bootstrap.js'), 'utf8');
if (/\/api\/(?:config|admin)|supabase/i.test(bootstrap)) failures.push('Motion startup must remain account-free and must not call legacy APIs');

if (failures.length) {
  console.error(failures.map(item => `FAIL: ${item}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`PASS: Motion release marker and browser credential boundary validated (${browserFiles.length} files).`);
}

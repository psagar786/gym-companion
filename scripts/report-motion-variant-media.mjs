import { artworkRuntime, inventory } from './abac-artwork-runtime.mjs';
import { humanDemoCatalog } from '../human-demo-catalog.js';

const key = value => String(value ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const variants = new Map();
for (const entry of inventory(artworkRuntime()).occurrences) {
 if (entry.eligible && !entry.nonExercise && ['main','alternative','option2'].includes(entry.role)) {
  variants.set(key(entry.name), entry.name);
 }
}
const missing = [...variants].filter(([id]) => {
 const media = humanDemoCatalog.find(item => [item.name, ...(item.aliases || [])].some(name => key(name) === id));
 return !media?.file && !media?.embed;
}).map(([, name]) => name).sort((a,b) => a.localeCompare(b));
console.log(JSON.stringify({variants:variants.size, videos:variants.size-missing.length, missing}, null, 2));

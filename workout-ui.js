const sections = [
  {zone:'warmup', rows:'warmup', checks:'warmup', name:'Warm-up'},
  {zone:'main', rows:'slots', checks:'slots', name:'Main sets'},
  {zone:'recovery', rows:'recovery', checks:'recovery', name:'Recovery'},
];

const percentage = (done, total) => total > 0 ? Math.round(done * 100 / total) : 0;

function isExercise(row) {
  if (!row) return false;
  const labels = typeof row === 'string' ? [row] : [row.name, row.title, row.exercise?.name, row.exercise?.title];
  return !labels.some(value => /^no\s+cardio\b/i.test(String(value ?? '').trim()));
}

export function workoutStats(snapshot = {}, progress = {}) {
  const zones = {};
  let total = 0, done = 0;
  for (const {zone, rows, checks} of sections) {
    const items = Array.isArray(snapshot?.[rows]) ? snapshot[rows] : [];
    const result = {total:0, done:0, percent:0};
    items.forEach((row, index) => {
      if (!isExercise(row)) return;
      result.total++;
      if (progress?.[checks]?.[index] === true) result.done++;
    });
    result.percent = percentage(result.done, result.total);
    total += result.total;
    done += result.done;
    zones[zone] = result;
  }
  return {total, done, percent:percentage(done, total), zones};
}

export function workoutProgressMarkup(stats) {
  const labels = sections.map(({zone,name})=>{
    const part = stats.zones[zone];
    return `<li data-workout-zone="${zone}"><span class="workout-zone-dot" aria-hidden="true"></span><span class="workout-zone-label">${name}</span><strong class="workout-zone-percent">${part.percent}%</strong></li>`;
  }).join('');
  const bars = sections.filter(({zone})=>stats.zones[zone].total>0).map(({zone})=>{
    const {total,percent} = stats.zones[zone];
    return `<span class="workout-progress-track" data-zone-color="${zone}" style="--workout-segment:${total};--workout-fill:${percent}%;"><span></span></span>`;
  }).join('');
  return `<section class="workout-progress-panel" aria-label="Workout progress">
    <div class="workout-progress-header"><div><b>Workout progress</b><span data-workout-count>${stats.done} of ${stats.total} exercises done</span></div><strong data-workout-percent>${stats.percent}%</strong></div>
    ${bars ? `<div class="workout-progress-segments" role="progressbar" aria-label="Overall workout completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}" aria-valuetext="${stats.done} of ${stats.total} exercises done">${bars}</div>` : ''}
    <ul class="workout-progress-legend">${labels}</ul>
  </section>`;
}

export function workoutSummaryMarkup(stats, {saved=false, today=false}={}) {
  const note = saved ? (today ? 'Saved to today’s history on this device.' : 'Saved to workout history on this device.') : 'This workout was not saved to history.';
  const rings = sections.map(({zone,name})=>{
    const part = stats.zones[zone];
    return `<li data-workout-zone="${zone}"><span class="workout-summary-ring${part.total?'':' is-empty'}" style="--workout-fill:${part.percent}%;"><strong>${part.percent}%</strong></span><b>${name}</b><span>${part.total ? `${part.done} of ${part.total} done` : 'None scheduled'}</span></li>`;
  }).join('');
  return `<div class="workout-summary-content">
    <div class="workout-summary-heading"><h2 id="workout-summary-title">Workout summary</h2><strong data-workout-percent>${stats.percent}%</strong></div>
    <p class="workout-summary-count">${stats.done} of ${stats.total} exercises done</p>
    <ul class="workout-summary-zones">${rings}</ul>
    <p class="workout-summary-note">${note}</p>
    <button type="button" class="button secondary" data-close-workout-summary>Close summary</button>
  </div>`;
}

// Compatibility for a cached older entry module. No interaction is attached here.
export function workoutNavigator({done=0, total=0}) {
  const usable = Math.min(total, Math.max(0, done));
  const blank = {total:0, done:0, percent:0};
  const stats = {total, done:usable, percent:percentage(usable,total),zones:{
    warmup:blank, main:{total,done:usable,percent:percentage(usable,total)}, recovery:blank,
  }};
  return workoutProgressMarkup(stats);
}

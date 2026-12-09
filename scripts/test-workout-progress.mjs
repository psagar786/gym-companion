import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const url=process.env.LOCAL_WORKOUT_URL||'http://127.0.0.1:4178/';
const browser=await chromium.launch({headless:true});
try {
 const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',reducedMotion:'reduce'});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(6500);
 await page.clock.setFixedTime(new Date('2026-12-09T07:00:00Z'));
 await page.goto(url);
 const start=day=>page.locator(`.day-card[data-day="${day}"]`).click();
 const done=group=>page.locator(`label:has(input[data-check="${group}"]:not(:disabled))`);
 const percent=page.locator('[data-workout-percent]');
 const zone=name=>page.locator(`[data-workout-zone="${name}"]`);
 const summary=page.locator('[data-workout-summary]');
 const finish=page.locator('[data-finish-workout]');
 const assertPercent=async(locator,value)=>assert.match(await locator.innerText(),new RegExp(`(?:^|[^0-9])${value}\\s*%`));
 const allDays=()=>page.getByRole('button',{name:/all days/i}).click();

 await start(0);
 await done('slots').first().click();
 await allDays();
 await start(2);
 await assertPercent(percent,0);
 assert.match(await page.locator('.detail-head h1').innerText(),/legs.*glutes/i);
 assert.equal(await page.locator('[data-workout-jump]').count(),0);
 assert.equal(await page.locator('[data-open-extras], [data-add-extra]').count(),0);
 assert.equal(await done('warmup').count(),3);
 assert.equal(await done('slots').count(),6);
 assert.equal(await done('recovery').count(),3);
 const noCardio=page.locator('.guided-rest-note').filter({hasText:/no cardio/i});
 assert.equal(await noCardio.count(),1);
 assert.equal(await noCardio.locator('input[type="checkbox"]:not(:disabled)').count(),0);

 const label=done('warmup').first();
 await label.scrollIntoViewIfNeeded();
 const scroll=await page.evaluate(()=>scrollY);
 await label.click();
 assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scroll)<=2,'Checking Done moved the page');
 const focusStayed=await label.evaluate(n=>n.contains(document.activeElement)||n.control===document.activeElement);
 assert.equal(focusStayed,true,'Done focus moved away from the tapped control');
 for(let n=1;n<3;n++)await done('warmup').nth(n).click();
 await assertPercent(percent,25);
 await assertPercent(zone('warmup'),100);
 await assertPercent(zone('main'),0);
 await assertPercent(zone('recovery'),0);
 for(let n=0;n<5;n++)await done('slots').nth(n).click();
 await done('recovery').first().click();
 await assertPercent(percent,75);

 assert.equal(await finish.locator('xpath=ancestor::*[@data-workout-progress]').count(),1);
 assert.equal(await finish.textContent(),'Mark done');
 assert.match(await finish.getAttribute('aria-label'),/mark .+ workout done and save result/i);
 await page.setViewportSize({width:320,height:844});
 assert.equal(await page.locator('.workout-finish').count(),0);
 const geometry=await page.locator('.workout-progress-header').evaluate(header=>{
  const title=header.querySelector('b').getBoundingClientRect(), cta=header.querySelector('[data-finish-workout]').getBoundingClientRect(), score=header.querySelector('[data-workout-percent]').getBoundingClientRect();
  return {inside: title.right<=cta.left && cta.right<=score.left && score.right<=innerWidth, hit:cta.height>=44&&cta.width>=44, overflow:document.documentElement.scrollWidth>innerWidth, sharedY:cta.top<=score.top&&score.bottom<=cta.bottom};
 });
 assert.deepEqual(geometry,{inside:true,hit:true,overflow:false,sharedY:true});
 await page.setViewportSize({width:390,height:844});
 await finish.click();
 await summary.waitFor();
 await assertPercent(summary,75);
 assert.equal(await summary.locator('.workout-activity-track').count(),3);
 assert.equal(await summary.locator('.workout-activity-fill').count(),3);
 for(const zone of ['warmup','main','recovery']){
  const fill=await page.locator(`.workout-progress-track[data-zone-color="${zone}"] > span`).evaluate(n=>getComputedStyle(n).backgroundColor);
  const ring=await summary.locator(`[data-ring-zone="${zone}"]`).evaluate(n=>getComputedStyle(n).stroke);
  assert.equal(ring,fill,zone+' segment and achievement ring colors differ');
 }
 for(const [name,value] of [['warmup',100],['main',83],['recovery',33]]){
  await assertPercent(summary.locator(`[data-workout-zone="${name}"]`),value);
 }
 await summary.locator('[data-close-workout-summary]').click();
 await summary.waitFor({state:'hidden'});
 await page.reload();
 await start(2);
 await assertPercent(percent,75);
 assert.equal(await finish.innerText(),'Review');
 assert.equal(await finish.getAttribute('aria-label'),'Review saved workout result');
 await finish.click();
 await summary.waitFor();
 await assertPercent(summary,75);
 await summary.locator('[data-close-workout-summary]').click();

 const recent=page.locator('[data-recent-workouts]');
 assert.equal(await recent.locator('[data-history-date="2026-12-09"]').count(),1,'Today’s saved partial result should immediately appear in recent history');
 await assertPercent(recent,75);
 assert.equal(await recent.locator('[data-history-date="2026-12-09"]').locator('..').locator('.workout-activity-track').count(),3);
 const finalStamp=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fitness7-motion-workout-v1')).sessions.find(s=>s.session_date==='2026-12-09')?.finalized_at);
 const firstStamp=await finalStamp();
 await page.clock.setFixedTime(new Date('2026-12-09T07:01:00Z'));
 await done('slots').nth(5).click();
 await assertPercent(percent,83);
 assert.equal(await finish.innerText(),'Save');
 assert.equal(await finish.getAttribute('aria-label'),'Save updated workout result');
 assert.equal(await finalStamp(),firstStamp,'Automatic checklist edits should not change finalization timestamp');
 await finish.click();
 await summary.waitFor();
 await assertPercent(summary,83);
 assert.notEqual(await finalStamp(),firstStamp);
 await summary.locator('[data-close-workout-summary]').click();
 assert.equal(await finish.innerText(),'Review');
 assert.equal(await finish.getAttribute('aria-label'),'Review saved workout result');
 await done('slots').nth(5).click();
 await assertPercent(percent,75);
 await finish.click();
 await summary.waitFor();
 await assertPercent(summary,75);
 await summary.locator('[data-close-workout-summary]').click();

 const reset=page.locator('[data-clear-session]');
 const undo=page.locator('[data-undo-clear]');
 const nativeDialogs=[];
 page.on('dialog',async dialog=>{
  nativeDialogs.push(dialog.type());
  await dialog.dismiss();
 });
 const assertCleared=async()=>{
  await assertPercent(percent,0);
  assert.equal(await page.locator('input[data-check]:checked').count(),0);
  assert.equal(await page.locator('dialog[open], [role="dialog"][aria-modal="true"]:visible').count(),0);
  assert.deepEqual(nativeDialogs,[],'Reset opened a blocking browser dialog');
 };
 await reset.click();
 await assertCleared();
 await undo.waitFor();
 assert.equal(await undo.evaluate(n=>n===document.activeElement),true,'Focus did not move to Undo');
 assert.equal(await finish.innerText(),'Mark done');
 assert.match(await finish.getAttribute('aria-label'),/mark .+ workout done and save result/i);
 await undo.click();
 await assertPercent(percent,75);
 assert.equal(await page.locator('input[data-check]:checked').count(),9);
 assert.equal(await finish.innerText(),'Review');
 assert.equal(await finish.getAttribute('aria-label'),'Review saved workout result');
 assert.equal(await reset.evaluate(n=>n===document.activeElement),true,'Focus did not return to Clear');
 assert.deepEqual(nativeDialogs,[],'Undo opened a blocking browser dialog');
 await reset.click();
 await assertCleared();
 await page.reload();
 await start(2);
 await assertCleared();
 await allDays();
 await start(0);
 assert.equal(await done('slots').first().locator('input').isChecked(),true,'Reset affected a different date');
 await page.evaluate(()=>{
  const key='fitness7-motion-workout-v1', store=JSON.parse(localStorage.getItem(key));
  const fixtures=[['2026-12-01',0],['2026-12-03',1],['2026-12-08',1],['2026-12-07',0],['2026-11-24',0],['2026-12-06',0,true]];
  store.sessions.push(...fixtures.map(([date,day_index,empty])=>({
   session_date:date,day_index,source_version:'periodized-abc-v1',finalized_at:date+'T12:00:00Z',
   plan_snapshot:{focus:'Fixture',source_version:'periodized-abc-v1',warmup:[{title:'Warm-up'}],slots:[{exercise:{name:'Main exercise'}}],recovery:[{name:'NO CARDIO'},{name:'Stretch'}]},
   progress:empty?{recovery:{0:true}}:{slots:{0:true},warmup:{0:true}}
  })));
  localStorage.setItem(key,JSON.stringify(store));
 });
 await page.reload();
 await start(2);
 assert.deepEqual(await page.locator('[data-recent-workouts] [data-history-date]').evaluateAll(els=>els.map(el=>el.dataset.historyDate)),['2026-12-08','2026-12-07']);
 await allDays();
 await page.getByRole('button',{name:'Open progress'}).click();
 const lastWeek=page.locator('[data-last-week-workouts]');
 await lastWeek.waitFor();
 assert.deepEqual(await lastWeek.locator('[data-history-date]').evaluateAll(els=>els.map(el=>el.dataset.historyDate)),['2026-12-01','2026-12-03']);
 assert.equal(await lastWeek.locator('.workout-activity-track').count(),6);
 assert.match(await lastWeek.innerText(),/67%/);
 assert.equal(await page.locator('.calendar-panel').count(),1);
 const palette={warmup:'rgb(246, 189, 102)',main:'rgb(255, 141, 112)',recovery:'rgb(131, 211, 160)'};
 for(const [zone,color] of Object.entries(palette)){
  const calendarDot=page.locator(`.calendar-legend .ring-${zone}`).first();
  assert.equal(await calendarDot.evaluate(n=>getComputedStyle(n).backgroundColor),color);
  if(zone!=='recovery'){
   const actual=lastWeek.locator(`[data-ring-zone="${zone}"]`).first();
   assert.equal(await actual.evaluate(n=>getComputedStyle(n).stroke),color);
  }
 }
 assert.equal(await page.getByRole('button',{name:/today’s habits/i}).count(),0);
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Progress screen overflow at '+width);
 }
 await lastWeek.locator('[data-history-date="2026-12-03"]').click();
 await page.locator('.history-screen').waitFor();
 assert.match(await page.locator('[data-workout-percent]').innerText(),/67%/);
 assert.deepEqual(errors,[]);
 console.log('PASS: Wednesday 12 eligible cards, 25% and 75% progress, no jump, saved/edited/resaved summary, three-day and last-week plan-scoped rings, nonmodal reset and Undo, reset persists, other workout untouched.');
} finally {
 await browser.close();
}

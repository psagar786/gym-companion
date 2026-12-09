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

 await finish.click();
 await summary.waitFor();
 await assertPercent(summary,75);
 assert.equal(await summary.locator('.workout-summary-ring').count(),3);
 for(const [name,value] of [['warmup',100],['main',83],['recovery',33]]){
  await assertPercent(summary.locator(`[data-workout-zone="${name}"]`),value);
 }
 await summary.locator('[data-close-workout-summary]').click();
 await summary.waitFor({state:'hidden'});
 await page.reload();
 await start(2);
 await assertPercent(percent,75);
 assert.match(await finish.innerText(),/review saved result/i);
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
 assert.match(await finish.innerText(),/mark .+ workout complete/i);
 await undo.click();
 await assertPercent(percent,75);
 assert.equal(await page.locator('input[data-check]:checked').count(),9);
 assert.match(await finish.innerText(),/review saved result/i);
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
 assert.deepEqual(errors,[]);
 console.log('PASS: Wednesday 12 eligible cards, 25% and 75% progress, no jump, saved summary, nonmodal reset and Undo, reset persists, other workout untouched.');
} finally {
 await browser.close();
}

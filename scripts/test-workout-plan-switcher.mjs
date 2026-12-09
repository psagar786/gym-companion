import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const url=process.env.LOCAL_WORKOUT_URL||'http://127.0.0.1:4178/';
const storageKey='fitness7-motion-workout-v1';
const browser=await chromium.launch({headless:true});
try {
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 page.setDefaultTimeout(7000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(url);
 const select=page.locator('select[data-workout-plan]');
 const empty=page.locator('[data-trainer-plan-empty]');
 const days=page.locator('.day-card[data-day]');
 const checkbox=page.locator('input[data-check="slots"]').first();
 const goHome=async()=>page.locator('[data-screen="home"]').first().click();
 const assertExisting=async()=>{
  await days.first().waitFor();
  assert.equal(await empty.count(),0);
  const dates=await days.locator('time').evaluateAll(nodes=>nodes.map(n=>n.dateTime));
  assert.deepEqual(dates,[...dates].sort(),'Upcoming workouts are date-ordered');
  assert.deepEqual(await days.evaluateAll(nodes=>nodes.map(n=>n.dataset.day).sort()),['0','1','2','3','4','5']);
 };
 const assertPending=async value=>{
  await empty.waitFor();
  assert.equal(await select.inputValue(),value);
  assert.equal(await days.count(),0);
  assert.equal(await page.locator('.workout-list article.exercise').count(),0);
 };

 await select.waitFor();
 assert.deepEqual(await select.locator('option').evaluateAll(options=>options.map(o=>[o.value,o.label])),
  [['existing','Existing plan'],['trainer-1','Gym plan 1'],['trainer-2','Gym plan 2']]);
 assert.equal(await select.inputValue(),'existing');
 await assertExisting();
 await days.first().click();
 await checkbox.locator('..').click();
 assert.equal(await checkbox.isChecked(),true);
 const storedSessions=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null')?.sessions,storageKey);
 const before=await storedSessions();
 assert.ok(before?.length,'Workout progress was not saved to the existing storage key');
 await page.locator('.workout-list article.exercise .detail-button').first().click();
 await page.locator('#exercise-movement').waitFor();
 assert.equal(await page.locator('#exercise-setup,[data-exercise-mode="setup"],[data-exercise-panel="setup"]').count(),0);
 assert.equal(await page.getByRole('button',{name:'Setup',exact:true}).count(),0);
 await page.locator('[data-close-detail]').click();
 await goHome();

 for(const value of ['trainer-1','trainer-2']){
  await select.selectOption(value);
  await assertPending(value);
  await page.reload();
  await assertPending(value);
  assert.deepEqual(await storedSessions(),before);
 }
 await select.selectOption('existing');
 await assertExisting();
 await page.reload();
 await assertExisting();
 assert.equal(await select.inputValue(),'existing');
 await days.first().click();
 assert.equal(await checkbox.isChecked(),true);
 assert.deepEqual(await storedSessions(),before);
 assert.deepEqual(errors,[]);
 console.log('PASS: all plan options, pending-plan refresh, six restored workout days and progress, Movement-only exercise detail.');
} finally {
 await browser.close();
}

import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const base=process.env.LOCAL_WORKOUT_URL||'http://127.0.0.1:4178/';
const b=await chromium.launch();
try{
 const p=await b.newPage({viewport:{width:390,height:740}});
 await p.route('https://www.youtube-nocookie.com/embed/**',r=>r.fulfill({contentType:'text/html',body:'<title>Player fixture</title>'}));
 const reports=[];
 const sum={videos:0,linkOnly:0,illustrationOnly:0,thumbnails:0,rest:0};
 let external=0;
 p.on('request',r=>{if(!r.url().startsWith(new URL(base).origin+'/'))external++;});
 await p.goto(base);
 for(let day=0;day<6;day++){
  const before=external;
  await p.locator(`[data-day="${day}"]`).click();
  assert.equal(external,before);
  assert.equal(await p.locator('iframe,video').count(),0);
  const buttons=p.locator('button[aria-label^="View details for"]');
  const names=await buttons.evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label')));
  const pending=[], count={videos:0,linkOnly:0,illustrationOnly:0,thumbnails:0,rest:0};
  for(let i=0;i<names.length;i++){
   const button=buttons.nth(i), name=names[i].slice('View details for '.length);
   if(/^no cardio/i.test(name)){count.rest++;continue;}
   if(await button.locator('.thumbnail-motion-frame').count())count.thumbnails++;
   if(!(await button.isVisible()))await p.locator('.guided-tendon:not([open]) summary').click();
   await button.click();
   assert.ok(await p.locator('#exercise-movement').isVisible());
   assert.equal(await p.locator('#exercise-setup,[data-exercise-mode]').count(),0);
   if(await p.locator('[data-official-demo], [data-human-demo]').count()){
    const slot=p.locator('[data-official-slot]');
    if(await slot.count()){
     await slot.scrollIntoViewIfNeeded();
     const frame=slot.locator('iframe');
     await frame.waitFor();
     const src=new URL(await frame.getAttribute('src'));
     assert.equal(src.searchParams.get('autoplay'),'1');
     assert.equal(src.searchParams.get('playsinline'),'1');
    }
    count.videos++;
   }else{
    const illustration=p.locator('#exercise-movement [data-detail-pose-start]').first();
    await illustration.scrollIntoViewIfNeeded();
    await illustration.evaluate(i=>i.decode());
    assert.ok(await illustration.evaluate(i=>i.naturalWidth>0),name);
    assert.equal(await p.getByRole('link',{name:/Watch at source/}).count(),0,name);
    count.illustrationOnly++;
    pending.push(name);
   }
   await p.locator('[data-close-detail]').click();
   assert.equal(await p.locator('iframe,video').count(),0);
  }
  assert.equal(count.videos+count.linkOnly+count.illustrationOnly,count.thumbnails);
  for(const key in sum)sum[key]+=count[key];
  reports.push({day,count,pending});
  await p.getByRole('button',{name:/all days/i}).click();
 }
 console.log(JSON.stringify({sum,reports}));
}finally{await b.close();}

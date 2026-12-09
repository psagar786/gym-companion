import {humanDemoCatalog} from './human-demo-catalog.js?v=motion-21';

const escape = value=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const key = value=>String(value??'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const safeFile = value=>typeof value==='string'&&/^[a-z0-9][a-z0-9_-]*\.(?:mp4|webm)$/i.test(value);
function https(value) {
 try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}
 catch {return '';}
}
// Only first-party player URLs constructed from reviewed catalog IDs.
function officialPlayer(item) {
 const {provider,id,start,end,loop,portrait,short}=item?.embed||{};
 if(provider==='youtube'&&/^[A-Za-z0-9_-]{11}$/.test(id??'')){
  const query=new URLSearchParams({playsinline:'1',rel:'0'});
  if(Number.isInteger(start)&&start>0)query.set('start',String(start));
  if(Number.isInteger(end)&&end>start)query.set('end',String(end));
  const repeat=loop?'&loop=1&playlist='+id:'';
  return {url:'https://www.youtube-nocookie.com/embed/'+id+'?'+query,name:'YouTube',portrait:portrait===true,short:short===true,autoplay:'&autoplay=1&mute=1'+repeat};
 }
 return null;
}
function videoReady(item) {
 return !!(safeFile(item?.file)&&item?.creator&&item?.license&&https(item.source)&&https(item.licenseUrl)&&item.verified!==false);
}
function getItem(name) {
 const query=key(name);
 return humanDemoCatalog.find(item=>[item.name,...(item.aliases||[])].some(alias=>key(alias)===query));
}
export function humanDemoCreditsButton() {
 if(!humanDemoCatalog.some(videoReady))return '';
 return '<button type="button" class="link-button" data-human-credits aria-haspopup="dialog">Media credits</button>';
}
export function humanDemoMarkup(name,{override=null}={}) {
 const item=override?{...override,name}:getItem(name);
 const player=officialPlayer(item);
 if(player){
  const label=escape(item.label||item.name);
  return `<section class="card human-demo human-demo-embed${player.portrait?' human-demo-short':player.short?' human-demo-square':''}" data-official-demo data-player="${escape(player.url)}" data-play-options="${escape(player.autoplay)}" data-player-title="${label} exercise video" aria-label="${label} human demonstration">
   <div class="official-player-slot" data-official-slot></div>
  </section>`;
 }
 if(!videoReady(item))return '';
 const label=escape(item.label||item.name);
 return `<section class="card human-demo" data-human-demo data-rep-start="${Number(item.repStart)||0}" data-rep-end="${Number(item.repEnd)||0}" data-video="assets/exercise-demos/${escape(item.file)}" aria-label="${label} human demonstration">
  ${item.dualAngle?'<div class="human-angle-labels" aria-hidden="true"><span>Front view</span><span>Angled view</span></div>':''}
  <video controls playsinline muted preload="none" aria-label="${label} exercise video. Front view on the left and angled view on the right."></video>
  <div class="human-demo-chapters" aria-label="Video sections">
   <button type="button" class="pill" data-human-chapter="${Number(item.repStart)||0}">Press and lower</button>
   <button type="button" class="pill" data-human-replay hidden>Replay</button>
  </div>
  <p class="muted" data-human-status role="status"></p>
 </section>`;
}

const posePath=/^assets\/exercises\/[\w./-]+\.(?:webp|png|jpe?g)$/i;
const safePose=value=>typeof value==='string'&&posePath.test(value)&&!value.split('/').some(part=>part==='..'||part==='.');
const labelFor=phase=>({setup:'Start',start:'Start',move:'End',movement:'End',return:'Return'})[phase];
const usableCue=cue=>cue&&!/^(?:Execution|Setup instructions|Movement instructions) .*under review/i.test(cue);

export function exerciseIllustrationsMarkup(steps,{name='',allowImages=true}={}) {
 const groups=new Map();
 for(const step of steps||[]){
  if(!labelFor(step?.phase)) continue;
  const k=step.componentName||'';
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(step);
 }
 const html=Array.from(groups,([component,items])=>{
  const start=items.find(step=>['start','setup'].includes(step.phase));
  const end=items.find(step=>['movement','move'].includes(step.phase));
  const paths=allowImages?[start,end].filter(step=>safePose(step?.image)):[];
  const cues=items.filter(step=>usableCue(step.instruction)).map(step=>`<li><strong>${labelFor(step.phase)}</strong> <span>${escape(step.instruction)}</span></li>`).join('');
  if(!paths.length&&!cues)return '';
  const main=paths[0], overlay=paths.length===2&&paths[0].image!==paths[1].image?paths[1]:null;
  const still=(step,extra='')=>`<img ${extra} src="${escape(step.image)}" alt="${escape(step.alt||`${component||name||'Exercise'} ${labelFor(step.phase).toLowerCase()} position`)}" width="512" height="512" loading="lazy" decoding="async">`;
  const drawing=main?`<figure class="detail-pose-figure" data-detail-poses><div class="detail-pose-frame">${still(main,'data-detail-pose-start')}${overlay?still(overlay,'data-detail-pose-end aria-hidden="true"'):''}</div>${overlay?'<figcaption><span>Start and end poses</span><button type="button" class="pill" data-toggle-detail-poses hidden>Pause illustration</button></figcaption>':''}</figure>`:'';
  return `<article class="card detail-illustration-card">${component?`<h3>${escape(component)}</h3>`:''}${drawing}${cues?`<ul class="detail-pose-cues">${cues}</ul>`:''}</article>`;
 }).filter(Boolean).join('');
 return html?`<section class="detail-illustrations" aria-label="Movement illustrations and cues"><h2>Movement guide</h2>${html}</section>`:'';
}

function trackDetailPoses(root){
 if(!root)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const seen=new WeakSet();
 const active=new Set();
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.toggleAttribute('data-pose-visible',entry.isIntersecting);
 },{threshold:0.18}):null;
 function sync(figure){
  const first=figure.querySelector('[data-detail-pose-start]');
  const end=figure.querySelector('[data-detail-pose-end]');
  const control=figure.querySelector('[data-toggle-detail-poses]');
  const failed=img=>img?.complete&&img.naturalWidth===0;
  const loaded=img=>img?.complete&&img.naturalWidth>0;
  if(failed(first)&&(!end||failed(end))){figure.hidden=true;return;}
  const endOnly=!!(failed(first)&&loaded(end));
  figure.toggleAttribute('data-pose-end-only',endOnly);
  if(!end||!control)return;
  const ready=!!(loaded(first)&&loaded(end));
  figure.toggleAttribute('data-pose-ready',ready);
  const showEndForReader=endOnly||(ready&&reduced.matches&&figure.hasAttribute('data-pose-manual-end'));
  first.setAttribute('aria-hidden',String(showEndForReader));
  end.setAttribute('aria-hidden',String(!showEndForReader));
  control.hidden=!ready;
  if(!ready)return;
  control.textContent=reduced.matches?(figure.hasAttribute('data-pose-manual-end')?'Show start pose':'Show end pose'):(figure.hasAttribute('data-pose-paused')?'Play illustration':'Pause illustration');
 }
 function scan(){
  for(const figure of active)if(!root.contains(figure)){observer?.unobserve(figure);active.delete(figure);}
  for(const figure of root.querySelectorAll('[data-detail-poses]')){
   if(seen.has(figure)&&active.has(figure))continue;
   active.add(figure);
   observer?.observe(figure);
   if(!observer)figure.setAttribute('data-pose-visible','');
   if(!seen.has(figure)){
    seen.add(figure);
    figure.querySelectorAll('img').forEach(img=>{
     img.addEventListener('load',()=>sync(figure));
     img.addEventListener('error',()=>sync(figure));
    });
   }
   sync(figure);
  }
 }
 root.addEventListener('click',event=>{
  const control=event.target.closest('[data-toggle-detail-poses]');
  if(!control)return;
  const figure=control.closest('[data-detail-poses]');
  if(reduced.matches)figure.toggleAttribute('data-pose-manual-end');
  else figure.toggleAttribute('data-pose-paused');
  sync(figure);
 });
 reduced.addEventListener('change',()=>{for(const figure of active){figure.removeAttribute('data-pose-manual-end');sync(figure);}});
 document.addEventListener('visibilitychange',()=>{for(const figure of active)figure.toggleAttribute('data-pose-background',document.hidden);});
 new MutationObserver(scan).observe(root,{childList:true});
 scan();
}

function creditsDialog(){
 let dialog=document.querySelector('[data-human-credits-dialog]');
 if(dialog)return dialog;
 dialog=document.createElement('dialog');
 dialog.className='human-credits-dialog';
 dialog.setAttribute('data-human-credits-dialog','');
 dialog.setAttribute('aria-labelledby','human-credits-title');
 dialog.innerHTML=`<header class="human-credits-heading"><h2 id="human-credits-title">Exercise media credits</h2><button type="button" class="pill" data-close-human-credits autofocus>Close</button></header>
  <p>These are the sources and reuse terms for the human exercise clips in Fitness 7 Motion.</p>
  <ul>${humanDemoCatalog.filter(videoReady).map(item=>`<li><h3>${escape(item.label||item.name)}</h3>
  <p><a href="${escape(https(item.source))}" target="_blank" rel="noreferrer">Original footage</a> by ${escape(item.creator)}.
  License: <a href="${escape(https(item.licenseUrl))}" target="_blank" rel="noreferrer">${escape(item.license)}</a>.
  ${item.changes?escape(item.changes):''}</p></li>`).join('')}</ul>`;
 document.body.append(dialog);
 return dialog;
}
const initializedVideos=new WeakSet();
let installed=false, previousFocus=null, activeVideo=null;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function play(video,panel){
 video.play().catch(()=>{if(!video.error&&video.isConnected&&!panel.closest('[hidden]'))panel.querySelector('[data-human-status]').textContent='Tap Play to start the video.';});
}
function seek(video,t){
 if(video.readyState)video.currentTime=t;
 else video.addEventListener('loadedmetadata',()=>{video.currentTime=t;},{once:true});
}
function primeVideo(panel){
 if(!panel||panel.closest('[hidden]'))return;
 const video=panel.querySelector('video');
 if(video===activeVideo)return;
 activeVideo?.pause();activeVideo=video;
 const start=Number(panel.dataset.repStart), stop=Number(panel.dataset.repEnd);
 if(!initializedVideos.has(video)){
  initializedVideos.add(video);
  const status=panel.querySelector('[data-human-status]');
  video.muted=true;
  video.addEventListener('loadeddata',()=>{panel.querySelector('[data-human-replay]').hidden=false;});
  video.addEventListener('playing',()=>{status.textContent='';});
  video.addEventListener('error',()=>{status.textContent='This video could not load.';});
  video.addEventListener('timeupdate',()=>{
   if(!reduce()&&video===activeVideo&&!video.paused&&stop>start&&stop-start<10&&video.currentTime>=stop)video.currentTime=start;
  });
  video.src=panel.dataset.video;
 }
 if(!reduce()){
  seek(video,start);
  play(video,panel);
 }
}
export function initHumanDemo(){
 if(installed)return;installed=true;
 const root=document.querySelector('#app');
 let officialPanel=null, observer=null;
 function mountOfficial(panel){
  const slot=panel.querySelector('[data-official-slot]');
  if(panel!==officialPanel||!slot||slot.firstChild||!panel.isConnected||panel.closest('[hidden]')||document.hidden)return;
  const player=document.createElement('iframe');
  player.title=panel.dataset.playerTitle;
  player.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';
  player.allowFullscreen=true;
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src=panel.dataset.player+(reduce()||!observer?'':panel.dataset.playOptions);
  slot.append(player);
  observer?.disconnect();
 }
 function syncOfficial(){
  const next=root?.querySelector('[data-official-demo]');
  const visible=next&&!next.closest('[hidden]')&&!document.hidden?next:null;
  if(visible===officialPanel)return;
  observer?.disconnect();
  observer=null;
  officialPanel?.querySelector('iframe')?.remove();
  officialPanel=visible;
  if(!visible)return;
  if(!('IntersectionObserver' in window)){mountOfficial(visible);return;}
  observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>0.5))mountOfficial(visible);
  },{threshold:[0.51]});
  observer.observe(visible.querySelector('[data-official-slot]'));
 }
 const onScreen=()=>{
  const panel=root?.querySelector('[data-human-demo]');
  if(panel&&!panel.closest('[hidden]'))primeVideo(panel);else{activeVideo?.pause();activeVideo=null;}
  syncOfficial();
 };
 if(root)new MutationObserver(onScreen).observe(root,{childList:true});
 trackDetailPoses(root);
 document.addEventListener('visibilitychange',syncOfficial);
 onScreen();
 document.addEventListener('click',async event=>{
  const creditButton=event.target.closest('[data-human-credits]');
  if(creditButton){
    const dialog=creditsDialog();if(dialog.open)return;previousFocus=creditButton;
    dialog.addEventListener('close',()=>{if(previousFocus?.isConnected)previousFocus.focus();},{once:true});
    if(typeof dialog.showModal==='function')dialog.showModal();
    else {dialog.open=true;dialog.querySelector('[data-close-human-credits]').focus();}
    return;
  }
  const close=event.target.closest('[data-close-human-credits]');
  if(close){
    const dialog=close.closest('dialog');
    if(typeof dialog.close==='function')dialog.close();
    else {dialog.open=false;if(previousFocus?.isConnected)previousFocus.focus();}
    return;
  }
  const action=event.target.closest('[data-human-chapter],[data-human-replay]');
  if(!action)return;
  const panel=action.closest('[data-human-demo]'),video=panel?.querySelector('video');
  if(!video)return;
  primeVideo(panel);
  seek(video,Number(action.dataset.humanChapter??panel.dataset.repStart)||0);
  play(video,panel);
 });
}

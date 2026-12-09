// Keep approved still artwork as the poster. Fetch only the alternate pose,
// only when its exact workout thumbnail is actually visible.
const pathPattern = /^assets\/exercises\/[\w./-]+\.(?:webp|png|jpe?g)$/i;
const safeAsset = path => pathPattern.test(path||'') && !path.split('/').includes('..');
const entries = new WeakMap();
const candidates = new Set();
const visible = new Set();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let configured = null, observer = null, pulse = null, paused = false;
function canPlay(){return !paused&&!reduced.matches&&!document.hidden;}
function setAlternate(entry, show) {
  entry.frame.classList.toggle('thumbnail-motion-alternate', Boolean(show&&entry.overlay?.naturalWidth));
}
function syncButtons() {
  const control=configured?.root.querySelector('[data-toggle-thumbnail-motion]');
  if(!control)return;
  control.hidden=!candidates.size||reduced.matches||!observer;
  control.textContent=paused?'Play thumbnails':'Pause thumbnails';
}
function cacheAlternate(entry) {
  if (entry.overlay || entry.failed || !entry.poster.complete || !entry.poster.naturalWidth) return;
  const image=new Image();
  image.alt='';
  image.setAttribute('aria-hidden','true');
  image.className='thumbnail-motion-overlay';
  image.decoding='async';
  image.fetchPriority='low';
  entry.overlay=image;
  image.src=entry.start;
  image.decode().then(()=> {
    if(!entry.frame.contains(image))entry.frame.append(image);
  }).catch(()=> {entry.failed=true; entry.overlay=null;});
}
function refreshSchedule() {
  if(!canPlay()||visible.size===0){
    clearInterval(pulse);pulse=null;
    for(const frame of visible)setAlternate(entries.get(frame),false);
    return;
  }
  for(const frame of visible)cacheAlternate(entries.get(frame));
  if(pulse!==null)return;
  let alternate=false;
  pulse=setInterval(()=>{
    alternate=!alternate;
    for(const frame of visible) {
      const entry=entries.get(frame);
      if(!frame.isConnected){visible.delete(frame);continue;}
      cacheAlternate(entry);
      setAlternate(entry, alternate);
    }
    if(!visible.size)refreshSchedule();
  },1300);
}
function stopObserving() {
  if(observer)observer.disconnect();
  for(const frame of visible)setAlternate(entries.get(frame),false);
  visible.clear();candidates.clear();refreshSchedule();
}
function pairFor(frame, item) {
  if(!item || item.artworkStatus!=='complete'||item.reviewOnly||item.equipmentStatus==='Review before use') return null;
  const sets=item.artworkComponents?.length ? item.artworkComponents.map(component=>component.imageSet) : [item.imageSet];
  const path=frame.dataset.imagePath;
  return sets.find(set=>safeAsset(set?.start)&&safeAsset(set?.movement)&&set.movement===path&&set.start!==path);
}
function scan() {
  const {root,targets,enabled}=configured;
  const workout=root.querySelector('[data-motion-workout]');
  stopObserving();
  if(!enabled||!workout||!observer){syncButtons();return;}
  for (const frame of workout.querySelectorAll('button[data-detail-key] [data-image-path]')) {
    const target=frame.closest('button[data-detail-key]');
    const pair=pairFor(frame, targets.get(target.dataset.detailKey));
    const poster=frame.querySelector(':scope > img:not(.thumbnail-motion-overlay)');
    if(!pair||!poster)continue;
    if(!entries.has(frame)) entries.set(frame,{frame,poster,start:pair.start});
    frame.classList.add('thumbnail-motion-frame');
    candidates.add(frame);
    observer.observe(frame);
  }
  syncButtons();
}
export function mountThumbnailMotion(root, targets, enabled) {
  if(!configured){
    if(typeof IntersectionObserver==='function'){
      observer=new IntersectionObserver(records=>{
        for(const record of records){
          if(!candidates.has(record.target))continue;
          if(record.isIntersecting&&record.intersectionRatio>=.15)visible.add(record.target);
          else {visible.delete(record.target);setAlternate(entries.get(record.target),false);}
        }
        refreshSchedule();
      },{threshold:.15});
    }
    new MutationObserver(scan).observe(root,{childList:true});
    document.addEventListener('visibilitychange', refreshSchedule);
    reduced.addEventListener('change',()=>{syncButtons();refreshSchedule();});
    root.addEventListener('load', event=>{
      if(!canPlay())return;
      const frame=event.target.closest?.('.thumbnail-motion-frame');
      if(frame&&visible.has(frame)&&entries.get(frame).poster===event.target)cacheAlternate(entries.get(frame));
    },true);
    root.addEventListener('click', event=>{
      if(!event.target.closest('[data-toggle-thumbnail-motion]'))return;
      paused=!paused;syncButtons();refreshSchedule();
    });
  }
  configured={root,targets,enabled};scan();
}

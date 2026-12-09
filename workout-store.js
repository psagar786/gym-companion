const KEY='fitness7-motion-workout-v1';
const selectionKey='fitness7-selected-workout-plan';
const scopedKey=scope=>/^trainer-[12]$/.test(scope??'')?KEY+'-'+scope:KEY;
export function readWorkoutPlanSelection(){
 try{return window.localStorage.getItem(selectionKey)||'existing';}catch{return 'existing';}
}
export function writeWorkoutPlanSelection(id){
 try{window.localStorage.setItem(selectionKey,id);}catch{/* Keep the selected view for this tab. */}
}
const OLD='gym-companion-v5-demo-member-data';
function read(key) {
 try {return JSON.parse(window.localStorage.getItem(key)||'null');}
 catch (_) {return null;}
}
function normalize(value) {
 const p=value?.personal || {};
 return {plans:Array.isArray(value?.plans)?value.plans:[],sessions:Array.isArray(value?.sessions)?value.sessions:[],
 personal:{...p,extras:Array.isArray(p.extras)?p.extras:[],habitsByDate:p.habitsByDate||{}}};
}
export function readLocalWorkout(scope) {
 const key=scopedKey(scope);
 return normalize(read(key)??(key===KEY?read(OLD):null));
}
export function writeLocalWorkout(value,scope) {
 try {window.localStorage.setItem(scopedKey(scope),JSON.stringify(normalize(value)));}
 catch (_) {throw new Error('Unable to save progress. Check that browser storage is allowed.');}
}

const icons={
 keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8"/>',
 music:'<path d="M8 17V5l12-2v12M8 9l12-2"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9c.1-3.9 6-3.5 6-.1 0 2.8-3 2.3-3 5m0 3v.1"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
 up:'<path d="M5 15l7-7 7 7"/>',close:'<path d="M6 6l12 12M6 18L18 6"/>',
 play:'<path class="solid" d="M6.7 3.8L21 12 6.7 20.2z"/>',pause:'<path class="solid" d="M5.7 4h4.6v16H5.7zM14 4h4.6v16H14z"/>',
 prev:'<path class="solid" d="M19 5 8 12l11 7ZM5 5h2v14H5Z"/>',next:'<path class="solid" d="m5 5 11 7-11 7ZM17 5h2v14h-2Z"/>',
 camera:'<rect x="2" y="6" width="14" height="13" rx="2.4"/><path d="m16 10 6-3v11l-6-3"/>',
 load:'<path d="M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5"/>'
};
function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" class="'+(n==='up'?'caret':'')+'">'+icons[n]+'</svg>'}
document.querySelectorAll('[data-ico]').forEach(el=>el.outerHTML=icon(el.dataset.ico));
const catalog=[...window.classics,...window.nocturnes,...window.songbook];
const glassTide={title:'Glass Tide',composer:'Undertow',subtitle:'Original · Water echo & macro sequence',score:window.undertowScore,signature:true};
list=[catalog[0],glassTide,catalog[3],catalog[1],catalog[2],catalog[4],...window.songbook,{title:'First Light',composer:'Undertow',subtitle:'Original · D♭ major',score:window.secondScore}];
function prepare(piece){
 let end=0,span=0;
 for(let [at,,d,,,ring] of piece.score){end=Math.max(end,at+(ring||d));span=Math.max(span,ring||d)}
 piece.duration=end+.55;piece.span=span;
 return piece;
}
// The second return of the melody is visible in the lens of this rising bead.
list[0].score.find(n=>n[1]===64&&n[0]>4.2)[4]='lens';
list.forEach(prepare);
const layout="awsedftgyhujkolp",bottomLayout="awsdrftghujikolp";
const layoutAtOctave=()=>oct===0?bottomLayout:layout;
const keysForOctave=()=>[...layout].map((x,i)=>oct===0?[21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,null][i]:(oct+1)*12+i);
const names=Array.from(layout,c=>{const s=document.createElement('span');s.textContent=c.toUpperCase();$('guides').append(s);return s});
const stamp=n=>Math.floor(n/60)+':'+Math.floor(n%60).toString().padStart(2,'0');
const piece=()=>list[current];
let pedalEvents=[],ringing=[],frozen=null,ctx=null,piano=null,songStart=0,cursor=0,pending=[],heldDamps=[],deadline=0,respondUntil=0,reply=[],ghost=0,srcRec=[],takes=0,recordStart=0,draft=[],seekState=null,layer='',toastTimer,activeGuide='',drag=null,navigating=false;
const liveTime=()=>ctx?.currentTime||0;
function wake(){
 if(!ctx){ctx=new AudioContext({latencyHint:'interactive'});piano=window.makePiano(ctx)}
 if(ctx.state==='suspended')ctx.resume();
}
function toast(message){
 clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,3100)
}
function hint(message){if($('hint').textContent!==message)$('hint').textContent=message}
function popup(name){
 layer=name;for(let id of ['library','menu','helpBox'])$(id).hidden=name!==id;
 $('mask').hidden=!name;
 $('mask').style.backdropFilter=name==='menu'?'none':'blur(6px)';
 $('mask').style.background=name==='menu'?'#0010220a':'#0105106b';
}
function hide(){popup('')}
$('mask').onclick=hide;document.querySelectorAll('.close').forEach(b=>b.onclick=hide);
$('help').onclick=()=>popup('helpBox');
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
if(!document.fullscreenEnabled)$('full').hidden=true;
function renderLibrary(){
 let holder=$('pieces');holder.replaceChildren();
 list.forEach((s,i)=>{
  let b=document.createElement('button');b.innerHTML='<span class="num"></span><span class="songtext"><strong></strong><small></small></span><span class="time"></span>';
  b.firstChild.textContent=String(i+1).padStart(2,'0');
  b.querySelector('strong').textContent=s.title;
  b.querySelector('small').textContent=s.composer+' · '+s.subtitle;
  b.lastChild.textContent=stamp(s.duration);b.setAttribute('aria-current',String(i===current));
  b.onclick=()=>choose(i);holder.append(b);
 });
}
// General MIDI piano, 500 ticks per beat at 120 BPM. One tick is one millisecond.
function exportTake(){
 const p=piece();if(!p.take)return;
 const stream=[],items=[[0,0,255,81,3,7,161,32],[0,1,192,0]];
 const tick=x=>Math.max(0,Math.round(1000*x));
 for(const [on,m,d,v] of p.score){
  items.push([tick(on),4,144,m,clamp(1,127,Math.round(v*127))]);
  items.push([tick(on+d),3,128,m,0]);
 }
 for(let [at,pressed] of p.pedal)items.push([tick(at),2,176,64,pressed?127:0]);
 items.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 let prev=0;
 for(const [at,,...event] of items){
  let n=at-prev;prev=at;let delta=[n&127];
  while((n=Math.floor(n/128))>0)delta.unshift(128|(n&127));
  stream.push(...delta,...event);
 }
 stream.push(0,255,47,0);const n=stream.length;
 const file=new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,244,77,84,114,107,n>>>24,n>>>16,n>>>8,n,...stream]);
 const url=URL.createObjectURL(new Blob([file],{type:'audio/midi'})),a=document.createElement('a');
 a.href=url;a.download='Undertow - '+p.title+'.mid';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),8000);
}
$('export').onclick=exportTake;
function musicLabel(){
 $('export').hidden=!piece().take;$('local').hidden=!!piece().take;
 $('title').textContent=piece().title;$('composer').textContent=piece().composer;
 $('duration').textContent=stamp(piece().duration);$('progress').max=piece().duration;
 $('play').innerHTML=icon(playing?'pause':'play');$('play').setAttribute('aria-label',playing?'Pause':'Play');
}
function page(){
 $('freebar').hidden=!!mode;$('bar').hidden=!mode;$('pan').hidden=!!mode;
 $('free').setAttribute('aria-pressed',String(!mode));$('concert').setAttribute('aria-pressed',String(!!mode));
 $('map').setAttribute('aria-pressed',String(labels));
 $('record').classList.toggle('armed',recording);
 $('record').setAttribute('aria-label',recording?'Save recording':'Record performance');
 if(!recording)$('recText').textContent='Record';
 $('echo').setAttribute('aria-pressed',String(echo));
 $('octave').textContent=oct;
 const available=keysForOctave();
 for(let b of [false,true])$(b?'blkHelp':'ivHelp').textContent=[...layoutAtOctave()].filter((_,i)=>notes[available[i]]?.blk===b).join(' ').toUpperCase()||'—';
 $('minus').disabled=oct===0;$('plus').disabled=oct===8;
 $('speed').textContent=rate+'×';$('angleName').textContent=pose;activeGuide='';
 musicLabel()
}
function add(m,v,on,off,kind='normal',back=0,origin='auto'){
 const e={on,m,v,off,kind,back,origin,q:rnd()*6.283};
 bursts.push(e);return e;
}
function stopSound(){
 frozen=null;
 piano?.stopAll();bursts=[];live.clear();heldDamps=[];pending=[];deadline=0;respondUntil=0;reply=[];sustain=false;ringing=[];
}
function silence(){playing=false;songTime=0;cursor=0;stopSound();active=false;page()}
function freePlay(){if(recording)return;mode=0;silence();hide();$('toast').hidden=true}
function showLibrary(){
 if(recording)saveTake(false);
 if(!mode){mode=1;silence()}
 renderLibrary();popup('library');$('pieces').children[current]?.scrollIntoView({block:'nearest'});
}
$('free').onclick=freePlay;$('concert').onclick=showLibrary;$('select').onclick=showLibrary;
function binary(score,time){
 let lo=0,hi=score.length;
 while(lo<hi){let mid=(lo+hi)>>1;if(score[mid][0]<time)lo=mid+1;else hi=mid}return lo;
}
function perform(event,at,until,audible,source='auto',back=0){
 const [,m,,v,tag]=event;
 const damp=event[5]?at+event[5]/rate:until;
 if(audible&&damp>liveTime())piano.note(m,v,Math.max(at,liveTime()))(damp);
 return add(m,v,at,until,tag,back,source)
}
function startFrom(pos,run=true){
 if(run)wake();
 stopSound();
 playing=run;active=true;mode=1;
 const s=piece(),score=s.score;
 songTime=clamp(0,s.duration,pos);now=liveTime();
 songStart=now-songTime/rate+(run?.066:0);
 cursor=binary(score,songTime-.00005);
 let first=binary(score,songTime-Math.max(3.5,s.span));
 for(let i=first;i<cursor;i++){
  let n=score[i],at=songStart+n[0]/rate,end=at+n[2]/rate;
  const ringEnd=n[5]?at+n[5]/rate:end;
  if(Math.max(ringEnd,at+3.44/rate)<now)continue;
  let ev=perform(n,at,end,run&&ringEnd>now+.045,'auto',n[4]==='up'?songStart+(2.8-n[0])/rate:0);
  if(n[4]==='up')ev.hero=true;
 }
 if(run)queue();else frozen=now;
 musicLabel();activeGuide='';
}
function choose(i){
 if(recording)saveTake(false);hide();$('toast').hidden=true;
 current=(i+list.length)%list.length;
 startFrom(0,true);page();
}
function togglePlay(){
 if(!mode){showLibrary();return}
 hide();
 if(playing){startFrom(songTime,false);return}
 startFrom(songTime>=piece().duration-.055?0:songTime,true)
}
function queue(){
 const score=piece().score;
 let launches=0;
 while(cursor<score.length){
  let n=score[cursor],at=songStart+n[0]/rate;
  if(at>now+.202)break;
  cursor++;
  if(at<now-.22||++launches>128)continue;
  const ev=perform(n,at,at+n[2]/rate,true,'auto',n[4]==='up'?songStart+(2.8-n[0])/rate:0);
  if(n[4]==='up')ev.hero=true;
 }
}
$('play').onclick=togglePlay;$('prev').onclick=()=>choose(current-1);$('next').onclick=()=>choose(current+1);
const slider=$('progress');
function progress(){
 if(seekState===null)slider.value=songTime;
 slider.style.setProperty('--fill',Number(slider.value)*100/piece().duration+'%');
 let val=stamp(songTime);if(val!==$('time').textContent)$('time').textContent=val
}
slider.oninput=()=>{
 if(seekState===null)seekState=playing;
 startFrom(Number(slider.value),false);progress();
};
slider.onchange=()=>{let v=Number(slider.value);const play=seekState??playing;seekState=null;startFrom(v,play)};
function options(btn,items,value,set){
 const el=$('menu');el.replaceChildren();
 for(let [key,title] of items){
  let b=document.createElement('button');b.textContent=title;b.setAttribute('aria-current',String(key===value));b.onclick=()=>{hide();set(key);page()};el.append(b);
 }
 popup('menu');el.style.right=Math.max(14,innerWidth-btn.getBoundingClientRect().right-12)+'px'
}
$('speed').onclick=()=>options($('speed'),[.5,.75,1,1.25,1.5].map(v=>[v,v+'× speed']),rate,v=>{rate=v;if(playing||frozen!==null)startFrom(songTime,playing)});
$('angle').onclick=()=>options($('angle'),['Director','Keys','Close-up','Grand','Orbit'].map(k=>[k,k==='Keys'?'Keys · fixed':k]),pose,v=>{
 pose=v;if(v==='Orbit')toast('Drag to orbit · Scroll to zoom');
});
function lift(){
 const at=liveTime();if(sustain&&recording)pedalEvents.push([at,false]);
 sustain=false;for(let damp of heldDamps)damp(at);heldDamps=[];
 for(let e of ringing)e.ring=at;ringing=[];
}
function sendBack(at){
 if(!pending.length)return;
 let last=pending.at(-1).on;
 for(let e of pending){
  e.turn=at;e.back=at+.36+last-e.on;
  reply.push([e.back,e.m,clamp(.36,1.71,e.off-e.on),e.v*.86,'down']);
  respondUntil=Math.max(respondUntil,e.back+.58);
 }
 reply.sort((a,b)=>a[0]-b[0]);pending=[];deadline=0;
}
function keyDown(src,m,v){
 if(!notes[m]||live.has(src))return;
 wake();active=true;
 let at=liveTime(),remember=!mode&&echo;
 let e=add(m,v,at,Infinity,remember?'up':'normal',0,'live');
 live.set(src,{e,off:piano.note(m,v,at)});
 if(recording)draft.push(e);
 if(remember){
  while(pending.length&&(at-pending[0].on>4||pending.length>=64))pending.shift().kind='normal';
  pending.push(e);deadline=0;
 }
}
function keyUp(src){
 const g=live.get(src);if(!g)return;
 const at=liveTime();g.e.off=Math.max(g.e.on+.073,at);
 if(sustain){heldDamps.push(g.off);if(recording)ringing.push(g.e)}else g.off(at);
 live.delete(src);
 if(!live.size&&pending.length)deadline=at+.51;
}
function cancelEcho(){
 for(let e of bursts)if(e.origin==='live')e.kind='normal';
 pending=[];deadline=0;reply=[];respondUntil=0;
}
$('echo').onclick=()=>{echo=!echo;if(!echo)cancelEcho();page()};
function schedule(){
 now=liveTime();
 if(frozen!==null){
  const d=now-frozen;frozen=now;
  for(const e of bursts)if(e.origin==='auto'){e.on+=d;e.off+=d;if(e.back)e.back+=d}
 }
 if(playing){
  songTime=clamp(0,piece().duration,(now-songStart)*rate);
  queue();if(songTime>=piece().duration){playing=false;musicLabel();setFilm(false)}
 }
 if(deadline&&now>=deadline)sendBack(deadline);
 while(reply.length&&reply[0][0]<now+.089){
  let n=reply.shift();perform(n,n[0],n[0]+n[2],true,'answer')
 }
 bursts=bursts.filter(e=>now<Math.max(e.off+3.48/(e.origin==='auto'?rate:1),e.back||0)||pending.includes(e));
 if(mode)progress();
 else{
  if(recording)$('recText').textContent='Save · '+stamp(now-recordStart);
  hint(recording?'Recording your performance':pending.length?'Listening · '+pending.length+(pending.length===1?' note':' notes'):respondUntil>now?'Playing back in reverse':sustain?'Sustain':echo?'Play a phrase, then pause. The water will answer.':'Free play · Click, touch or type to play');
 }
}
function saveTake(open=true){
 const at=liveTime();
 for(let id of [...live.keys()])keyUp(id);lift();recording=false;
 if(!draft.length){stopSound();active=false;page();toast('Play a few notes before saving.');return}
 let zero=draft[0].on;
 const score=draft.map(e=>[e.on-zero,e.m,Math.max(.04,Math.min(at,e.off)-e.on),e.v,null,Math.max(.04,Math.min(at,e.ring||e.off)-e.on)]);
 const pedal=pedalEvents.map(([at,down])=>[Math.max(0,at-zero),down]);
 list.push(prepare({title:'Take '+(++takes),composer:'Your recordings',subtitle:'This session',score,take:true,pedal}));
 current=list.length-1;draft=[];page();
 if(open){mode=1;silence();toast('Take saved. Press Play or open the library to download MIDI.')}
}
$('record').onclick=()=>{
 if(recording){saveTake();return}
 wake();stopSound();recording=true;draft=[];pedalEvents=[];recordStart=liveTime();active=true;page();
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
  if(f.size>8388608)throw Error('Choose a MIDI file smaller than 8 MB.');
  const score=window.readMidi(await f.arrayBuffer());
  list.push(prepare({title:f.name.replace(/\.midi?$/i,'').slice(0,80)||'Imported score',composer:'Local MIDI',subtitle:'This session',score}));
  choose(list.length-1)
 }catch(err){toast(err.message||'The MIDI file could not be read.')}
 e.target.value='';
};
function shift(by){oct=clamp(0,8,oct+by);page();toast('A plays '+(oct===0?'A0':'C'+oct))}
for(let id of ['minus','lower'])$(id).onclick=()=>shift(-1);
for(let id of ['plus','higher'])$(id).onclick=()=>shift(1);
$('map').onclick=()=>{labels=!labels;page()};
function guides(){
 let show=labels&&(!mode||pose==='Keys')&&!film;
 $('guides').hidden=!show;
 let code=[W,H,oct,+mode,+show,pose].join('-');
 if(!show||activeGuide===code)return;
 activeGuide=code;
 for(const [i,m] of keysForOctave().entries()){
  const el=names[i],n=notes[m];
  if(!n){el.hidden=true;continue}
  const p=new V(n.x,n.blk?.57:.012,n.blk?3.21:5.24).project(cam);
  el.hidden=Math.abs(p.x)>.975;
  el.textContent=layoutAtOctave()[i].toUpperCase();el.className=n.blk?'dark':'';
  el.style.left=(.5+.5*p.x)*100+'%';el.style.top=(.5-.5*p.y)*100+'%';
 }
}
function setFilm(v){film=v;document.body.classList.toggle('film',v);activeGuide=''}
const ray=new T.Raycaster(),ndc=new T.Vector2();
function pick(e){
 ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
 ray.setFromCamera(ndc,cam);
 const h=ray.intersectObjects(keyMeshes,false)[0];if(!h)return;
 let k=h.object.userData.key;return [k.m,.44+.5*sat(h.point.z/(k.blk?4:6.15))]
}
function touch(e,down){
 const h=pick(e),src='p'+e.pointerId;
 hover=h?.[0]||0;
 canvas.style.cursor=hover?'pointer':pose==='Orbit'&&mode?'grab':'default';
 if(!down||live.get(src)?.e.m===h?.[0])return;
 keyUp(src);
 if(h)keyDown(src,h[0],e.pointerType==='pen'?.32+.62*e.pressure:h[1]);
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);
 if(mode&&pose==='Orbit'&&!pick(e)){drag=[e.pointerId,e.clientX,e.clientY,orbitYaw,orbitElevation];return}
 if(film&&!pick(e)){setFilm(false);return}touch(e,true);
});
canvas.addEventListener('pointermove',e=>{
 if(drag&&drag[0]===e.pointerId){
  orbitYaw=drag[3]-(e.clientX-drag[1])*.007;
  orbitElevation=clamp(.02,1.35,drag[4]+(e.clientY-drag[2])*.006);return
 }
 touch(e,canvas.hasPointerCapture(e.pointerId))
});
for(let name of ['pointercancel','lostpointercapture','pointerup'])canvas.addEventListener(name,e=>{
 if(drag?.[0]===e.pointerId)drag=null;keyUp('p'+e.pointerId);hover=0;
});
canvas.addEventListener('pointerleave',()=>hover=0);
canvas.addEventListener('wheel',e=>{if(mode&&pose==='Orbit'){e.preventDefault();orbitDist=clamp(58,177,orbitDist+e.deltaY*.068)}},{passive:false});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
 if(e.code==='Escape'){
  if(layer){hide();return}
  if(recording){saveTake();setFilm(false);return}
  setFilm(false);silence();return;
 }
 if(layer)return;
 if((e.code==='Space'||e.code==='Enter')&&e.target?.tagName==='BUTTON')return;
 if(e.code==='KeyB'){setFilm(!film);return}
 if(e.code==='Enter'){e.preventDefault();togglePlay();return}
 if(e.code==='KeyZ'||e.code==='KeyX'){shift(e.code==='KeyZ'?-1:1);return}
 if(e.code==='KeyV'&&!mode){labels=!labels;page();return}
 if(e.code==='Space'){if(recording&&!sustain)pedalEvents.push([liveTime(),true]);sustain=true;e.preventDefault();return}
 const k=e.code.startsWith('Key')?layoutAtOctave().indexOf(e.code.slice(3).toLowerCase()):-1;
 if(k>=0){e.preventDefault();keyDown(e.code,keysForOctave()[k],e.shiftKey?.92:.69)}
});
window.addEventListener('keyup',e=>{if(e.code==='Space')lift();else keyUp(e.code)});
window.addEventListener('blur',()=>{for(let id of [...live.keys()])keyUp(id);lift()});
document.addEventListener('click',e=>{if(e.detail&&e.target.closest('button'))e.target.closest('button').blur()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ctx){if(playing)togglePlay();ctx.suspend()}else if(ctx&&ctx.state==='suspended')ctx.resume()});
labels=true;page();
function update(ms){
 t=ms*.001;
 schedule();camera();guides();frame();
 requestAnimationFrame(update);
}
requestAnimationFrame(update);

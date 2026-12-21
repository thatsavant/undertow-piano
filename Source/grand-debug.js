window.metrics=()=>({mode,pose,current,now,rate,echo,film,oct,sustain,labels,songTime,playing,ctx:ctx?.state,frames:render.info.render,live:[...live.values()].map(o=>o.e.m),bursts:bursts.map(e=>[e.m,e.on,e.off,e.kind,e.origin]),list:list.map(s=>[s.title,s.duration,s.score.length]),cursor,err:render.getContext().getError()});
window.centers=()=>all.map(n=>{const v=new V(n.x,n.blk?.55:0,n.blk?2.52:5.02).project(cam);let clientX=(v.x+1)*innerWidth/2,clientY=(1-v.y)*innerHeight/2;
return [n.m,pick({clientX,clientY})?.[0],clientX,clientY]});
window.scrub=(index,tCurrent,angle='Director',jpeg=false)=>{
 mode=1;current=index;pose=angle;active=true;
 const track=list[current];t=tCurrent+1;now=tCurrent;songTime=now;bursts=[];
 let old=seed;seed=41423;
 for(let [at,m,d,v,kind] of track.score){
 if(at>now)break;
 add(m,v,at,at+d,kind,kind==='up'?2.8-at:0);
 }
 seed=old;
 bursts=bursts.filter(e=>now<Math.max(e.off+3.48,e.back||0));
 camera();frame();
 if(jpeg)return canvas.toDataURL('image/jpeg',.961).split(',')[1];
};
window.freeze=()=>new Promise(r=>{window.requestAnimationFrame=x=>0;setTimeout(r,130)});
window.testSound=async function(id,end,sr=48000){
 let score=list[id].score;
 const testCtx=new OfflineAudioContext(2,Math.ceil(end*sr),sr),instrument=window.makePiano(testCtx);
 for(let [at,m,d,v] of score){if(at>end)break;instrument.note(m,v,at)(at+d)}
 const res=await testCtx.startRendering();
 const pcm=new Int16Array(res.length*2),l=res.getChannelData(0),r=res.getChannelData(1);
 let peak=0,power=0;
 for(let j=0;j<l.length;j++){
  pcm[2*j]=Math.max(-1,Math.min(1,l[j]))*32767;pcm[2*j+1]=Math.max(-1,Math.min(1,r[j]))*32767;
  peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));power+=l[j]*l[j]
 }
 let data=new Uint8Array(pcm.buffer),s="";for(let i=0;i<data.length;i+=16384)s+=String.fromCharCode(...data.subarray(i,i+16384));
 return [peak,Math.sqrt(power/l.length),btoa(s)]
}
window.soundQA=async()=>{
 const res=[];
 for(let n=0;n<list.length;n++){
  let track=list[n],score=track.score;
  let correct=true,calls=0,oldVol=0;
  const prevPiano=piano,prevCtx=ctx;
  ctx={currentTime:0,state:'running'};
  let scheduled=0,evt;
  piano={note:(m,v,at)=>{evt=score[scheduled++];if(evt[1]!==m||evt[3]!==v||Math.abs(evt[0]+.066-at)>.00001)correct=false;
  return ts=>{if(Math.abs(ts-at-(evt[5]||evt[2]))>.0001)correct=false}},stopAll:()=>{}};
  current=n;startFrom(0,true);
  for(let j=0;j<(track.duration+.5)*10;j++){ctx.currentTime=j/10;schedule()}
  res.push([track.title,correct,scheduled,score.length]);ctx=prevCtx;piano=prevPiano;
 }
 return res
};

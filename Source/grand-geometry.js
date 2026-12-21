// The visible key lengths and hinge points use a white key width as the unit.
const board=group(instrument);
const geoCache=new Map();
function buildKey(n){
 let pivot=group(board,n.x,0,-2.3),m;
 n.pivot=pivot;
 if(n.blk){
  m=box(pivot,ebony,0,.192,4.29,.579,.71,4.03,.047,3);
 }else{
  let a=black[n.j],b=black[n.j+1];
  let left=a?a.x-n.x+.325:-.481,right=b?b.x-n.x-.325:.481;
  let sig=[left.toFixed(3),right.toFixed(3)].join();
  if(!geoCache.has(sig)){
   const shape=new T.Shape();
   const x=.466;
   shape.moveTo(-x,-.9);shape.lineTo(x,-.9);shape.lineTo(x,1.135);shape.lineTo(right,1.135);
   shape.lineTo(right,5.23);shape.lineTo(left,5.23);shape.lineTo(left,1.135);shape.lineTo(-x,1.135);shape.closePath();
   let geo=new T.ExtrudeGeometry(shape,{depth:.655,steps:1,bevelSegments:3,bevelSize:.0175,bevelThickness:.027,curveSegments:1});
   geo.rotateX(-pi/2);geoCache.set(sig,geo);
  }
  m=mesh(pivot,geoCache.get(sig),ivory,0,-.682,7.55);
 }
 m.userData.key=n;keyMeshes.push(m);
}
all.forEach(buildKey);
box(fixed,softBlack,0,-.805,2.81,52.9,.41,7.21,.045);
box(fixed,red,0,.184,-.07,52.2,.688,.145,.041);
box(fixed,jet,0,.75,-.51,52.22,.46,.77,.052);
box(fixed,gold,0,.966,-.18,52.31,.045,.041,.015);
box(fixed,wood,0,-1.303,2.45,57,.65,9.83,.14);
box(fixed,gold,0,-1.174,7.32,56.8,.033,.05);
box(fixed,jet,0,-1.87,2.3,56.44,.685,9.3,.13);
box(fixed,brass,0,-2.25,2.09,55.99,.067,9.18,.033);
box(fixed,onyx,0,-2.76,1.2,55.6,.91,10.9,.23);
for(let sign of [-1,1]){
 const x=sign*27.32;
 box(fixed,jet,x,.13,2.1,2.47,1.98,10.03,.17,4);
 box(fixed,wood,sign*28.36,.07,1.74,.61,2.45,10.65,.18);
 box(fixed,gold,sign*26.69,1.122,2.0,.043,.028,9.43,.012);
 box(fixed,gold,sign*27.4,1.113,-1.16,1.71,.252,.49,.05);
 for(let q of [0,1])cyl(fixed,brass,sign*(27.02+q*.74),1.276,-1.16,.079,.079,.086,10);
}
// Curved rim, spruce soundboard and iron plate.
const outline=new T.Shape();
outline.moveTo(-28.65,2.58);outline.lineTo(28.65,2.58);outline.lineTo(28.65,14.6);
outline.bezierCurveTo(28.65,33.2,9.,30.,7.,48.);
outline.bezierCurveTo(4.,73.,-27.,69.,-28.5,54.);
outline.lineTo(-28.65,2.58);
const border=outline.getPoints(36);
function slab(parent,mat,height,y,scale=1,bevel=.15){
 let geom=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:32});
 geom.rotateX(-pi/2);
 let o=mesh(parent,geom,mat,0,y,0);o.scale.set(scale,1,scale);return o;
}
slab(fixed,wood,7.31,-4.21);slab(fixed,gold,.07,3.18,.999,.063);
slab(fixed,jet,.32,3.27,1,.085);
slab(fixed,brass,.14,3.62,.947,.075);
slab(fixed,softBlack,.11,3.81,.924,.034);
slab(fixed,metal(0x71432a,.54,.11),.093,3.935,.889,.025);
for(let sign of [-1,1]){
 box(fixed,brass,sign*27.6,.15,-.61,.22,6.32,2.56,.035);
 box(fixed,wood,sign*27.65,2.,-1.,2.03,3.24,3.52,.19);
}
const harp=group(instrument);
for(let j=0;j<88;j++){
 let k=j/87,x=-24.8+k*49.3;
 let end=-(14.+41*Math.pow(1-k,1.15)),xx=x*.91-2.4*Math.sin(k*pi);
 const count=j<9?1:j<27?2:3;
 for(let i=0;i<count;i++){
  let dx=(i-(count-1)*.5)*.106,z=-4.65-.51*i-.16*(j%2);
  let pitch=j<23?.043:j<40?.024:.014;
  cyl(harp,cord,x+dx,4.48,z,.083,.1,.71,7);
  rod(harp,j<22?brass:cord,[x+dx,4.51,z],[xx+dx,4.58,end],pitch,pitch,4);
  cyl(harp,brass,xx+dx,4.25,end,.063,.085,.58,6);
 }
 if(j%2===0)box(harp,softBlack,x,4.76,-8.28,.67,.32,1.0,.06,1);
}
rod(harp,gold,[-24.7,4.42,-6.5],[-24.5,4.42,-51],.57,.78);
for(let [x,q,end] of [[-14,-15,-49],[-2,-5.3,-39],[10,8,-24],[20,19.7,-14]]){
 rod(harp,brass,[x,4.41,-5.2],[q,4.41,end],.83,.47);
 rod(harp,gold,[x,5.13,-5.2],[q,4.82,end],.086,.087);
}
box(harp,gold,0,4.45,-3.57,49.91,.72,1.27,.19);
box(harp,red,0,4.165,-7.36,49.29,.24,.58);
// The plate is picked out in gold. Bridge caps and dampers follow the treble break.
for(let j=0;j<66;j++){
 const k=j/65,px=-24.8+49.3*k,end=-(14.+41*Math.pow(1-k,1.15)),xx=px*.91-2.4*Math.sin(k*pi);
 let cap=box(harp,brass,xx,4.14,end+.11,1.34,.39,.87,.05,1);cap.rotation.y=-.78;
 if(j%3===0)cyl(harp,gold,xx,4.43,end-.19,.17,.178,.22,12);
}
for(let k=0;k<17;k++) {
 const xx=-23.4+2.91*k;
 cyl(harp,gold,xx,4.996,-3.62,.142,.176,.12,10);
}
rod(harp,brass,[-21,4.31,-53.1],[-9.1,4.31,-53.2],.54);
rod(harp,brass,[-9.1,4.31,-53.2],[1.16,4.31,-44.6],.54);
for(let k=0;k<3;k++){
 const x=-14.15+k*6.01,z=-54.11+k*5.68;
 ring(harp,gold,x,4.177,z,2.018,.156,36);
 cyl(harp,softBlack,x,4.129,z,1.947,1.95,.141,32);
}
bake(harp);
const hinge=group(instrument,-28.5,4.95,-.75);
const lid=group(hinge,28.5,.03,0);
slab(lid,jet,.89,0,1.011,.18);slab(lid,brass,.037,-.156,1.,.047);slab(lid,onyx,.057,-.19,.996,.058);
hinge.rotation.z=.47;
rod(fixed,jet,[20.3,4.1,-17.21],[11.63,25.1,-20.3],.31,.34);
rod(fixed,gold,[20.3,4.1,-17.21],[19.84,5.3,-17.38],.361);
for(let z of [-6,-31,-51])rod(fixed,gold,[-28.59,4.32,z-1.9],[-28.59,4.32,z+1.9],.249);
// Tapered legs and brass ferrules. The shoe of each pedal moves independently.
const floorY=-30.9;
for(let [x,z] of [[-23.68,1.64],[23.68,1.64],[-12.3,-53.55]]){
 let block=group(fixed,x,0,z);
 box(block,jet,0,-4.1,0,5,1.82,5,.39);
 box(block,gold,0,-5.01,0,4.46,.16,4.46,.08);
 let o=cyl(block,wood,0,-16.02,0,2.78,1.26,22,4);o.rotation.y=pi/4;
 for(let [y,r,w,mat] of [[-5.42,2.14,.6,wood],[-5.91,1.99,.14,brass],[-26.55,1.14,.2,gold],[-27.58,1,1.94,brass],[-28.31,1.12,.22,gold],[-28.64,.56,.58,brass]])box(block,mat,0,y,0,2*r,w,2*r,.07);
 for(let j of [-.5,.5])rod(block,gold,[j-.224,-29.83,0],[j+.224,-29.83,0],.97,.97,18);
}
const pedals=[];
for(let sign of [-1,1]){
 box(fixed,jet,sign*3.32,-15.,-3.,.83,23.,1.58,.18);
 rod(fixed,wood,[sign*3.32,-22,-3.6],[sign*9.52,-3.35,-20.9],.29);
 box(fixed,brass,sign*3.32,-24.9,-3.,1.,1.18,1.69,.14)
}
box(fixed,jet,0,-26,-3.1,8.49,2.91,4.5,.42);
box(fixed,gold,0,-27.33,-3.1,8.33,.16,4.45,.07);
for(let x of [-1.92,0,1.92]){
 rod(fixed,gold,[x,-26,-3.63],[x,-3.16,-3.63],.145);
 let pivot=group(instrument,x,-26.7,-2.2);pedals.push(pivot);
 box(pivot,gold,0,0,2.6,.69,.63,5.14,.23);
 box(pivot,gold,0,-.28,5.23,1.12,.71,2.57,.32,3);
}
bake(lid);bake(fixed);
// A separate stage for the engraved badge. Text is drawn locally at startup.
function lettering(text,ratio,font,fill){
 let c=document.createElement('canvas');c.width=1536;c.height=Math.round(1536/ratio);
 let g=c.getContext('2d');g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=fill;
 g.fillText(text,c.width/2,c.height/2);let a=new T.CanvasTexture(c);a.colorSpace=T.SRGBColorSpace;a.anisotropy=4;return a;
}
const badge=new T.MeshBasicMaterial({map:lettering('U  N  D  E  R  T  O  W',10,'118px Georgia','#f1cea0'),transparent:true,depthWrite:false});
plane(instrument,badge,0,1.874,-.569,6.45,.645);
box(instrument,wood,0,1.576,-1.432,53.95,1.93,1.684,.135,3);
box(instrument,brass,0,2.495,-.656,53.55,.034,.06,.016);
for(let x of [-16,16])box(instrument,gold,x,1.84,-.589,21.,.015,.035);

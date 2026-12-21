const architecture=group(room),ringMat=metal(0x244463,.26,.67);
const thread=lit(0x4ea8e7,1.1),torch=lit(0xffba6a,2.99),glint=lit(0xace7ff,3.1),deepMat=metal(0x080f1b,.25,.51);
const cZ=-27.4;
const foot=makeTarget(1024,512,true),floorCam=new T.PerspectiveCamera();
const floorMat=fx(`
uniform sampler2D reflection;
uniform mat4 waterMatrix;
void main(){
 vec4 r=waterMatrix*vec4(vPos,1.);
 vec2 st=.5+.5*r.xy/r.w;
 vec2 p=vPos.xz-vec2(0.,-27.4);
 float d=length(p);
 float grain=fn(vec2(p.x*4.,p.y*12.));
 float h=fn(vec2(p.x*1.8,p.y*10.+clock*.71));
 float distort=step(57.55,d);
 st+=vec2(grain-.5,h-.5)*(.00062+distort*.005);
 vec3 reflectionLight=vec3(0.);
 for(int j=-2;j<=2;j++){
  reflectionLight+=texture2D(reflection,st+vec2(0.,float(j)*.0017)).rgb;
 }
 float ao=1.-.91*ga((d-18.)*.042);
 vec3 c=vec3(.008,.019,.038)*(.64+.41*grain)*ao;
 c+=vec3(.01,.036,.066)*ga((d-54.)*.081);
 c+=reflectionLight*(.072+distort*.024)*(.8+grain*.39);
 c+=vec3(.03,.23,.46)*ga((d-57.4)*.14)*(.21+energy*.45)*h;
 for(int i=0;i<3;i++){
   vec2 leg=(i==2?vec2(-12.3,-53.55):vec2(i==0?-23.68:23.68,1.64));
   c*=1.-.94*ga(length(leg-vPos.xz)*.29);
 }
 gl_FragColor=vec4(c,1.);
}`,{reflection:{value:foot.texture},waterMatrix:{value:new T.Matrix4()}});
const floor=plane(S,floorMat,0,floorY,cZ,460,460);floor.rotation.x=-pi/2;
for(let r of [54.2,54.5,57.5,57.8,63.4,99.,99.4])ring(architecture,r===57.5||r===99?thread:brass,0,floorY+.021,cZ,r,r>57?.093:.047);
for(let i=0;i<72;i++){
 let a=tau*i/72,x=Math.sin(a),z=Math.cos(a);
 let col=group(architecture,x*131,floorY,cZ+z*131);col.rotation.y=a;
 let high=80+17*Math.cos(5*a);
 box(col,deepMat,0,65,1,10.7,130,6);
 for(let j=-2;j<=2;j++){
  let rise=high-5*Math.abs(j)+2.3*Math.sin(32*a+j);
  box(col,ringMat,j*1.94,rise*.5,-3.2,1.4,rise,3.25);
  box(col,j===0?brass:wood,j*1.94-.52,rise*.5,-4.98,.11,rise,.19);
  if(j===0||i%3===0&&j%2===0)box(col,i%4?thread:torch,j*1.94,rise*.46,-5.04,.091,rise*.73,.1)
 }
 box(col,torch,0,2.1,-6.,.26,2.96,.46);
 if(i%3===0){
  rod(col,ringMat,[0,5,-7],[0,91,-9],.48);
  rod(col,brass,[0,91,-9],[0,137,-73],.39);
  box(col,glint,0,66,-9.63,.26,9.34,.24);
 }
}
for(let r of [54,60,65,86,102])ring(architecture,r===54?glint:brass,0,108-(r-54)*.62,cZ,r,.216);
for(let y of [-24.,-23.8,-8.5,52.,54.,55.,71.])ring(architecture,y===-23.8||y===54?thread:brass,0,y,cZ,124,.17);
bake(architecture);
architecture.scale.set(1.57,1.37,1.57);architecture.position.set(0,-floorY*.37,-cZ*.57);
// Pools of light inside the concert hall. A transparent radial falloff keeps the shaft edges soft.
const hazeMat=fx(`
 void main(){
  float h=vUv.y,u=abs(vUv.x-.5)*2.;
  float radial=ga(u*2.51)*(.67+.33*ga(u*8.));
  float fade=smoothstep(.0,.24,h)*(1.-smoothstep(.79,1.,h));
  float ray=radial*fade*(.19+h*h*1.1);
  gl_FragColor=vec4(vec3(.05,.265,.62)*ray*(.49+energy*.31),1.);
 }`,{},{blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,depthWrite:false});
for(let i=0;i<15;i++){
 let a=i*tau/15,r=124;
 let tower=group(room,r*Math.sin(a),27,cZ+r*Math.cos(a));
 tower.rotation.y=a;
 let mist=plane(tower,hazeMat,0,3,0,48,152);
 mist.rotation.x=.69;
 let geo=mist.geometry;
 const v=geo.attributes.position;
 for(let k=0;k<v.count;k++)if(v.getY(k)>0)v.setX(k,v.getX(k)*.22);
}

const fiberGeo=new T.BufferGeometry();
let ft=[],fa=[];
for(let i=0;i<176;i++){
 let a=tau*(i+.5)/176,s=Math.sin(a),c=Math.cos(a);
 let path=h=>{
  let r=58+86*sm(h*2.6)+36*h;
  return [s*r,floorY+.12+112*Math.pow(h,2.15),c*r+cZ];
 };
 for(let k=0;k<48;k++){
  ft.push(...path(k/48),...path((k+1)/48));
  fa.push(i%88/87,k/48,i%88/87,(k+1)/48)
 }
}
fiberGeo.setAttribute('position',new T.Float32BufferAttribute(ft,3));fiberGeo.setAttribute('uv',new T.Float32BufferAttribute(fa,2));
const fiberMat=fx(`
 void main(){
  float k=vUv.x,h=vUv.y;
  vec3 l=lights((k-.5)*52.);
  float bright=ga((fract(.34*clock+12.6*k)-h)*13.)+.3;
  float v=bright*(.023+energy*.95+l.x+l.y);
  vec3 c=mix(vec3(.026,.33,1.),vec3(.22,.93,1.),k);
  gl_FragColor=vec4(c*v*(1.-smoothstep(.62,1.,h)),1.);
 }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false});
const strands=new T.LineSegments(fiberGeo,fiberMat);strands.renderOrder=-6;room.add(strands);
function floorReflect(){
 floor.visible=false;
 floorCam.copy(cam);
 const p=cam.position,d=cam.getWorldDirection(new V());
 floorCam.position.set(p.x,2*floorY-p.y,p.z);floorCam.up.set(0,-1,0);
 floorCam.lookAt(floorCam.position.clone().add(new V(d.x,-d.y,d.z)));floorCam.updateMatrixWorld();
 floorMat.uniforms.waterMatrix.value.multiplyMatrices(floorCam.projectionMatrix,floorCam.matrixWorldInverse);
 render.setRenderTarget(foot);render.render(S,floorCam);floor.visible=true;
}

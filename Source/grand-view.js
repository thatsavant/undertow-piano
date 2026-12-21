const hdr=makeTarget(16,16,true,2),mips=Array.from({length:5},()=>makeTarget(4,4,false));
// Sample the resolved depth buffer to focus on the playing surface during dolly shots.
hdr.depthTexture=new T.DepthTexture(16,16,T.UnsignedIntType);
const outScene=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
const postVert='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function post(fragment,uniforms){return new T.ShaderMaterial({vertexShader:postVert,fragmentShader:'varying vec2 vUv;'+fragment,depthTest:false,depthWrite:false,uniforms})}
const soften=post(`
uniform sampler2D img;
uniform vec2 texel;
uniform float start;
void main(){
 vec3 c=vec3(0.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec3 v=texture2D(img,vUv+vec2(float(i),float(j))*texel).rgb;
  c+=min(v,vec3(10.))*(i==0?2.:1.)*(j==0?2.:1.);
 }
 c*=.0625;
 c*=mix(1.,smoothstep(.28,1.52,max(c.g,c.b))*(.17+.83*clamp(1.4*c.b-c.r,0.,1.)),start);
 gl_FragColor=vec4(c,1.);
}`,{img:{value:null},texel:{value:new T.Vector2()},start:{value:0}});
const finish=post(`
uniform sampler2D img,b0,b1,b2,b3,b4,sceneDepth;
uniform vec3 optics;
uniform vec2 texel;
uniform float focus,wide;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 film(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 a=vUv-.5,d=a*dot(a,a);
 vec2 p=vUv;
 vec2 shift=d*texel*(2.19+focus*5.);
 vec3 c=vec3(texture2D(img,p+shift).r,texture2D(img,p).g,texture2D(img,p-shift).b);
 if(optics.z>.001){
  float d=texture2D(sceneDepth,p).r;
  float z=optics.x/(1.-d*(1.-optics.x/670.));
  float blur=clamp(abs(1.-optics.y/z)-.086,0.,1.);
  float radius=optics.z*blur;
  if(radius>.34){
   vec3 outOfFocus=c;
   for(int j=0;j<14;j++){
    float a=float(j)*2.39996;
    vec2 q=vec2(cos(a),sin(a))*sqrt((float(j)+.5)/14.);
    outOfFocus+=texture2D(img,p+q*radius*texel).rgb;
   }
   c=mix(c,outOfFocus/15.,smoothstep(.34,1.41,radius));
  }
 }
 vec3 haze=texture2D(b0,p).rgb*.087+texture2D(b1,p).rgb*.132+texture2D(b2,p).rgb*.179+texture2D(b3,p).rgb*.281+texture2D(b4,p).rgb*.37;
 c+=haze*(1.04+.37*wide);
 c*=1.-.88*dot(a,a);
 c*=.97+wide*.32;
 vec3 outCol=pow(film(max(vec3(0.),c)),vec3(.45455));
 outCol+=.012*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(outCol,1.);
}`,{sceneDepth:{value:hdr.depthTexture},optics:{value:new T.Vector3()},img:{value:hdr.texture},texel:{value:new T.Vector2()},focus:uniforms.focus,wide:uniforms.wide,...Object.fromEntries(mips.map((m,i)=>['b'+i,{value:m.texture}]))});
const postQuad=plane(outScene,soften,0,0,0,2,2);postQuad.frustumCulled=false;
function frame(){
 render.info.reset();
 uniforms.clock.value=t;uniforms.focus.value=macro;uniforms.wide.value=wide;
 water();
 reflectKeys();
 if(wide>.004)floorReflect();
 floor.visible=wide>.006;
 render.setRenderTarget(hdr);render.render(S,cam);
 let tex=hdr;postQuad.material=soften;
 for(let i=0;i<mips.length;i++){
  let m=mips[i],u=soften.uniforms;u.img.value=tex.texture;
  u.texel.value.set(1.03/tex.width,1.03/tex.height);u.start.value=i?0:1;
  render.setRenderTarget(m);render.render(outScene,screenCam);tex=m;
 }
 postQuad.material=finish;render.setRenderTarget(null);render.render(outScene,screenCam);
}
function resize(){
 const w=innerWidth,h=innerHeight;
 aspect=w/h;small=w<735||aspect<1.09;
 DPR=Math.min(devicePixelRatio*(small?1:1.13),Math.sqrt(3456000/(w*h)),2);
 W=Math.floor(w*DPR/2)*2;H=Math.floor(h*DPR/2)*2;
 render.setSize(W,H,false);hdr.setSize(W,H);
 for(let [i,m] of mips.entries())m.setSize(Math.ceil(W/(2<<i)),Math.ceil(H/(2<<i)));
 material.uniforms.res.value=H;finish.uniforms.texel.value.set(1/W,1/H);cam.aspect=aspect;
}
addEventListener('resize',resize);resize();
let orbitYaw=.7,orbitElevation=.37,orbitDist=122;
function camera(){
 const pos=songTime;
 let a=mode?pose:'Keys';
 const glass=mode&&list[current]?.signature;
 let fl=0,grand=0,look=0;
 const turn=Math.floor(pos/31.5);
 const centerNote=()=>{
  let sum=0,w=0,sc=list[current].score;
  for(let i=binary(sc,pos-1.95);i<sc.length&&sc[i][0]<pos+1.95;i++){
   let [at,m,d,v]=sc[i],x=notes[m].x;
   let wg=Math.pow(1-Math.pow((at-pos)/1.95,2),3)*v*v;
   sum+=x*wg;w+=wg
  }
  return clamp(-18,18,sum/(w+.21));
 };
 let period=pos%31.5;
 if(a==='Director'||a==='Close-up'){
  if(glass)fl=1-sm((pos-3.04)/1.8);
  else fl=.54*(1-sm((pos-2.56)/3.35));
  if(a==='Close-up')fl=1;
  if(a==='Close-up'&&!glass||a==='Close-up'&&pos>3.5)look=1;
  if(!glass&&a==='Director'){
    const cycleShot=sm((period-4.5)/2.72)*(1-sm((period-8.7)/2.6));
    let opening=1.-sm((pos-.45)/2.14);
    look=Math.max(cycleShot,opening);fl=Math.max(fl,.74*cycleShot,.97*opening);
  }
  if(a==='Director'){
   const cycle=glass?pos:period;
   grand=sm((cycle-11.3)/5.21)*(1-sm((cycle-23.28)/4.1));
  }
 }
 if(a==='Grand'||a==='Orbit')grand=1;
 let hero=a==='Director'?bursts.find(e=>e.origin==='auto'&&(glass?e.kind==='up'&&e.m===62:e.kind==='lens')):null;
 let phase=hero?(now-hero.on)*rate:0;
 let m=hero?sm((phase-.235)/.83)*(1-sm((phase-1.47)/1.06)):0;
 macro=m;
 wide=grand;
 let x=0;
 if(small&&!mode)x=clamp(-19,19,notes[clamp(21,108,(oct+1)*12+6)].x);
 let first=list[current]?.score[0]?.[1]||60;
 if(fl>0)x=fl*(glass?1.72:clamp(-12,12,notes[first].x*.72));
 let direct=(a==='Director'||a==='Close-up');
 if(look)x=mix(x,centerNote(),look);
 let height=small?(mode?Math.max(37.,(a==='Keys'?58.6:41.)/aspect):Math.max(34.,16/aspect)):Math.max(33.34,58.6/aspect);
 let dist=61.55;
 let el=mix(.562,.38,fl);
 let yaw=direct?Math.sin(pos*.23)*.092*(1-fl):0;
 yaw+=look*(turn%2?.4:-.42);
 if(look)el=mix(el,.49+.113*Math.sin(.42*pos),look);
 let minSpan=mix(small?18.:24.1,small?17.:13.6,look);
 const fov=Math.atan(height/(2*dist))*360/pi;
 let target=new V(x,mix(9.04,6.01,fl)-look*3.84,-1.61+look*3.52);
 let viewDistance=dist*mix(1,minSpan/height,fl);
 let eye=new V(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)).multiplyScalar(viewDistance).add(target);
 let lens=fov;
 if(grand>0){
  let alpha=a==='Orbit'?orbitYaw:(a==='Grand'?.38+.78*Math.sin((pos+t*.18)*.134):(turn%2?1:-1)*(1.25-.128*(period-11.)));
  let up=a==='Orbit'?orbitElevation:a==='Grand'?.39:.398+.246*Math.sin(period*.51);
  let rad=a==='Orbit'?orbitDist:137;
  let dest=new V(0,-1.9,-21.3);
  let from=new V(Math.sin(alpha)*Math.cos(up),Math.sin(up),Math.cos(alpha)*Math.cos(up)).multiplyScalar(rad).add(dest);
  target.lerp(dest,grand);eye.lerp(from,grand);
  lens=mix(lens,small?Math.max(39,Math.min(94,44/aspect)):40.6,grand);
 }
 lensX=0;
 if(hero&&m>0){
  let h=head(hero,now-hero.on),point=new V(h.x,h.y,h.z);
  let gap=h.r/Math.tan(fov*pi/360)*Math.max(1.04,.92/aspect);
  const ratio=clamp(.001,.96,gap/eye.distanceTo(target));
  const travel=(1-Math.pow(ratio,m))/(1-ratio);
  target.lerp(point,travel);
  let near=new V(h.x+.046*Math.sin(5.*pos),h.y+.174,h.z+gap);
  eye.lerp(near,travel);
  lensX=clamp(-17,17,h.x+2.4)*m;
 }
 cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(target);cam.fov=lens;
 cam.near=macro>.1?.045:.18;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 finish.uniforms.optics.value.set(cam.near,cam.position.distanceTo(target),(8.72*look+3.07*wide)*(1.-macro)*(H/1080));
}

const tank=group(world),mirrorKeys=makeTarget(1024,512),glassCam=new T.PerspectiveCamera(39,2,.1,100);
const realKeys=mirrorKeys.texture;
const waterZ=-1.95, bottom=2.54, top=24.16, fluidH=top-bottom;
let lensX=0;
function reflectKeys(){
 const aim=new V(lensX,.28,3.02);
 glassCam.position.set(lensX,mix(16.5,7.9,macro),mix(41.2,11.4,macro));
 glassCam.fov=35+4*macro;glassCam.lookAt(aim);glassCam.updateProjectionMatrix();
 tank.visible=false;room.visible=false;floor.visible=false;hinge.visible=false;harp.visible=false;
 render.setRenderTarget(mirrorKeys);render.render(S,glassCam);
 tank.visible=true;room.visible=true;floor.visible=true;hinge.visible=true;harp.visible=true;
}
const aqua=fx(`
uniform sampler2D keys;
void main(){
 vec2 uv=vUv;
 float x=vPos.x;
 float v=uv.y;
 float q=(uv.x-.5)*1.78;
 float time=clock*.205;
 float w=fn(vec2(q*6.-time,v*8.+time));
 float f=fn(vec2(q*4.+time*.5,v*5.+time*.4));
 float z=1.-v;
 float top=.058+.004*sin(q*8.+clock*.37)+.015*(fn(vec2(q*14.,time))-.5);
 float h=z-top;
 float cone=q/(.49+z*.91);
 float rays=fn(vec2(cone*15.+1.6+time,.3*time+z*.94));
 float streak=pow(ns(vec2(cone*76.+time*1.1,2.+z*.86+time*.18)),2.);
 float volume=ga(cone*1.71)*ga((z-.1)*1.86);
 vec3 c=vec3(.00049,.0012,.00349);
 c+=vec3(.001,.011,.041)*ga(q*1.75)*(.47+f*.7);
 c+=vec3(.004,.13,.33)*(pow(rays,3.)*1.88+.066*streak+.044)*volume;
 c+=vec3(.002,.081,.27)*ga(q*3.)*ga(h*7.3)*(.64+.54*w);
 vec2 surf=vec2(q*14.,(z-top)*83.);
 float s=fn(surf*.73+vec2(-time,time*1.4));
 float detail=fn(vec2(surf.x*1.32+time+.84*s,surf.y*1.75-2.8*s+time*1.4));
 float curl=abs(s-.53+detail*.19-.09);
 float ridge=ga(curl*41.)*.56+ga(curl*120.)*.51;
 float glimmer=(.11+pow(detail,2.)*2.5)*(.33+1.4*s);
 float sun=ga(q*2.13)*ga((h+.015)*14.);
 c+=(vec3(.024,.34,.61)*ridge*glimmer+vec3(.041,.24,.45)*pow(s,4.)*3.)*sun;
 c+=vec3(.14,.64,.91)*ga((h+.005*detail)*420.)*ga(q*1.5)*s*s;
 c*=mix(.15,1.,smoothstep(-.048,.025,h));
 vec3 l=lights(x);
 c+=vec3(.002,.31,.85)*l.g*ga(v*5.4)*(.38+.73*f);
 c+=vec3(.064,.8,1.9)*l.r*ga(v*17.);
 c+=vec3(1.,1.83,2.1)*l.r*l.r*ga(v*37.);
 c+=vec3(.019,.41,.68)*l.g*ga(h*21.)*(.19+.77*s);
 c+=vec3(.003,.012,.029)*ga(v*4.);
 float dist=abs(q);
 c+=vec3(.02,.14,.28)*ga((dist-.868)*289.)*(.34+.8*w);
 float rx=(uv.x-.5)/(1.-.27*v)+.5+.005*v*(ns(vec2(x*4.,v*34.+time))-.5);
 vec3 mirror=texture2D(keys,vec2(rx,.695-v*1.56)).rgb;
 c+=mirror*vec3(.013,.041,.078)*ga(v*6.)*smoothstep(0.,.054,v)*(1.-focus);
 if(energy>.001){
  float bow=.23*v+.56*smoothstep(0.,1.,v);
  float ax=x/(1.+bow)+.124*sin(v*6.28+clock+q*10.)*v;
  float k=floor(ax),mid=fract(ax)-.5;
  float seed=fract(sin(k*4.16)*17431.26);
  float width=.031+abs(q)*.014;
  float strand=ga(mid/width)+.084*ga(mid*7.);
  vec3 led=lights(ax);
  float wave=ga((v-.5-.4*sin(1.73*clock+seed*6.28))*10.);
  vec3 shine=vec3(.021,.33,.58)*(.144+seed*wave*.65)+vec3(.079,.52,.87)*(led.r*.76+led.g*.31);
  float fade=smoothstep(.012,.25,v)*(1.-smoothstep(.79,.977,v));
  c+=shine*energy*strand*fade;
  c+=vec3(.045,.239,.51)*energy*ga(mid/.058)*wave*wave*fade;
 }
 c*=.87+.33*energy;
 gl_FragColor=vec4(c,1.);
}`,{keys:{value:realKeys}},{side:T.DoubleSide});
const wall=plane(tank,aqua,0,bottom+fluidH*.5,waterZ,53.6,fluidH);
const framing=group(tank);
const strip=lit(0x487e9c,.45);
for(let sign of [-1,1]){
 box(framing,ringMat,sign*26.91,(bottom+top)/2,-1.93,.164,fluidH+.13,.62,.072);
 box(framing,strip,sign*26.79,(bottom+top)/2,-1.52,.034,fluidH,.09);
 box(framing,brass,sign*26.91,bottom+.26,-1.75,.28,.56,.92,.074);
}
box(framing,ringMat,0,top,-1.94,53.98,.1,.98,.04);
box(framing,strip,0,top+.06,-1.89,53.86,.023,.056);
box(framing,strip,0,top-.09,-1.6,53.86,.025,.05);
bake(framing);
const inst=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
inst.setIndex(quad.index);inst.setAttribute('position',quad.getAttribute('position'));
const MAX=44000,points=new Float32Array(MAX*4),styles=new Float32Array(MAX*4);
const pAttr=new T.InstancedBufferAttribute(points,4).setUsage(T.DynamicDrawUsage),sAttr=new T.InstancedBufferAttribute(styles,4).setUsage(T.DynamicDrawUsage);
inst.setAttribute('dot',pAttr);inst.setAttribute('style',sAttr);
const material=new T.ShaderMaterial({uniforms:{...uniforms,keys:{value:realKeys},res:{value:720}},
transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
vertexShader:`
attribute vec4 dot;
attribute vec4 style;
uniform float res;
varying vec2 coord;varying vec4 fx;varying float radius;
void main(){
 coord=position.xy*1.06;fx=style;
 vec4 center=modelViewMatrix*vec4(dot.xyz,1.);
 float sz=max(dot.w,1.72*max(0.,-center.z)/res/projectionMatrix[1][1]);
 radius=sz*res*projectionMatrix[1][1]/max(.02,-2.*center.z);
 center.xy+=coord*sz*vec2(1.,style.w);
 gl_Position=projectionMatrix*center;
 if(style.y<.5)gl_Position.z-=min(.023,.38*sz/max(1.,-center.z));
}
`,fragmentShader:`
varying vec2 coord;varying vec4 fx;varying float radius;
uniform sampler2D keys;uniform float clock,focus;
float ga(float x){return exp2(-x*x);}
void main(){
 vec2 p=coord;
 float r=length(p),a=fx.x,s=fx.y,q=fx.z;
 vec3 electric=vec3(.009,.39,1.12),pearl=vec3(.46,.97,1.39);
 if(s<.5){
  gl_FragColor=vec4(electric*a*pow(max(0.,1.-r),2.41)*(1.-focus*.71),0.);
 }else if(s<1.5){
  gl_FragColor=vec4(pearl*a*(.13*ga(r*1.45)+.2*(1.-smoothstep(.77,1.,r))+.3*ga((r-.79)*8.)),0.);
 }else if(s<2.5){
  gl_FragColor=vec4((pearl*ga(r*2.5)+electric*ga(r*1.63)*.45)*a,0.);
 }else{
  float aa=min(.37,.81/radius);
  float mask=1.-smoothstep(1.-aa,1.+aa,r);
  if(mask<.001)discard;
  float z=sqrt(max(0.,1.-r*r));
  float phi=atan(p.y,p.x);
  float f=pow(1.-z,2.8);
  float dn=smoothstep(-.6,.9,-p.y);
  float rim=ga((r-.887)/(aa+.048)),fres=ga((r-.967)/(aa+.022));
  float glint=ga((phi-.92)*3.3)+ga((phi-2.23)*5.3)+ga((phi+1.18)*3.5);
  vec3 c=electric*(.008+.025*dn+.07*f);
  c+=pearl*rim*(.037+.42*glint+.22*dn);
  c+=electric*(.32+glint*.94)*fres;
  c+=electric*(.62*ga((r-.73)*9.)+.05)*dn*dn;
  c+=pearl*2.1*ga(length((p-vec2(-.35,.61))*vec2(5.,9.)));
  c+=pearl*ga(length((p-vec2(-.54,.42))*vec2(15.,10.)));
  c+=vec3(.19,.66,1.)*ga(length((p-vec2(.55,-.58))*vec2(5.,6.)));
  if(s>3.5){
   vec2 uv=p*(1.+r*r*.59);
   float h=-uv.y+.204*uv.x*uv.x+.04*sin(q+clock*.83)+uv.x*mix(.116*sin(q*5.+clock*.45),.36+.11*sin(clock*5.),focus);
   vec2 samplePos=vec2(.5-uv.x*.358,.584+h*.79);
   float vig=1.-smoothstep(.72,.88,r);
   vec3 img=vec3(texture2D(keys,samplePos+vec2(.002,0.)).r,texture2D(keys,samplePos).g,texture2D(keys,samplePos-vec2(.002,0.)).b);
   c+=img*vec3(.42,.79,1.22)*vig*smoothstep(-.32,-.15,h)*(1.-smoothstep(.26,.5,h));
   c+=electric*.49*ga((h-.48)*14.);
   c+=vec3(.61,.92,1.)*ga((h+.56)*13.)*ga((uv.x+.23)*1.95)*.46;
   c+=electric*.119*ga((h+.37)*7.);
   c+=pearl*(ga((phi+2.46)*11.)+ga((phi-.63)*8.))*ga((r-.79)*25.);
   c+=vec3(.93,1.,1.)*ga((phi+1.36)*8.)*ga((r-.94)*20.);
   c+=vec3(.2,.59,.86)*ga((phi-1.83)*2.)*ga((r-.81)*31.);
   c+=vec3(.4,.81,1.)*ga((r-.69)*42.)*ga((phi-1.7)*6.4);
  }
  gl_FragColor=vec4(c*mask*a,mask*min(1.,a)*(s>3.5?.967:.66));
 }
}`});
const beads=new T.Mesh(inst,material);beads.frustumCulled=false;beads.renderOrder=4;tank.add(beads);
const seq=Array.from({length:384},()=>Array.from({length:7},rnd));
const dirt=Array.from({length:1690},()=>Array.from({length:5},rnd));
let count=0;
function dot(x,y,z,r,a,kind=0,q=0,ratio=1){
 if(count>=MAX||a<.0005||r<=0)return;
 let i=count++*4;
 points[i]=x;points[i+1]=y;points[i+2]=z;points[i+3]=r;
 styles[i]=a;styles[i+1]=kind;styles[i+2]=q;styles[i+3]=ratio;
}
function lamp(x,v,press){
 const c=1024+x*32;
 for(let j=Math.max(0,Math.floor(c-142));j<Math.min(2048,c+142);j++){
  const d=sq((j-c)/32),i=j*4;
  lightBytes[i]=Math.min(255,lightBytes[i]+Math.round(254*v*Math.exp(-d*2.72)));
  lightBytes[i+1]=Math.min(255,lightBytes[i+1]+Math.round(165*v*Math.exp(-d*.329)));
  lightBytes[i+2]=Math.min(255,lightBytes[i+2]+Math.round(248*press*Math.exp(-d*4.42)));
 }
}
function head(e,age){
 const x=notes[e.m].x;
 let drift=(e.back?Math.max(0,Math.min(age,e.back-e.on-age)):age)*(e.origin==='auto'?rate:1);
 let rise=(.091+.757*(1-Math.exp(-drift*.93)))*sm(drift/.205);
 if(e.turn!=null&&e.turn<now)rise=(.091+.757*(1-Math.exp(-(e.turn-e.on)*.93)))*(1-Math.pow(sat((now-e.turn)/(e.back-e.turn)),2.51));
 let q=e.q;
 return {x:x+.31*Math.sin(drift*4.13+q)*sm(rise*4.),y:bottom+rise*fluidH,z:-.915,r:(.397+.385*e.v)*sm((e.turn!=null&&e.turn<now?e.back-now:drift)/.107),rise}
}
function jets(e){
 const {on,off,m,v,q,kind}=e;
 const age=now-on,key=notes[m],x=key.x;
 if(age<0||e.back&&now>=e.back)return;
 const memory=kind==='up',back=kind==='down',demo=kind==='idle',held=now<off;
 let p=demo?0:sm(age/.043)*(1-sm((now-off)/.131));
 key.press=Math.max(key.press,p);
 const b=demo?(.28+.22*v+.07*Math.sin(t+m)):Math.min(1,.27+v)*(.755*Math.exp(-age*2.6)+.402*Math.exp(-Math.max(0,now-off)*3.61));
 if(b>.002||p>.001){
  lamp(x,b,p);
  dot(x,bottom+.11,-1.19,3.14,b*.52,0,0,.48);
  dot(x,bottom+.065,-1.13,1.24,b*3.13,0,0,.22);
  dot(x,bottom+.082,-1.02,.51,b*3.1,2,0,.26);
  dot(x,.397,.3,1.94,b*.24,0,0,.51);
 }
 const life=age*(e.origin==='auto'?rate:1);
 if(!memory&&!demo&&life>3.09)return;
 const lens=kind==='lens';
 let hero=memory||demo||e.hero||lens;
 let h=hero?head(e,age):{x,y:bottom+life*7.19,rise:life*.341};
 let alpha=(lens?1-sm((life-2.25)/.78):hero?1:1-sm((life-1.57)/1.53))*Math.min(1.14,.36+v*1.17);
 let nx=demo?227:hero?181:back?88:139;
 if(h.y<top)dot(h.x,h.y,-.34,hero?3.6:2.36,.16*alpha,0,0,1.05);
 for(let i=0;i<nx;i++){
  let [a,b,c,d,f,g,j]=seq[(i+Math.floor(q*31))%seq.length];
  let frac=hero?h.rise*(.022+.968*(i<nx*.54?a**.39:a)):Math.max(0,life-Math.min(1.04,(off-on)*(e.origin==='auto'?rate:1))*a*.68-.14*a)*(.325+.149*b)*(.89+(m-21)/420);
  if(back)frac*=.66;
  if(frac<.002||frac>.96)continue;
  let wiggle=Math.sin(17*frac+q+t*.84);
  let X=x+(c+d-1)*(.32+1.08*frac)+Math.sin(16*frac+q+f*3+t*.84)*(.066+frac*.55)+wiggle*(.084+frac*.22);
  let r=(.026+.164*g**4)*(.72+.47*f)*(1.14-(m-21)/311);
  let Y=bottom+frac*fluidH,Z=-1.69+.68*j;
  let l=(.26+.62*f)*alpha*sm((.966-frac)*9.)*sm(frac*46);
  if(i%5===0)dot(X,Y,Z,r*6.11,l*.36,0);
  dot(X,Y,Z,r,l,r<.051?2:3,q,.89+c*.235);
 }
 if(hero&&h.r>.02){
  let radius=h.r*(e.size||1)*(lens?alpha:1);
  dot(h.x,h.y,h.z,radius*4.3,.242,0);
  dot(h.x,h.y,h.z,radius,1,4,q,.985+.016*Math.sin(t*3.+q));
 }else if(back)dot(x,bottom+.118,-1.14,age*6.21,.73*(1-sm(age/.76)),1,q,.112);
}
function water(){
 count=0;lightBytes.fill(0);for(const k of all)k.press=0;
 for(let [a,b,c,d,e] of dirt){
  let x=(a-.5)*53+.31*Math.sin(t*.2+b*21),y=bottom+((b+t*(.007+.011*c))%1)*fluidH;
  let alpha=(.039+.41*d*d)*(.39+.3*Math.sin(t*c+e*106)+.16*e);
  dot(x,y,-1.78+e*.67,.024+.054*c*c,alpha,2);
  if(d>.972){dot(x,y,-1.65,.15+c*.26,alpha*.31,1);dot(x,y,-1.67,.56,alpha*.19,0)}
 }
 let force=0;
 if(!active)for(let [m,a,v,size] of [[40,.45,.53,.51],[48,1.04,.66,.79],[59,1.56,.86,1.14],[65,.89,.74,1.],[72,.48,.61,.73],[81,1.23,.68,.71],[89,.29,.42,.56]]){
  let key=small?clamp(21,108,12*(oct+1)+5+Math.round((m-64)*.47)):m;
  jets({on:now-a-.08*Math.sin(t*.42+m),off:now,m:key,v,size,kind:'idle',q:.52*m});
 }
 for(let e of bursts){
  let age=now-e.on;
  if(age>=0&&age<3.4)force+=e.v*sm(age/.4)*sm((3.4-age)/2.);
  jets(e);
 }
 for(let k of all){
  k.pivot.rotation.x=k.press*(k.blk?.043:.048);
  if(hover===k.m)lamp(k.x,.18,.22);
 }
 pedals[2].rotation.x=sustain?.163:sm((force-2.)/3.5)*.084;
 swell=sm((force-4.61)/6.29);
 uniforms.energy.value=swell;uniforms.init.value=active?0:1;
 lightTex.needsUpdate=true;inst.instanceCount=count;
 for(let a of [pAttr,sAttr]){a.clearUpdateRanges();a.addUpdateRange(0,count*4);a.needsUpdate=true}
}

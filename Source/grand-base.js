import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id),canvas=$('stage');
if(!canvas.getContext('webgl2',{alpha:false,powerPreference:'high-performance',antialias:false})){
 $('fail').hidden=false;canvas.hidden=true;throw Error('WebGL 2 unavailable')
}
const render=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false});
render.outputColorSpace=T.SRGBColorSpace;render.autoClear=true;
render.info.autoReset=false;
const S=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.18,670);
S.background=new T.Color(0x02050b); S.fog=new T.FogExp2(0x04101e,.0042);
const V=T.Vector3,pi=Math.PI,tau=2*pi,sat=n=>Math.min(1,Math.max(0,n)),clamp=(a,b,v)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=n=>sat(n)**2*(3-2*sat(n)),sq=x=>x*x;
let seed=57154;const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const notes=[],white=[],black=[],keyMeshes=[];
for(let m=21;m<=108;m++){
 let blk=[1,3,6,8,10].includes(m%12),j=white.length;
 let n=notes[m]={m,blk,j,x:j-26+(blk?({1:-.092,3:.092,6:-.108,8:0,10:.108})[m%12]:.5),press:0,shine:0};
 if(blk)black[j]=n;else white.push(n);
}
const all=notes.filter(Boolean);
let t=0,W=1,H=1,DPR=1,dt=0,hr=0,aspect=1,zoom=0,wide=0,macro=0,oct=4,mode=0,pose='Director',hover=0,swell=0,film=false,active=false,echo=true,pedalOn=false,playing=false,recording=false,shifted=0;
let songTime=0,current=0,rate=1,beatStart=0,bursts=[],live=new Map(),list=[],timer=0,now=0,baseIndex=0,small=false,labels=false,sustain=false,drive=0,peak=0;
let state={};const uniforms={clock:{value:0},energy:{value:0},focus:{value:0},init:{value:1},wide:{value:0}};
const tex=(w,h,arr,filter=T.LinearFilter,format=T.RGBAFormat,type=T.UnsignedByteType)=>{
 let m=new T.DataTexture(arr,w,h,format,type);m.minFilter=m.magFilter=filter;m.needsUpdate=true;return m;
};
const lightBytes=new Uint8Array(2048*4),lightTex=tex(2048,1,lightBytes);
const noiseTex=tex(256,256,Uint8Array.from({length:256*256},()=>rnd()*256),T.LinearFilter,T.RedFormat);
noiseTex.wrapS=noiseTex.wrapT=T.RepeatWrapping;
uniforms.glow={value:lightTex};uniforms.noiseTex={value:noiseTex};
function group(parent=S,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function mesh(p,g,m,x=0,y=0,z=0){let obj=new T.Mesh(g,m);p.add(obj);obj.position.set(x,y,z);return obj}
const shapes=new Map();
function box(p,m,x,y,z,w,h,l,r=0,segments=2){
 let sig=[w,h,l,r,segments].join();if(!shapes.has(sig))shapes.set(sig,r?new RoundedBoxGeometry(w,h,l,segments,r):new T.BoxGeometry(w,h,l));
 return mesh(p,shapes.get(sig),m,x,y,z)
}
function cyl(p,m,x,y,z,top,bottom,height,count=16){return mesh(p,new T.CylinderGeometry(top,bottom,height,count),m,x,y,z)}
function rod(p,m,a,b,r=.08,rB=r,segments=10){
 const A=new V(...a),B=new V(...b),C=A.clone().lerp(B,.5),dir=B.sub(A);
 let o=cyl(p,m,C.x,C.y,C.z,rB,r,dir.length(),segments);
 o.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());return o;
}
function ring(p,m,x,y,z,r,w=0.05,n=144){
 let o=mesh(p,new T.TorusGeometry(r,w,6,n),m,x,y,z);o.rotation.x=pi/2;return o
}
function bake(g){
 let map=new Map();
 g.updateWorldMatrix(true,true);
 let inv=g.matrixWorld.clone().invert();
 g.traverse(o=>{
 if(!o.isMesh)return;
 let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
 geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
 if(!map.has(o.material))map.set(o.material,[]);
 map.get(o.material).push(geo)
 });
 g.clear();
 for(const [mat,ar] of map){let m=mesh(g,mergeGeometries(ar),mat);for(const a of ar)a.dispose()}
}
const basic=color=>new T.MeshBasicMaterial({color}),lit=(hex,level=1)=>{let a=basic(hex);a.color.multiplyScalar(level);return a};
const metal=(color,roughness=.3,metalness=.65)=>new T.MeshStandardMaterial({color,roughness,metalness});
function studio(){
 let w=768,h=384,dat=new Uint16Array(4*w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let u=i/w,v=j/h,th=(u-.5)*tau,el=(v-.5)*pi;
  let x=Math.cos(th)*Math.cos(el),z=Math.sin(th)*Math.cos(el),y=Math.sin(el);
  let sky=.008+.028*Math.max(y,0);
  let soft=(a,b,r)=>Math.exp(-(sq((x-a)/r)+sq((z-b)/r)));
  let a=y>0?1.9*soft(.18,.34,.45)+8*soft(-.7,.2,.14)+5*soft(.78,.34,.06):0;
  let wbox=14*sm((.063-Math.abs(y-.56))*80)*sm((.52-Math.abs(x+.12))*18)*(z>0);
  let hair=5*Math.exp(-sq((y-.15)/.018))*(.4+.6*Math.cos(5*th)**2);
  let edge=9*Math.exp(-sq((Math.abs(x)-.795)/.024))*sm((y+.06)*15)*sm((.53-y)*42)*Math.max(z+.3,0);
  let gold=(.37+2.1*(Math.cos(th*13.)**22))*Math.exp(-sq((y-.066)/.085));
  let c=sky+a+hair+edge;
  let col=[c*.55+wbox+gold,c*.79+wbox*.94+gold*.54,c+wbox*.87+gold*.25,1];
  for(let k=0;k<4;k++)dat[(j*w+i)*4+k]=T.DataUtils.toHalfFloat(col[k])
 }
 let env=tex(w,h,dat,T.LinearFilter,T.RGBAFormat,T.HalfFloatType);
 env.mapping=T.EquirectangularReflectionMapping;S.environment=env;S.environmentIntensity=.48;
}
studio();
const ambient=new T.HemisphereLight(0xc8e3ff,0x27334d,.47);S.add(ambient);
function direct(x,y,z,color,power){let a=new T.DirectionalLight(color,power);a.position.set(x,y,z);S.add(a);return a}
let keylight=direct(-16,42,19,0xf7f5ed,1.12),rimlight=direct(10,21,-28,0x7abfff,.97);
const wood=metal(0x0d1420,.163,.77),jet=metal(0x04070b,.12,.54),onyx=metal(0x0b1017,.21,.53),gold=metal(0xc8914a,.22,.88),brass=metal(0x8e602f,.31,.69),cord=metal(0xb79c71,.35,.76),ebony=metal(0x090b12,.24,.33),felt=metal(0x711427,.88,0),red=metal(0x70111e,.78,.02),softBlack=metal(0x05070c,.65,.17);
const shaderHeader=`
 uniform float clock,energy,focus,init,wide;
 uniform sampler2D glow,noiseTex;
 float ga(float v){return exp2(-v*v);}
 float sat(float x){return clamp(x,0.,1.);}
 vec3 lights(float x){return texture2D(glow,vec2((x+32.)/64.,.5)).rgb;}
 float ns(vec2 p){return texture2D(noiseTex,p/256.).r;}
 float fn(vec2 p){return .53*ns(p)+.3*ns(2.07*p+17.)+.17*ns(p*4.1+3.);}
`;
function tint(mat,key=0){
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 pWorld;varying vec3 pLocal;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n pWorld=(modelMatrix *vec4(transformed,1.)).xyz;pLocal=position;');
  s.fragmentShader=shaderHeader+'\nvarying vec3 pWorld;varying vec3 pLocal;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=pWorld;
   vec3 l=lights(p.x);
   float z=p.z;
   float n=fn(vec2(p.x*1.72+clock*.58,p.z*2.6+clock*.25));
   float ray=ga((n-.5)*17.);
   vec3 tintBlue=vec3(.014,.49,1.);
   #if KEY_TYPE==1
   float xx=p.x+26.;
   float w=floor(xx),ed=fract(xx);
   float idx=mod(w+5.,7.);
   float dist=10.;
   for(int i=0;i<2;i++){
    float bi=mod(idx+float(i),7.);
    if(bi==0.||bi==3.||w+float(i)<=0.||w+float(i)>=52.)continue;
    float ofs=(bi==1.||bi==4.)?-.1:(bi==2.||bi==6.)?.1:0.;
    dist=min(dist,abs(ed-float(i)-ofs));
   }
   float ao=length(max(vec2(dist-.29,z-4.03),vec2(0.)));
   float a=1.-.66*ga(ao*5.6)-.125*ga(ao*1.67);
   float seam=1.-.33*ga(min(ed,1.-ed)*25.);
   outgoingLight=min(outgoingLight,vec3(.93,.99,1.04))*.91*max(.11,a)*seam*(.36+.64*smoothstep(.01,1.24,z));
   outgoingLight*=.95+.05*ns(vec2(w*23.,8.));
   outgoingLight+=vec3(.014,.23,.34)*ray*l.y*ga(z*.31);
   outgoingLight+=tintBlue*(.32*l.y+.23*l.x)*ga(z*.26);
   outgoingLight=mix(outgoingLight,outgoingLight*vec3(.25,.71,.86)+vec3(.01,.23,.4),l.b*.82);
   outgoingLight*=1.-.62*smoothstep(.1,.37,-p.y);
   #elif KEY_TYPE==2
   outgoingLight=min(outgoingLight,vec3(.29,.37,.48));outgoingLight+=tintBlue*(l.r*.27+l.g*.086+l.b*.68)*(.21+.71*ga(z*.48)+.4*ray);
   outgoingLight*=.67+.33*smoothstep(-.1,.8,z);
   #else
   outgoingLight=min(outgoingLight,vec3(.81,.98,1.17));outgoingLight+=vec3(.015,.35,.69)*(l.x*.32+l.y*.22)*ga(p.y*.28)*ga((z+1.)*.56)*(.36+ray);
   #endif
   #include <opaque_fragment>`);
 };
 mat.defines={KEY_TYPE:key};mat.customProgramCacheKey=()=>'pno-'+key;return mat;
}
const ivory=tint(metal(0xede9de,.245,.06),1);tint(ebony,2);tint(wood);tint(jet);tint(onyx);
const world=group(),instrument=group(world),fixed=group(instrument),room=group(world);
const vert=`varying vec2 vUv;varying vec3 vPos;void main(){vUv=uv;vPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
function fx(fragment,extras={},options={}){return new T.ShaderMaterial({vertexShader:vert,fragmentShader:'varying vec2 vUv;varying vec3 vPos;\n'+shaderHeader+fragment,uniforms:{...uniforms,...extras},...options})}
function plane(p,mat,x,y,z,w,h){return mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z)}
function makeTarget(w,h,depth=true,aa=0){let a=new T.WebGLRenderTarget(w,h,{type:render.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth,samples:aa});return a}

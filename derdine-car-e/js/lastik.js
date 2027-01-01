// Gerçek lastik görünümü: mat kauçuk, kabartma yazılı yanak, oluklu sırt. Modelin kendi lastiğinin üstüne işlenir.
import {THREE,canvasTex} from './world.js';
/* jant yarıçapının lastik yarıçapına oranı, sırt deseni (0 yol, 1 eski yol, 2 arazi, 3 yarış), ölçü yazısı */
const T={rs5:[.803,0,'275/30 ZR20'],rs7:[.845,0,'285/30 ZR21'],a8:[.755,0,'255/45 R19'],e92:[.816,0,'265/40 ZR18'],g80:[.77,0,'285/30 ZR20'],e36:[.738,0,'235/40 ZR17'],stw:[.789,3,'250/650-18'],gtr:[.772,3,'290/650-18'],mus65:[.749,1,'205/70 R14'],mustang65:[.69,1,'195/75 R14'],raptor:[.57,2,'315/70 R17'],ltd:[.62,1,'225/75 R15'],bri:[.62,2,'275/50 R20'],g63:[.84,2,'295/40 R22'],a45:[.77,0,'235/35 R19'],e190:[.756,0,'235/40 ZR17'],e50:[.723,0,'265/35 ZR18'],may:[.785,0,'285/40 R20'],v6:[.753,0,'305/30 R24'],eqc:[.698,0,'255/45 R20'],sl:[.69,1,'6.50-15'],gt3:[.714,3,'325/705-18'],w13:[.77,3,'305/720-18'],cos:[.72,1,'225/45 R16'],uno:[.73,1,'175/60 R13'],spi:[.715,1,'145 R13'],f500:[.66,1,'125 R12'],p301:[.70,0,'195/55 R16'],dogan:[.84,1,'165 R13'],sti:[.752,0,'245/40 R18'],transit:[.69,1,'195/75 R16C']};
const YW=2048,YH=192,yan={};
const yanak=(o,d)=>{const k=o+'|'+(d===3);return yan[k]||=(()=>{const t=canvasTex(YW,YH,(g,w,h)=>{g.fillStyle='#606060';g.fillRect(0,0,w,h);const c=(y,b,v)=>{g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y*h,w,b*h)};
  c(0,.05,150);c(.05,.02,60);c(.09,.012,128);c(.115,.012,128);c(.14,.012,128);c(.86,.02,140);c(.885,.015,70);c(.90,.10,104);
  for(let i=0;i<220;i++){g.fillStyle='rgba(170,170,170,.9)';g.fillRect(i/220*w,h*.93,w/220*.5,h*.06)}
  g.textBaseline='middle';g.textAlign='center';const yz=(s,x,b,v,y=.50)=>{g.fillStyle=`rgb(${v},${v},${v})`;g.font=`800 ${b}px "Saira Condensed",Arial,sans-serif`;g.fillText(s,x*w,h*(1-y))};
  // yazı jant tarafından bakınca düz okunur
  g.save();g.translate(0,h);g.scale(1,-1);g.translate(0,0);for(const x of[.125,.625]){yz('E R T A Ş',x,h*.50,200)}for(const x of[.375,.875]){yz(o,x,h*.34,188,.60);yz(d===3?'RACING SLICK':'RADIAL  TUBELESS',x,h*.16,168,.28)}
  for(const x of[.25,.5,.75,0.002]){yz(d===2?'M+S':'E4 0266',x,h*.15,160,.52)}g.restore();
  g.fillStyle='rgba(170,170,170,.55)';for(const a of[.25,.75])for(let i=0;i<26;i++)g.fillRect((a-.045+i*.0035)*w,h*.18,2,h*.10)});t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t})()};
const sirt={};const disler=d=>sirt[d]||=(()=>{const t=canvasTex(512,256,(g,w,h)=>{     // x: çevre (bir adım), y: genişlik
  g.fillStyle='#b4b4b4';g.fillRect(0,0,w,h);const K='#101010',L=(p,b,c=K)=>{g.strokeStyle=c;g.lineWidth=b;g.beginPath();p.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x*w,y*h));g.stroke()},Y=(y,b)=>{g.fillStyle=K;g.fillRect(0,(y-b/2)*h,w,b*h)};
  if(d===0){for(const y of[.24,.41,.59,.76])Y(y,.045);for(let i=-1;i<9;i++){const x=i/8;L([[x,0],[x+.10,.215]],7);L([[x+.06,1],[x+.16,.785]],7);L([[x,.27],[x+.05,.38]],4);L([[x+.03,.44],[x+.09,.56]],4);L([[x+.05,.62],[x+.10,.73]],4);L([[x+.07,.02],[x+.13,.16]],2.5);L([[x+.12,.98],[x+.19,.84]],2.5)}}
  else if(d===1){for(const y of[.22,.40,.60,.78]){const P=[];for(let i=0;i<=16;i++)P.push([i/16,y+(i%2?.022:-.022)]);L(P,10)}for(let i=0;i<16;i++){const x=i/16;L([[x,0],[x+.03,.14]],5);L([[x,1],[x+.03,.86]],5);L([[x,.27],[x+.02,.35]],2.5);L([[x,.46],[x+.02,.54]],2.5);L([[x,.65],[x+.02,.73]],2.5)}}
  else if(d===2){g.fillStyle='#0c0c0c';g.fillRect(0,0,w,h);g.fillStyle='#c4c4c4';for(let i=0;i<5;i++){const x=i/4;const B=(a)=>{g.beginPath();a.forEach(([p,q],j)=>g[j?'lineTo':'moveTo']((x+p)*w,q*h));g.closePath();g.fill()};B([[0,0],[.15,0],[.17,.22],[.02,.24]]);B([[.10,1],[.25,1],[.23,.78],[.08,.76]]);B([[.03,.29],[.18,.27],[.14,.47],[.05,.47]]);B([[.11,.53],[.20,.53],[.22,.73],[.07,.71]]);B([[.17,.33],[.23,.40],[.20,.50],[.15,.48]])}}
  else{for(let i=0;i<900;i++){g.fillStyle=`rgba(${Math.random()<.5?'70,70,70':'215,215,215'},.25)`;g.fillRect(Math.random()*w,Math.random()*h,8+Math.random()*30,1+Math.random()*2)}}});t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t})();
/* tur: 1 yalnız lastik parçası, 2 jantla tek parça (pürüzünden ayırt edilir) */
export function lastikSar(m,S,tur){const q=T[S.id];if(!q)return m;const o=m.onBeforeCompile,k=Object.hasOwn(m,'customProgramCacheKey')?m.customProgramCacheKey:null,u={lsY:{value:yanak(q[2],q[1])},lsS:{value:disler(q[1])},lsL:{value:new THREE.Vector4(S.r*q[0],S.r,q[1]===2?11:q[1]===3?9:14,q[1])}};
 m.onBeforeCompile=(s,r)=>{o.call(m,s,r);Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oL,nL;').replace('#include <begin_vertex>','#include <begin_vertex>\noL=position;nL=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 oL,nL;uniform sampler2D lsY,lsS;uniform vec4 lsL;
float lsH(vec2 a,float y,vec2 dx,vec2 dy){return y>.5?textureGrad(lsS,a,dx,dy).r:textureGrad(lsY,a,dx,dy).r;}`).replace('#include <lights_physical_fragment>',`{float lr=length(oL.yz);if(lr>lsL.x*1.004${tur===2?'&&vR.x>.55':''}){
 float th=atan(oL.y,oL.z*sign(oL.x))*.15915494+.5,l0=dot(diffuseColor.rgb,vec3(.33));bool sr=abs(nL.x)<.62&&lr>lsL.y*.93;
 vec2 a=sr?vec2(th*lsL.z,clamp(oL.x/${(.24).toFixed(2)}+.5,0.,1.)):vec2(th,clamp((lr-lsL.x)/(lsL.y*.985-lsL.x),0.,1.));float ky=sr?lsL.z:1.;
 vec2 dx=dFdx(a),dy=dFdy(a);dx.x-=ky*floor(dx.x/ky+.5);dy.x-=ky*floor(dy.x/ky+.5);float s=sr?1.:0.;float h=lsH(a,s,dx,dy),hx=lsH(a+dx,s,dx,dy)-h,hy=lsH(a+dy,s,dx,dy)-h;
 vec3 pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition);vec3 R1=cross(pY,normal),R2=cross(normal,pX);float dt=dot(pX,R1);float kb=sr?.0070:.0034;normal=normalize(abs(dt)*normal-sign(dt)*(hx*R1+hy*R2)*kb);
 float n=fract(sin(dot(floor(oL.yz*420.),vec2(12.9,78.2)))*43758.5);vec3 kz=mix(vec3(.030,.0305,.031),vec3(.062,.063,.064),sr?smoothstep(.25,.7,h)*.8:smoothstep(.45,.75,h)*.55);kz*=.88+.24*n;kz=mix(kz,vec3(.115,.100,.082),(sr?.10:.14*smoothstep(.75,1.,a.y)+.05)*(.5+n));if(sr)kz*=mix(.30,1.,smoothstep(.10,.40,h));
 if(l0<${S.id==='rs7'?'9.':'.34'})diffuseColor.rgb=kz;roughnessFactor=sr?.93:mix(.74,.86,smoothstep(.3,.6,h));metalnessFactor=0.;}}
#include <lights_physical_fragment>`)};m.customProgramCacheKey=()=>'las'+tur+(k?k.call(m):'');return m}

// Ön cam ve yan camlar: üstüne düşen su, akan damla, kar tanesi, kenarda biriken kar, buz kristali, çalışan silecek, ayna süsü.
import {THREE,U as UU,canvasTex,clamp,lerp} from './world.js';
import {Su} from './su.js';
const base=new URL('../m/',import.meta.url).href,TL=new THREE.TextureLoader(),V3=THREE.Vector3;
const dk=f=>{const t=TL.load(base+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
/* ortak durum: ph silecek evresi, ac silecek çalışıyor, tp tur süresi, bir kenarda biriken kar, bz buz, isk lambanın rengi, ort ortam ışığı */
export const C={yg:{value:0},kr:{value:0},ph:{value:0},ac:{value:0},tp:{value:1.3},bk:{value:0},bir:{value:0},bz:{value:0},ruz:{value:0},ort:{value:new THREE.Color(.3,.3,.3)},isk:{value:new THREE.Color(0,0,0)},tKz:{value:null},tBz:{value:null},tKup:UU.tKup,kupK:UU.kupK,time:UU.time,pv:{value:new THREE.Vector4(.70,-.08,.30,-.08)},sv:{value:new THREE.Vector4(.15,.985,2.95,2.75)},ters:{value:0},asp:{value:1.9},yb:{value:.9},kap:{value:0},kdis:{value:0},ton:{value:0}};
/* camda biriken kar: silecek kapalıyken ön cam kapanır, silecek çalışınca süpürülür; inen yan camın karı fitilde sıyrılır. dis: dışarıdan görünen cam için [ön, çevre, sol, sağ] */
export const KC={dis:{value:new THREE.Vector4()},tem:[1,1]};
export const karSifirla=k=>{C.kap.value=C.kdis.value=0;C.ton.value=0;KC.tem=[1,1];KC.dis.value.set(0,k?.5:0,k?.5:0,k?.5:0)};
export function karCam(dt,k,ac,v,cam){const h=1-.55*clamp(v/26,0,1);if(ac){C.ton.value+=dt;if(C.ton.value>3.4)C.kap.value=0;C.kdis.value=Math.max(0,C.kdis.value-dt*.03)}else{if(C.ton.value>0&&C.ton.value<3.4&&C.kap.value>0)C.kap.value*=.5;C.ton.value=0;const a=dt*(k>.02?(.010+.026*k)*h:0);C.kap.value=Math.min(1,C.kap.value+a);C.kdis.value=Math.min(1,Math.max(C.kdis.value+a,C.kap.value))}
 for(const i of[0,1]){if(cam[i]>.01)KC.tem[i]=Math.min(KC.tem[i],Math.max(0,1-cam[i]*1.25));else if(k>.02)KC.tem[i]=Math.min(1,KC.tem[i]+dt*.010*k);for(const q of['bir','bz'])yanK[i].uniforms[q].value=C[q].value*KC.tem[i]}
 const b=C.bir.value;KC.dis.value.set(C.kap.value,b,b*KC.tem[0],b*KC.tem[1])}
const yukle=()=>{if(C.tKz.value)return;C.tKz.value=dk('kar2.jpg');C.tBz.value=dk('buz.jpg')};
const FS=`
varying vec2 u;varying vec3 wv,vT;varying float vK;uniform sampler2D tA,tB;uniform vec4 pv,sv;uniform float ters,asp,yb;uniform float kap,kdis,ton,yg,kr,ph,ac,tp,bk,bir,bz,ruz,time,kupK;uniform vec3 ort,isk;uniform vec2 sz;uniform sampler2D tKz,tBz;uniform samplerCube tKup;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
/* sileceğin bu noktadan son geçişinden beri kaç saniye geçti; dis: süpürülen yerin dışına uzaklık (metre) */
vec2 sil(vec2 pq,float tr){vec2 d=(u-pq)*vec2(asp,1.);float a=atan(d.y,d.x);if(tr>.5)a=3.14159265-a;float r=length(d);float dr=max(r-sv.y-.012,sv.x-r),da=max(a-sv.z-.02,sv.z-sv.w-.02-a)*r;float dis=max(dr,da)*sz.y;if(dis>0.)return vec2(99.,dis);
 float k=clamp((sv.z-a)/sv.w,0.,1.),t1=acos(1.-2.*k)/6.2831853,e1=mod(ph-t1,1.),e2=mod(ph-(1.-t1),1.);return vec2(min(e1,e2)*tp+bk,dis);}
vec3 cev(vec3 d,float l){vec3 g=mix(ort*.22,ort*1.5,smoothstep(-.10,.35,d.y));return mix(g,textureCube(tKup,d,l).rgb,kupK);}
void main(){vec3 D=normalize(wv),rt=normalize(cross(D,vec3(0.,1.,0.))),up=cross(rt,D);float gec=99.,dis=9.;
#ifdef ON
 vec2 m=u*sz;float kd=min(min(u.x,1.-u.x)*sz.x,min(u.y,1.-u.y)*sz.y);
#else
 vec2 m=u;float kd=vK;
#endif

#ifdef ON
 {vec2 a=sil(pv.xy,0.),b=sil(pv.zw,ters);gec=min(a.x,b.x);dis=min(a.y,b.y);if(ac<.5)gec=99.;}
#endif
 vec3 c=vec3(0.);float A=0.;
 // silecekten sonra kalan ince su filmi
#ifdef ON
 if(yg>.02&&gec<3.){vec2 d=(u-(distance(u,pv.xy)<distance(u,pv.zw)?pv.xy:pv.zw))*vec2(asp,1.);float r=length(d);float s=h1(vec2(floor(r*260.),3.))*.6+h1(vec2(floor(r*90.),7.))*.6;float f=exp(-gec*3.2)*yg*smoothstep(.35,1.,s);c=cev(normalize(D+up*.10),3.5)*1.1+isk*.05;A=f*.34;}
#endif
 // su: damlalar, damarlar, kayan damla başları (su.js her kare çizer)
 if(yg>.01){
#ifdef ON
  vec2 q=u;
#else
  vec2 q=vec2(u.x/1.28,(u.y-yb)/.56);
#endif
  vec4 a=texture2D(tA,q),b=texture2D(tB,q);vec4 w=b+a*(1.-b.b);float k=smoothstep(.22,.62,w.b);if(k>.01){vec3 e=w.rgb/max(w.b,.01);e.z=.5;vec2 n=(e.xy-.5)*2.;float l=min(length(n),1.);vec3 N=vT*n.x+up*n.y;
   vec3 dr=normalize(D-N*(.85+.55*l));vec3 c1=cev(dr,.4)*(1.04-.10*e.z);c1*=1.-.60*smoothstep(.55,1.,l)*(.70+.30*n.y);c1+=(ort*1.55+isk*.75)*smoothstep(.30,.06,length(n-vec2(-.30,.46)))*.62;c1+=isk*.10*smoothstep(.5,.95,l)*step(0.,-n.y);c=mix(c,c1,k);A=max(A,k*.95);}}
 // cama çarpan kar taneleri: önce tane, sonra erir
 if(kr>.02)for(int L=0;L<2;L++){float fl=float(L),s=L==0?.026:.047;vec2 q=m/s+vec2(fl*9.7,3.3*fl);vec2 id=floor(q),f=fract(q);float r0=h1(id+fl*13.+50.),Tp=1.6+2.4*r0,ep=floor(time/Tp+r0*5.),yas=(time/Tp+r0*5.-ep)*Tp;vec2 rr=h2(id+ep*5.3+fl*3.);if(rr.x>.42*kr||yas>gec)continue;vec2 o=.32+.36*h2(id+ep*1.7);vec2 e=f-o;e+=(h2(floor(m*900.))-.5)*.035;float an=atan(e.y,e.x)+rr.y*6.,r=length(e*vec2(1.,.8+.4*r0))/((.075+.115*rr.y)*(1.+.25*yas));float kol=.72+.14*sin(an*2.+r0*20.)+.12*sin(an*5.+rr.y*30.)+.16*(h1(floor(m*700.))-.5);float a=smoothstep(kol,kol*.30,r)*smoothstep(Tp,Tp*.35,yas)*(.55+.45*h1(floor(m*520.+3.)));if(a<.02)continue;c=mix(c,ort*1.75+isk*.75,a);A=max(A,a*.88);}
 // silecek değmeyen yerde biriken kar ve buz
 if(bir>.01||bz>.01){float kn=min(kd,.6);float en=dis>8.?smoothstep(.13,.0,kd):max(smoothstep(-.012,.085,dis),smoothstep(.030,.0,kd));vec3 kz=texture2D(tKz,m*2.6).rgb,k2=texture2D(tKz,m*7.1+.3).rgb;float yk=kz.z*.62+k2.z*.38;
  vec3 b=texture2D(tBz,m*1.55).rgb,b2=texture2D(tBz,m.yx*3.3+.2).rgb;float bk=smoothstep(.02,1.,en*1.15+.10*(1.-smoothstep(.0,.35,kd)));
  float buz=clamp((b.r*1.5+b2.r*.7)*bk*bk*1.6+bk*bk*bk*.42*(.5+b.g),0.,1.)*bz*min(1.,gec*.8);vec3 bc=(ort*1.55+isk*.5+dot(isk,vec3(.13)))*(.55+.75*b.r+.25*b2.b);c=mix(c,bc,buz*(1.-A*.3));A=max(A,buz*.80);
  float es=1.20-bir*KP,ko=smoothstep(es,es+.16,yk*.62+en*.75);ko*=step(.001,en);vec2 kg=(kz.xy-.5)*1.4+(k2.xy-.5)*.8;float kis=smoothstep(es,es+.45,yk*.62+en*.75);vec3 kc=(ort*(1.10+.55*kg.y)+vec3(dot(isk,vec3(.4)))*.35+isk*(.22+.5*kg.x))*mix(1.25,.55,kis)*(.72+.5*yk);c=mix(c,kc,ko);A=max(A,ko*.985);}
#ifdef ON
 // silecek kapalıyken bütün cama biriken kar: önce öbek öbek, sonra tamamen; içeriden ışığı süzer
 {float kv=dis>0.?kdis:(ton>.0&&gec<ton?0.:kap);if(kv>.005){vec3 z1=texture2D(tKz,m*1.7+.2).rgb,z2=texture2D(tKz,m*5.3+.6).rgb,z0=texture2D(tKz,m*.42+.5).rgb;float n=z0.z*.40+z1.z*.38+z2.z*.22,es=1.02-1.30*kv,ko=smoothstep(es,es+.20,n*.80+.20*(1.-u.y)+.10*smoothstep(.25,.0,kd));float kal=smoothstep(.35,1.,kv)*(.55+.45*n);vec3 kc=ort*(1.22+.42*((z1.x-.5)+(z2.y-.5)))*mix(1.15,.60,kal)+(isk*.20+vec3(dot(isk,vec3(.12))))*(.6+.8*z2.z);c=mix(c,kc,ko);A=max(A,ko*mix(.80,.992,kal));}}
#endif
 // torpidonun cama vuran soluk aksi
 {float y=smoothstep(.55,.0,u.y);c=mix(c,(ort*.35+isk*.5),(1.-A)*.0);A=max(A,.0);c+=0.*y;}
#ifdef ON
 // cam kenarındaki siyah bant ve noktaları
 {float e=min(min(u.x,1.-u.x)*sz.x,min(u.y*1.2,(1.-u.y))*sz.y);float t=smoothstep(.030,.024,e);vec2 g=fract(m/.0062)-.5;float bo=smoothstep(.030,.052,e);float nk=(1.-bo)*.55*step(e,.052);float ay=smoothstep(.0,.004,.045-abs(u.x-.5)*sz.x)*smoothstep(.0,.004,.075-(1.-u.y)*sz.y);t=max(max(t,nk),ay);c=mix(c,ort*.035+isk*.02,t);A=max(A,t);}
#endif
 if(A<.004)discard;gl_FragColor=vec4(c,A);}`;
const mat=(on,w,h)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,defines:on?{ON:1,KP:'1.22'}:{KP:'.86'},uniforms:{...C,sz:{value:new THREE.Vector2(w,h)},tA:{value:null},tB:{value:null}},vertexShader:`varying vec2 u;varying vec3 wv,vT;varying float vK;
#ifndef ON
attribute vec4 isk;
#endif
void main(){u=uv;
#ifdef ON
vT=normalize((modelMatrix*vec4(-1.,0.,0.,0.)).xyz);vK=0.;
#else
vT=normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz);vK=isk.z*.25;
#endif
vec4 w=modelMatrix*vec4(position,1.);wv=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:FS});
export const onM=mat(1,1.45,.80),yanM=mat(0,1.15,.42),yanK=[0,1].map(()=>{const m=mat(0,1.15,.42);for(const k of['tA','tB','sz'])m.uniforms[k]=yanM.uniforms[k];m.uniforms.bir={value:0};m.uniforms.bz={value:0};return m});
/* su hesabı: yalnız içeriden bakarken ve yağmurda çalışır */
let SO=null,SY=null;export const KOL={o:null,esk:[]};
export function suAdim(dt,yg,v,kol,on=true){if(yg<.01||!on){if(yg<.01&&SO){SO.bos=SY.bos=true}return}if(!SO){SO=new Su(1.45,.80,2048,false);SY=new Su(1.28,.56,1536,true)}const z=onM.uniforms.sz.value;if(Math.abs(SO.w-z.x)>.03||Math.abs(SO.h-z.y)>.03){SO.w=z.x;SO.h=z.y;for(const l of[SO.la,SO.lb])l.M.material.uniforms.sz.value.set(z.x,z.y);SO.bos=true}
 let L=null;if(kol)L=kol();SO.adim(dt,yg,v,L,C.asp.value);SY.adim(dt,yg*.8,v,null,1);onM.uniforms.tA.value=SO.A.texture;onM.uniforms.tB.value=SO.B.texture;yanM.uniforms.tA.value=SY.A.texture;yanM.uniforms.tB.value=SY.B.texture}
/* ---------- Silecekler: arabaya göre tek/çift, düz lastikli ya da eski çerçeveli; kol, menteşe, köprüler, lastik dudak ayrı ayrı ---------- */
const kaM=new THREE.MeshStandardMaterial({color:0x060607,roughness:.62,side:THREE.DoubleSide,flatShading:true}),MT={siyah:new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:.42,metalness:.25,side:THREE.DoubleSide,flatShading:true}),krom:new THREE.MeshStandardMaterial({color:0xc9ced2,roughness:.16,metalness:1,side:THREE.DoubleSide,flatShading:true}),gumus:new THREE.MeshStandardMaterial({color:0x8d9297,roughness:.38,metalness:.8,side:THREE.DoubleSide,flatShading:true})};
const CF=[[.70,-.08],[.30,-.08]];
export const SIL={_:{tip:'duz',mt:'siyah'},
 e50:{tip:'klasik',piv:[[.5,-.11]],park:3.08,tara:3.02,uz:.985},e190:{tip:'klasik',piv:[[.5,-.11]],park:3.08,tara:3.02,uz:.985},uno:{tip:'klasik',piv:[[.56,-.10]],park:3.06,tara:2.85,uz:.97},
 f500:{tip:'klasik',mt:'gumus',piv:[[.68,-.07],[.30,-.07]],uz:.80,ince:1},spi:{tip:'klasik',mt:'krom',piv:[[.66,-.07],[.28,-.07]],uz:.84,ince:1},sl:{tip:'klasik',mt:'krom',piv:[[.66,-.07],[.28,-.07]],uz:.82,ince:1},mus65:{tip:'klasik',mt:'gumus',uz:.90,ince:1},mustang65:{tip:'klasik',mt:'gumus',uz:.88,ince:1},ltd:{tip:'klasik',mt:'gumus',uz:.92},
 dogan:{tip:'klasik',uz:.92},cos:{tip:'klasik',uz:.95},e36:{tip:'klasik',uz:.95},stw:{tip:'klasik',piv:[[.5,-.11]],park:3.06,tara:2.9,uz:.97},gtr:{tip:'klasik',piv:[[.55,-.11]],park:3.06,tara:2.6,uz:.97},p301:{tip:'klasik',uz:.95},bri:{tip:'klasik',piv:[[.72,-.08],[.34,-.08]],uz:.93},g63:{tip:'klasik',piv:[[.72,-.08],[.34,-.08]],uz:.93},transit:{tip:'klasik',uz:.90,kalin:1},raptor:{tip:'duz',uz:.93,kalin:1},
 may:{tip:'duz',ters:1,piv:[[.93,-.07],[.07,-.07]],park:3.02,tara:1.75,uz:.97},v6:{tip:'duz',ters:1,piv:[[.93,-.07],[.07,-.07]],park:3.02,tara:1.75,uz:.95},eqc:{tip:'duz',uz:.97},sti:{tip:'duz',uz:.95}};
export function silecek(P,{asp=1.9,piv,park,tara,uz,id}={}){yukle();             // P(u,v,Vector3): camın yüzeyi
  const X=SIL[id]||SIL._;piv??=X.piv||CF;park??=X.park??2.95;tara??=X.tara??2.75;uz??=X.uz??.97;const mt=MT[X.mt||'siyah'],ters=X.ters,ic=X.ince?.75:X.kalin?1.25:1,g=new THREE.Group(),L=[],e=new V3(),a=new V3(),b=new V3(),n=new V3(),t=new V3(),s=new V3();
  /* parça: [malzeme, r0, r1, dilim, kesit(f)->[[yan,yükseklik]..]] ; r uzaklık (cam boyu birimi) */
  const rb0=uz*.17,rb1=uz,rc=(rb0+rb1)*.5,ken=f=>Math.min(1,f*14,(1-f)*14),K=(y0,y1,w0,w1=w0)=>[[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]],ark=(f,h)=>h*Math.sin(Math.PI*Math.min(1,Math.max(0,f)))**.7;
  const PR=[[kaM,rb0,rb1,20,f=>K(.0004,.0062,.0006,.0011)],[kaM,rb0,rb1,20,f=>K(.0062,.0092,.0030*ic,.0034*ic)]];
  if(X.tip==='duz')PR.push([kaM,rb0,rb1,24,f=>{const q=ken(f)*(.72+.28*Math.sin(Math.PI*f));return[[-.0078*q,.0092],[.0066*q,.0092],[.0060*q,.0112],[.0010*q,.0092+.0078*q],[-.0052*q,.0092+.0036*q]]}],[mt,rc-.055,rc+.055,4,f=>K(.0125,.0235,.0074,.0060)]);
  else PR.push([mt,rb0+.005,rb1-.005,16,f=>K(.0092,.0103,.0036*ic)],[mt,rb0+.10*(rb1-rb0),rb1-.10*(rb1-rb0),18,f=>{const h=.0125+ark(f,.0105);return K(h,h+.0030+.0035*Math.sin(Math.PI*f),.0042*ic,.0026*ic)}],...[[.015,.30],[.70,.985]].map(([x,y])=>[mt,rb0+x*(rb1-rb0),rb0+y*(rb1-rb0),9,f=>{const h=.0100+ark(f,.0042);return K(h,h+.0026,.0040*ic,.0024*ic)}]),[mt,rc-.030,rc+.030,3,f=>K(.0230,.0310,.0062*ic,.0048*ic)]);
  const kalk=X.tip==='duz'?.0245:.0320;PR.push([mt,.0,rc+.012,16,f=>{const h=lerp(.020,kalk,Math.min(1,f*1.1))+.006*Math.sin(Math.PI*f),w=lerp(.0098,f>.55?.0040:.0060,Math.min(1,f*1.7))*ic,k=lerp(.0095,.0034,Math.min(1,f*1.9));return[[-w,h],[w,h],[w*.72,h+k],[-w*.72,h+k]]}],[mt,-.030,.030,8,f=>{const q=Math.sqrt(Math.max(.02,1-(f*2-1)**2))*.0165*ic;return[[-q,.004],[q,.004],[q*.8,.026],[-q*.8,.026]]}],[MT.gumus,-.012,.012,6,f=>{const q=Math.sqrt(Math.max(.02,1-(f*2-1)**2))*.0068;return K(.026,.0315,q,q*.85)}]);
  piv.forEach(([px,py],ki)=>{const q=[];for(const[m,r0,r1,k,ke]of PR){const c=ke(.5).length,G=new THREE.BufferGeometry(),p=new Float32Array((k+1)*c*3),I=[];for(let i=0;i<k;i++)for(let j=0;j<c;j++){const x=i*c+j,y=i*c+(j+1)%c;I.push(x,y,x+c,y,y+c,x+c)}for(let j=1;j<c-1;j++)I.push(0,j,j+1,k*c,k*c+j+1,k*c+j);G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setIndex(I);const M=new THREE.Mesh(G,m);M.frustumCulled=false;M.renderOrder=5;M.castShadow=false;g.add(M);q.push({G,p,k,c,r0,r1,ke})}L.push({px,py,q,tr:ters&&ki===1})});
  const yer=(o,r,k,v)=>P(clamp(o.px+Math.cos(k)*r/asp,-.03,1.03),clamp(o.py+Math.sin(k)*r,Math.min(-.11,o.py),1.0),v);
  const cek=(q,o,k)=>{for(let i=0;i<=q.k;i++){const f=i/q.k,r=lerp(q.r0,q.r1,f);yer(o,r,k,e);yer(o,r+.02,k,a);const R=Math.max(Math.abs(r),.08);P(clamp(o.px+(Math.cos(k)*r-Math.sin(k)*.02)/asp,-.03,1.03),clamp(o.py+Math.sin(k)*r+Math.cos(k)*.02,Math.min(-.13,o.py-.03),1.02),b);t.subVectors(a,e).normalize();s.subVectors(b,e);s.addScaledVector(t,-s.dot(t)).normalize();n.crossVectors(t,s).normalize();if(n.z<0)n.negate();const K_=q.ke(f);for(let j=0;j<q.c;j++){const m=(i*q.c+j)*3,x=K_[j][0],y=K_[j][1];q.p[m]=e.x+s.x*x+n.x*y;q.p[m+1]=e.y+s.y*x+n.y*y;q.p[m+2]=e.z+s.z*x+n.z*y}}q.G.attributes.position.needsUpdate=true};
  let son=-9;const aci_=(o,ph)=>{const k=.5-.5*Math.cos(ph*6.2831853),A=park-k*tara;return o.tr?Math.PI-A:A};
  g.userData.kur=ph=>{if(ph===son)return;son=ph;for(const o of L){const A=aci_(o,ph);for(const q of o.q)cek(q,o,A)}};g.userData.kur(0);
  g.userData.ayar={piv,park,tara,uz,asp,ters:ters?1:0,rb0};let eski=null;
  g.userData.kol=ph=>{const A=L.map(o=>aci_(o,ph)),R=eski&&A.some((v,i)=>Math.abs(v-eski[i])>1e-4)?L.map((o,i)=>[o.px,o.py,eski[i],A[i],rb0,uz]):null;eski=A;return R};
  return g}
export function silAyar(g){const A=g.userData.ayar,p=A.piv,q=p[1]||p[0];C.pv.value.set(p[0][0],p[0][1],q[0],q[1]);C.sv.value.set(A.rb0,A.uz,A.park,A.tara);C.ters.value=A.ters;C.asp.value=A.asp}
/* ---------- Ayna süsü: nazar boncuğu, iki eksenli sarkaç ---------- */
const nz=canvasTex(256,256,(g,w)=>{const h=w/2,d=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(h,h,r,0,7);g.fill()};g.fillStyle='#0b2f9e';g.fillRect(0,0,w,w);d(84,'#f4f7fb');d(56,'#58b7ea');d(30,'#07080c');const l=g.createRadialGradient(h*.7,h*.6,4,h,h,h*1.2);l.addColorStop(0,'rgba(255,255,255,.28)');l.addColorStop(.5,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(0,0,20,.35)');g.fillStyle=l;g.fillRect(0,0,w,w)});
export function nazar(ic){const g=new THREE.Group();g.scale.setScalar(.84);const s=new THREE.Group(),cm=(o)=>ic({roughness:.06,clearcoat:1,clearcoatRoughness:.02,...o},1);g.add(s);const bn=cm({map:nz}),mv=cm({color:0x0b2f9e}),be=cm({color:0xe9eef4}),ip=ic({color:0x1d2c66,roughness:.8}),al=ic({color:0xc9a35a,roughness:.25,metalness:1});
  const ekle=(G,m,y,z=0)=>{const n=G.attributes.position.count,a=new Float32Array(n*4).fill(.75);for(let i=0;i<n;i++){a[i*4+1]=.30}G.setAttribute('isk',new THREE.BufferAttribute(a,4));const q=new THREE.Mesh(G,m);q.position.set(0,y,z);s.add(q)};
  ekle(new THREE.CylinderGeometry(.0008,.0008,.075,6).translate(0,-.0375,0),ip,0);
  const pr=[];for(let i=0;i<=14;i++){const t=i/14*Math.PI;pr.push(new THREE.Vector2(.0205*Math.sin(t)**.8,.0052*Math.cos(t)))}const d=new THREE.LatheGeometry(pr,40).rotateX(Math.PI/2),P=d.attributes.position,Uv=d.attributes.uv;for(let i=0;i<P.count;i++)Uv.setXY(i,.5+P.getX(i)/.041,.5+P.getY(i)/.041);ekle(d,bn,-.112);
  for(const[y,r,m]of[[-.079,.0042,be],[-.0865,.0036,mv],[-.1385,.0036,mv],[-.146,.0046,be]])ekle(new THREE.SphereGeometry(r,16,12),m,y);ekle(new THREE.TorusGeometry(.0033,.0008,8,20),al,-.0915);
  for(let i=0;i<11;i++){const a=i/11*6.283;ekle(new THREE.CylinderGeometry(.0009,.0013,.030,5).translate(Math.cos(a)*.0022,-.015,Math.sin(a)*.0022),ip,-.150)}
  const st={x:0,z:0,vx:0,vz:0,y:.25,vy:0};g.userData.sal=(ax,ay,dt)=>{dt=Math.min(dt,.033);const w=82;st.vz+=(-w*(st.z-clamp(-ay/9.8*.95,-.8,.8))-1.5*st.vz)*dt;st.vx+=(-w*(st.x-clamp(ax/9.8*.95,-.7,.7))-1.5*st.vx)*dt;st.z+=st.vz*dt;st.x+=st.vx*dt;st.vy+=(-9*(st.y-.25)-.6*st.vy+st.vz*.8)*dt;st.y+=st.vy*dt;s.rotation.set(st.x,0,st.z);s.children.forEach((q,i)=>{if(i)q.rotation.y=st.y*(i===1?1:.6)})};return g}

/* ---------- Tofaş süsleri: aynada nazar boncuğu, kehribar tespih ve araba kokusu; her biri kendi ağırlığınca sallanır ---------- */
const sarkac=(s,w,son,el)=>{const st={x:0,z:0,vx:0,vz:0,y:.15,vy:0};return(ax,ay,dt)=>{dt=Math.min(dt,.033);st.vz+=(-w*(st.z-clamp(-ay/9.8*.95,-.8,.8))-son*st.vz)*dt;st.vx+=(-w*(st.x-clamp(ax/9.8*.95,-.7,.7))-son*st.vx)*dt;st.z+=st.vz*dt;st.x+=st.vx*dt;st.vy+=(-7*(st.y-.15)-.6*st.vy+st.vz*el)*dt;st.y+=st.vy*dt;s.rotation.set(st.x,st.y,st.z)}};
const par=(G,m,s,x=0,y=0,z=0)=>{const n=G.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=.78;a[i*4+1]=.30}G.setAttribute('isk',new THREE.BufferAttribute(a,4));const q=new THREE.Mesh(G,m);q.position.set(x,y,z);s.add(q);return q};
function tespih(ic){const g=new THREE.Group(),s=new THREE.Group();g.add(s);const am=ic({color:0xb4560c,roughness:.12,clearcoat:1,clearcoatRoughness:.03,emissive:0x3a1200,emissiveIntensity:.35},1),gm=ic({color:0xd6d9dc,roughness:.18,metalness:1}),ip=ic({color:0x5a1410,roughness:.85}),K=[];
 // ip iki yandan iner, altta imamede birleşir
 const n=33,P=t=>{const u=t*2-1,w=Math.abs(u);return new V3(Math.sign(u)*(.003+.030*Math.pow(Math.sin(Math.PI*Math.pow(1-w,.72)),.85)*(w<.999?1:0))*Math.min(1,w*3.2),-.006-.142*(1-Math.pow(w,1.35)),.002*Math.sin(t*9))};const C=new THREE.CatmullRomCurve3(Array.from({length:60},(_,i)=>P(i/59)));par(new THREE.TubeGeometry(C,90,.0007,5),ip,s);par(new THREE.CylinderGeometry(.0007,.0007,.032,5).translate(0,.010,0),ip,s);
 const pt=C.getSpacedPoints(n);for(let i=0;i<=n;i++){const q=pt[i],b=(i===11||i===22);par(new THREE.SphereGeometry(b?.0030:.0041,14,10).scale(1,b?.6:1.12,1),b?gm:am,s,q.x,q.y,q.z)}
 const y0=-.150;par(new THREE.LatheGeometry([[.0018,0],[.0034,-.003],[.0026,-.010],[.0040,-.016],[.0022,-.026],[.0030,-.029],[0,-.030]].map(p=>new THREE.Vector2(...p)),18),am,s,0,y0);par(new THREE.SphereGeometry(.0032,12,8),gm,s,0,y0-.033);
 for(let i=0;i<22;i++){const a=i/22*6.283,r=.0016+.0012*(i%3)/2;par(new THREE.CylinderGeometry(.0005,.0008,.034,4).translate(0,-.017,0).rotateX(Math.sin(a)*.10).rotateZ(-Math.cos(a)*.10),ip,s,Math.cos(a)*r,y0-.035,Math.sin(a)*r)}
 g.userData.sal=sarkac(s,58,1.1,.7);return g}
function koku(ic){const g=new THREE.Group(),s=new THREE.Group();g.add(s);const t=canvasTex(256,384,(c,w,h)=>{const l=c.createLinearGradient(0,0,0,h);l.addColorStop(0,'#1f7a46');l.addColorStop(1,'#0e4a2a');c.fillStyle=l;c.fillRect(0,0,w,h);c.strokeStyle='rgba(210,240,190,.55)';c.lineWidth=4;c.beginPath();c.moveTo(w/2,20);c.lineTo(w/2,h-14);for(let i=0;i<7;i++){const y=70+i*40;for(const q of[-1,1]){c.moveTo(w/2,y+24);c.quadraticCurveTo(w/2+q*50,y+6,w/2+q*88,y-16)}}c.stroke();c.fillStyle='rgba(244,240,220,.96)';c.beginPath();c.roundRect(34,172,w-68,84,12);c.fill();c.fillStyle='#14502e';c.textAlign='center';c.textBaseline='middle';c.font='800 40px "Saira Condensed",sans-serif';c.fillText('ERTAŞ',w/2,198);c.font='600 27px "Saira Condensed",sans-serif';c.fillText('okaliptüs',w/2,234)}),kg=ic({map:t,roughness:.75}),ip=ic({color:0xf0ead8,roughness:.9});
 const S=new THREE.Shape();S.moveTo(0,.036);S.bezierCurveTo(.026,.020,.027,-.014,0,-.038);S.bezierCurveTo(-.027,-.014,-.026,.020,0,.036);const G=new THREE.ExtrudeGeometry(S,{depth:.0016,bevelEnabled:false,curveSegments:24}),p=G.attributes.position,u=G.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5-p.getX(i)/.052,.5+p.getY(i)/.076);par(G.rotateY(0),kg,s,0,-.098);par(new THREE.CylinderGeometry(.0006,.0006,.064,5).translate(0,-.032,0),ip,s);
 g.userData.sal=sarkac(s,95,1.9,1.5);return g}
/* hepsi aynayı tutan tek kola dolanmış iplere asılıdır: aynanın arkasından iner, birbirine yaslanır, birlikte sallanır */
export function susler(ic){const g=new THREE.Group(),H=.066,ip=ic({color:0x3a1512,roughness:.9}),a=nazar(ic),b=tespih(ic),c=koku(ic),L=[];g.position.set(0,0,0);
 const as=(q,ek,dx,dz,eg,w,son,el,yaw,c_)=>{const s=new THREE.Group(),t=new THREE.Group(),h=H+ek;s.position.set(dx,0,dz);s.add(t);q.position.set(0,-h,0);t.add(q);par(new THREE.CylinderGeometry(.0008,.0008,h+.004,5).translate(0,-h/2,0),c_||ip,t);t.rotation.set(0,yaw,eg);g.add(s);const sal=sarkac(s,w,son,el);L.push((x,y,dt)=>{sal(x,y,dt);q.userData.sal(x*.25,y*.25,dt)})};
 as(a,-.012,.0035,.004,.085,62,1.2,.8,.35);as(b,.006,-.001,0,-.012,52,1.0,.6,-.25);as(c,.014,-.004,-.005,-.105,66,1.5,1.1,-.5,ic({color:0xe8e0c8,roughness:.9}));
 for(let i=0;i<5;i++)par(new THREE.TorusGeometry(.0062+(i%2)*.0006,.0010,6,18).rotateX(Math.PI/2+.25*Math.sin(i*2)),i===3?ic({color:0xe8e0c8,roughness:.9}):ip,g,0,.002+i*.0019,0);
 g.userData.sal=(x,y,dt)=>{for(const f of L)f(x,y,dt)};g.userData.kolda=1;return g}
/* direksiyonun simidine dolanmış tespih. R(a): [yarıçap, derinlik, kalınlık] */
export function simitTespih(ic,R){const g=new THREE.Group(),am=ic({color:0xa84d0a,roughness:.12,clearcoat:1,clearcoatRoughness:.03,emissive:0x351000,emissiveIntensity:.3},1),gm=ic({color:0xd6d9dc,roughness:.18,metalness:1}),ip=ic({color:0x5a1410,roughness:.85}),a0=1.02,a1=2.30,tur=7,P=[];
 for(let i=0;i<=420;i++){const t=i/420,a=a0+(a1-a0)*t,f=t*tur*6.28319,q=R(a),r=q[0]-.0150,k=Math.max(.0125,Math.min(.0165,q[2]*.5))+.0034,rr=r+k*Math.cos(f);P.push(new THREE.Vector3(Math.cos(a)*rr,Math.sin(a)*rr,q[1]-k*Math.sin(f)))}
 const C=new THREE.CatmullRomCurve3(P),L=C.getLength(),n=Math.round(L/.0087),pt=C.getSpacedPoints(n);par(new THREE.TubeGeometry(C,420,.0007,4),ip,g);const B=[[],[]];pt.forEach((q,i)=>B[i%33===32?1:0].push(q));
 for(const[k,m,r]of[[0,am,.0041],[1,gm,.0036]]){const G=new THREE.SphereGeometry(r,10,8),V=G.attributes.position.count,N=B[k].length;if(!N)continue;const p=new Float32Array(V*N*3),u=new Float32Array(V*N*3),uv=new Float32Array(V*N*2),I=[];B[k].forEach((q,j)=>{for(let i=0;i<V;i++){const o=(j*V+i)*3;p[o]=G.attributes.position.getX(i)+q.x;p[o+1]=G.attributes.position.getY(i)+q.y;p[o+2]=G.attributes.position.getZ(i)+q.z;u[o]=G.attributes.normal.getX(i);u[o+1]=G.attributes.normal.getY(i);u[o+2]=G.attributes.normal.getZ(i)}for(const i of G.index.array)I.push(i+j*V)});const M=new THREE.BufferGeometry();M.setAttribute('position',new THREE.BufferAttribute(p,3));M.setAttribute('normal',new THREE.BufferAttribute(u,3));M.setAttribute('uv',new THREE.BufferAttribute(uv,2));M.setIndex(I);par(M,m,g)}
 // imame ve püskül: simidin iç yanına sarkar
 const e=pt[n],s=new THREE.Group();s.position.copy(e);g.add(s);par(new THREE.LatheGeometry([[.0018,0],[.0034,-.003],[.0026,-.010],[.0040,-.016],[.0022,-.026],[0,-.029]].map(p=>new THREE.Vector2(...p)),14),am,s);for(let i=0;i<14;i++){const a=i/14*6.283;par(new THREE.CylinderGeometry(.0005,.0008,.030,4).translate(0,-.015,0).rotateX(Math.sin(a)*.12).rotateZ(-Math.cos(a)*.12),ip,s,0,-.028,0)}
 g.userData.don=a=>{s.rotation.z=a};return g}

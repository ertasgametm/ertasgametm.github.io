// Ön cam ve yan camlar: üstüne düşen su, akan damla, kar tanesi, kenarda biriken kar, buz kristali, çalışan silecek, ayna süsü.
import {THREE,U as UU,canvasTex,clamp,lerp} from './world.js';
const base=new URL('../m/',import.meta.url).href,TL=new THREE.TextureLoader(),V3=THREE.Vector3;
const dk=f=>{const t=TL.load(base+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
/* ortak durum: ph silecek evresi, ac silecek çalışıyor, tp tur süresi, bir kenarda biriken kar, bz buz, isk lambanın rengi, ort ortam ışığı */
export const C={yg:{value:0},kr:{value:0},ph:{value:0},ac:{value:0},tp:{value:1.3},bk:{value:0},bir:{value:0},bz:{value:0},ruz:{value:0},ort:{value:new THREE.Color(.3,.3,.3)},isk:{value:new THREE.Color(0,0,0)},tKz:{value:null},tBz:{value:null},tKup:UU.tKup,kupK:UU.kupK,time:UU.time};
const yukle=()=>{if(C.tKz.value)return;C.tKz.value=dk('kar2.jpg');C.tBz.value=dk('buz.jpg')};
const FS=`
varying vec2 u;varying vec3 wv;uniform float yg,kr,ph,ac,tp,bk,bir,bz,ruz,time,kupK;uniform vec3 ort,isk;uniform vec2 sz;uniform sampler2D tKz,tBz;uniform samplerCube tKup;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
/* sileceğin bu noktadan son geçişinden beri kaç saniye geçti; dis: süpürülen yerin dışına uzaklık (metre) */
vec2 sil(vec2 pv){vec2 d=(u-pv)*vec2(1.9,1.);float a=atan(d.y,d.x),r=length(d);float dr=max(r-.985,.15-r),da=max(a-2.97,.19-a)*r;float dis=max(dr,da)*sz.y;if(dis>0.)return vec2(99.,dis);
 float k=clamp((2.95-a)/2.75,0.,1.),t1=acos(1.-2.*k)/6.2831853,e1=mod(ph-t1,1.),e2=mod(ph-(1.-t1),1.);return vec2(min(e1,e2)*tp+bk,dis);}
vec3 cev(vec3 d,float l){vec3 g=mix(ort*.22,ort*1.5,smoothstep(-.10,.35,d.y));return mix(g,textureCube(tKup,d,l).rgb,kupK);}
void main(){vec3 D=normalize(wv),rt=normalize(cross(D,vec3(0.,1.,0.))),up=cross(rt,D);vec2 m=u*sz;float gec=99.,dis=min(min(u.x,1.-u.x)*sz.x,min(u.y,1.-u.y)*sz.y);float kd=dis;dis=9.;
#ifdef ON
 {vec2 a=sil(vec2(.70,-.08)),b=sil(vec2(.30,-.08));gec=min(a.x,b.x);dis=min(a.y,b.y);if(ac<.5)gec=99.;}
#endif
 vec3 c=vec3(0.);float A=0.;
 // silecekten sonra kalan ince su filmi
#ifdef ON
 if(yg>.02&&gec<3.){vec2 d=(u-vec2(u.x>.5?.70:.30,-.08))*vec2(1.9,1.);float r=length(d);float s=h1(vec2(floor(r*260.),3.))*.6+h1(vec2(floor(r*90.),7.))*.6;float f=exp(-gec*3.2)*yg*smoothstep(.35,1.,s);c=cev(normalize(D+up*.10),3.5)*1.1+isk*.05;A=f*.34;}
#endif
 // düşen damlalar
 float ig=yg+kr*.42*smoothstep(.0,.6,1.-bz*.5);
 if(ig>.01)for(int L=0;L<3;L++){float fl=float(L),s=L==0?.0085:L==1?.019:.040;vec2 q=m/s+vec2(fl*17.3,fl*5.1);vec2 id=floor(q),f=fract(q);float r0=h1(id+fl*31.),Tp=2.2+4.*r0,ep=floor(time/Tp+r0*9.),yas=(time/Tp+r0*9.-ep)*Tp;vec2 rr=h2(id+ep*7.7+fl);
   float dolu=L==0?.62:L==1?.46:.26;if(rr.x>dolu*ig*1.25||yas>gec)continue;vec2 o=.30+.40*h2(id.yx+ep*3.1+fl*9.);o.y+=ruz*.05*yas-(.02*yas)*(1.-ruz);float R=(.10+.20*rr.y*rr.y+.05*rr.y)*min(1.,yas*14.)*smoothstep(Tp,Tp-.5,yas);if(R<.03)continue;vec2 e=(f-o)*vec2(1.,.84);float an=atan(e.y,e.x),r=length(e)/R;r*=1.+.10*sin(an*3.+r0*30.)+.07*sin(an*5.+rr.y*40.);if(r>1.)continue;
   vec2 n=(f-o)/R;float a=smoothstep(1.,.80,r);vec3 dr=normalize(D-(rt*n.x+up*n.y)*(1.05+.45*r));vec3 k=cev(dr,.6+fl*.3)*1.02;k*=1.-.62*smoothstep(.55,1.,r)*(.65+.35*n.y);k+=(ort*1.7+isk*.55)*smoothstep(.26,.05,length(n-vec2(-.34,.42)))*.75;c=mix(c,k,a);A=max(A,a*.94);}
 // camdan süzülen damlalar ve izleri
 if(yg>.05)for(int L=0;L<2;L++){float fl=float(L),w=L==0?.046:.071,x=m.x/w+fl*.37,id=floor(x),r0=h1(vec2(id,fl+2.));if(r0>.55*yg)continue;float yo=mix(-1.,1.,step(.72,ruz)),v=.05+.10*r0+abs(ruz-.6)*.10,yy=m.y*yo-time*v*yo*yo+r0*7.;float cy=1.1,ky=fract(yy/cy),sal=(h1(vec2(id,floor(m.y*40.)))-.5)*.10+sin(m.y*31.+r0*50.)*.13;float dx=(fract(x)-.5-sal)*w;float bas=(ky)*cy;
   float iz=smoothstep(.0035,.0012,abs(dx))*smoothstep(.34,.02,bas)*step(.004,bas)*(.4+.6*step(.42,h1(vec2(id*3.,floor(m.y*150.)))));vec2 hd=vec2(dx,(bas<.55?bas:bas-cy))/vec2(.0062,.0085);float r=length(hd),a=max(smoothstep(1.,.75,r),iz*.55)*smoothstep(.25,.7,gec);if(a<.02)continue;vec2 n=r<1.?hd:vec2(dx/.0035,0.);vec3 k=cev(normalize(D-(rt*n.x-up*n.y*yo)*1.1),.8);k*=1.-.5*smoothstep(.5,1.,r)*step(r,1.);c=mix(c,k,a);A=max(A,a*.9);}
 // cama çarpan kar taneleri: önce tane, sonra erir
 if(kr>.02)for(int L=0;L<2;L++){float fl=float(L),s=L==0?.026:.047;vec2 q=m/s+vec2(fl*9.7,3.3*fl);vec2 id=floor(q),f=fract(q);float r0=h1(id+fl*13.+50.),Tp=1.6+2.4*r0,ep=floor(time/Tp+r0*5.),yas=(time/Tp+r0*5.-ep)*Tp;vec2 rr=h2(id+ep*5.3+fl*3.);if(rr.x>.42*kr||yas>gec)continue;vec2 o=.32+.36*h2(id+ep*1.7);vec2 e=f-o;e+=(h2(floor(m*900.))-.5)*.035;float an=atan(e.y,e.x)+rr.y*6.,r=length(e*vec2(1.,.8+.4*r0))/((.075+.115*rr.y)*(1.+.25*yas));float kol=.72+.14*sin(an*2.+r0*20.)+.12*sin(an*5.+rr.y*30.)+.16*(h1(floor(m*700.))-.5);float a=smoothstep(kol,kol*.30,r)*smoothstep(Tp,Tp*.35,yas)*(.55+.45*h1(floor(m*520.+3.)));if(a<.02)continue;c=mix(c,ort*1.75+isk*.75,a);A=max(A,a*.88);}
 // silecek değmeyen yerde biriken kar ve buz
 if(bir>.01||bz>.01){float kn=min(kd,.6);float en=dis>8.?smoothstep(.13,.0,kd):max(smoothstep(-.012,.085,dis),smoothstep(.030,.0,kd));vec3 kz=texture2D(tKz,m*2.6).rgb,k2=texture2D(tKz,m*7.1+.3).rgb;float yk=kz.z*.62+k2.z*.38;
  vec3 b=texture2D(tBz,m*1.55).rgb,b2=texture2D(tBz,m.yx*3.3+.2).rgb;float bk=smoothstep(.02,1.,en*1.15+.10*(1.-smoothstep(.0,.35,kd)));
  float buz=clamp((b.r*1.5+b2.r*.7)*bk*bk*1.6+bk*bk*bk*.42*(.5+b.g),0.,1.)*bz*min(1.,gec*.8);vec3 bc=(ort*1.55+isk*.5+dot(isk,vec3(.13)))*(.55+.75*b.r+.25*b2.b);c=mix(c,bc,buz*(1.-A*.3));A=max(A,buz*.80);
  float es=1.20-bir*KP,ko=smoothstep(es,es+.16,yk*.62+en*.75);ko*=step(.001,en);vec2 kg=(kz.xy-.5)*1.4+(k2.xy-.5)*.8;float kis=smoothstep(es,es+.45,yk*.62+en*.75);vec3 kc=(ort*(1.10+.55*kg.y)+vec3(dot(isk,vec3(.4)))*.35+isk*(.22+.5*kg.x))*mix(1.25,.55,kis)*(.72+.5*yk);c=mix(c,kc,ko);A=max(A,ko*.985);}
 // torpidonun cama vuran soluk aksi
 {float y=smoothstep(.55,.0,u.y);c=mix(c,(ort*.35+isk*.5),(1.-A)*.0);A=max(A,.0);c+=0.*y;}
#ifdef ON
 // cam kenarındaki siyah bant ve noktaları
 {float e=min(min(u.x,1.-u.x)*sz.x,min(u.y*1.2,(1.-u.y))*sz.y);float t=smoothstep(.030,.024,e);vec2 g=fract(m/.0062)-.5;float bo=smoothstep(.030,.052,e);float nk=(1.-bo)*.55*step(e,.052);float ay=smoothstep(.0,.004,.045-abs(u.x-.5)*sz.x)*smoothstep(.0,.004,.075-(1.-u.y)*sz.y);t=max(max(t,nk),ay);c=mix(c,ort*.035+isk*.02,t);A=max(A,t);}
#endif
 if(A<.004)discard;gl_FragColor=vec4(c,A);}`;
const mat=(on,w,h)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,defines:on?{ON:1,KP:'1.22'}:{KP:'.86'},uniforms:{...C,sz:{value:new THREE.Vector2(w,h)}},vertexShader:`varying vec2 u;varying vec3 wv;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);wv=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:FS});
export const onM=mat(1,1.45,.80),yanM=mat(0,1.15,.42);
/* ---------- Silecekler: cama oturan lastik, sırtı ve kolu ---------- */
const sM=new THREE.MeshStandardMaterial({color:0x08090a,roughness:.55,side:THREE.DoubleSide});
export function silecek(P,{asp=1.9,piv=[[.70,-.08],[.30,-.08]],park=2.95,tara=2.75,uz=.97}={}){yukle();             // P(u,v,Vector3): camın yüzeyi
  const g=new THREE.Group(),N=14,L=[];const e=new V3(),a=new V3(),b=new V3(),n=new V3(),t=new V3(),s=new V3();
  for(const[px,py]of piv){const mk=k=>{const G=new THREE.BufferGeometry(),p=new Float32Array((k+1)*4*3),I=[];for(let i=0;i<k;i++)for(let j=0;j<4;j++){const q=i*4+j,r=i*4+(j+1)%4;I.push(q,r,q+4,r,r+4,q+4)}I.push(0,1,2,0,2,3,k*4,k*4+2,k*4+1,k*4,k*4+3,k*4+2);G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setIndex(I);const m=new THREE.Mesh(G,sM);m.frustumCulled=false;m.renderOrder=5;g.add(m);return{G,p,k}};L.push({px,py,bl:mk(N),kol:mk(8)})}
  const yer=(o,r,k,v)=>P(clamp(o.px+Math.cos(k)*r/asp,-.02,1.02),clamp(o.py+Math.sin(k)*r,Math.min(-.10,o.py),1.0),v);
  const cek=(q,o,k,r0,r1,w,yk,kl,yan=0)=>{for(let i=0;i<=q.k;i++){const f=i/q.k,r=lerp(r0,r1,f);yer(o,r,k+yan*Math.sin(f*Math.PI)*.0,e);yer(o,r+.02,k,a);yer(o,r,k+.02/Math.max(r,.1),b);t.subVectors(a,e).normalize();s.subVectors(b,e).normalize();n.crossVectors(t,s).normalize();if(n.z<0)n.negate();const W=typeof w==='function'?w(f):w,Y=typeof yk==='function'?yk(f):yk;[[-W,Y],[W,Y],[W,Y+kl],[-W,Y+kl]].forEach(([x,y],j)=>{const m=(i*4+j)*3;q.p[m]=e.x+s.x*x+n.x*y;q.p[m+1]=e.y+s.y*x+n.y*y;q.p[m+2]=e.z+s.z*x+n.z*y})}q.G.attributes.position.needsUpdate=true;q.G.computeVertexNormals()};
  g.userData.kur=ph=>{const k=.5-.5*Math.cos(ph*6.2831853),an=park-k*tara;for(const o of L){cek(o.bl,o,an,.17,uz,f=>.0055+.0025*Math.sin(f*3.14),.004,.013);cek(o.kol,o,an,.02,.58,f=>lerp(.011,.006,f),f=>lerp(.016,.022,f),.010)}};g.userData.kur(0);return g}
/* ---------- Ayna süsü: nazar boncuğu, iki eksenli sarkaç ---------- */
const nz=canvasTex(256,256,(g,w)=>{const h=w/2,d=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(h,h,r,0,7);g.fill()};g.fillStyle='#0b2f9e';g.fillRect(0,0,w,w);d(84,'#f4f7fb');d(56,'#58b7ea');d(30,'#07080c');const l=g.createRadialGradient(h*.7,h*.6,4,h,h,h*1.2);l.addColorStop(0,'rgba(255,255,255,.28)');l.addColorStop(.5,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(0,0,20,.35)');g.fillStyle=l;g.fillRect(0,0,w,w)});
export function nazar(ic){const g=new THREE.Group();g.scale.setScalar(.84);const s=new THREE.Group(),cm=(o)=>ic({roughness:.06,clearcoat:1,clearcoatRoughness:.02,...o},1);g.add(s);const bn=cm({map:nz}),mv=cm({color:0x0b2f9e}),be=cm({color:0xe9eef4}),ip=ic({color:0x1d2c66,roughness:.8}),al=ic({color:0xc9a35a,roughness:.25,metalness:1});
  const ekle=(G,m,y,z=0)=>{const n=G.attributes.position.count,a=new Float32Array(n*4).fill(.75);for(let i=0;i<n;i++){a[i*4+1]=.30}G.setAttribute('isk',new THREE.BufferAttribute(a,4));const q=new THREE.Mesh(G,m);q.position.set(0,y,z);s.add(q)};
  ekle(new THREE.CylinderGeometry(.0008,.0008,.075,6).translate(0,-.0375,0),ip,0);
  const pr=[];for(let i=0;i<=14;i++){const t=i/14*Math.PI;pr.push(new THREE.Vector2(.0205*Math.sin(t)**.8,.0052*Math.cos(t)))}const d=new THREE.LatheGeometry(pr,40).rotateX(Math.PI/2),P=d.attributes.position,Uv=d.attributes.uv;for(let i=0;i<P.count;i++)Uv.setXY(i,.5+P.getX(i)/.041,.5+P.getY(i)/.041);ekle(d,bn,-.112);
  for(const[y,r,m]of[[-.079,.0042,be],[-.0865,.0036,mv],[-.1385,.0036,mv],[-.146,.0046,be]])ekle(new THREE.SphereGeometry(r,16,12),m,y);ekle(new THREE.TorusGeometry(.0033,.0008,8,20),al,-.0915);
  for(let i=0;i<11;i++){const a=i/11*6.283;ekle(new THREE.CylinderGeometry(.0009,.0013,.030,5).translate(Math.cos(a)*.0022,-.015,Math.sin(a)*.0022),ip,-.150)}
  const st={x:0,z:0,vx:0,vz:0,y:.25,vy:0};g.userData.sal=(ax,ay,dt)=>{dt=Math.min(dt,.033);const w=82;st.vz+=(-w*(st.z-clamp(-ay/9.8*.95,-.8,.8))-1.5*st.vz)*dt;st.vx+=(-w*(st.x-clamp(ax/9.8*.95,-.7,.7))-1.5*st.vx)*dt;st.z+=st.vz*dt;st.x+=st.vx*dt;st.vy+=(-9*(st.y-.25)-.6*st.vy+st.vz*.8)*dt;st.y+=st.vy*dt;s.rotation.set(st.x,0,st.z);s.children.forEach((q,i)=>{if(i)q.rotation.y=st.y*(i===1?1:.6)})};return g}

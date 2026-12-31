// Manzara modu: dururken etrafa bakma, arabadan inme, sigara
import {THREE,scene,U,particles,clamp,lerp,smooth} from './world.js';
import {yer,HV,SEY,GC} from './open.js';
import * as snd from './audio.js';
import {al} from './yukle.js';
const base=new URL('../m/',import.meta.url).href;
export const MZ={ac:0,dis:0,hizli:0,yaw:0,pitch:0,ty:0,tp:0,t:0};
export const duman=particles(900,false,1);
/* ---- el modeli ---- */
/* gerçek oranlı el modeli (WebXR Input Profiles, MIT); pozlar uret.py ile hesaplandı */
export const EL=al('el2.bin').then(({b,O,H})=>{const f=(e,q)=>new Float32Array(b.slice(O+e[q][0],O+e[q][0]+e[q][1]*4)),R={B:H.bil},D=H.dir,at=(g,k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(a,s)),ix=e=>new THREE.BufferAttribute(new Uint32Array(b.slice(O+e.i[0],O+e.i[0]+e.i[1]*4)),1);
 const isk=(a,k)=>{const o=new Float32Array(a.length*4);for(let i=0;i<a.length;i++){o[i*4]=.30+.70*a[i];o[i*4+1]=(.04+.24*a[i]*a[i])*k}return o},c0=f(D,'c'),uv=f(D,'uv'),I=ix(D);const ren=a=>{const c=c0.slice();for(let i=0;i<a.length;i++){const k=.45+.55*a[i];c[i*3]*=Math.min(1,k*1.12);c[i*3+1]*=k;c[i*3+2]*=k*.98}return c};
 for(const k of['dir','sig']){const e=H[k],g=new THREE.BufferGeometry(),a=f(e,'a');at(g,'position',f(e,'p'),3);at(g,'normal',f(e,'n'),3);at(g,'uv',uv,2);at(g,'color',ren(a),3);at(g,'isk',isk(a,1),4);g.setIndex(I);if(e.p2){g.morphAttributes.position=[new THREE.BufferAttribute(f(e,'p2'),3)];g.morphTargetsRelative=true}R[k]=g}
 {const e=H.kol,g=new THREE.BufferGeometry(),a=f(e,'a'),c=new Float32Array(a.length*3);for(let i=0;i<a.length;i++)c[i*3]=c[i*3+1]=c[i*3+2]=.30+.70*a[i];at(g,'position',f(e,'p'),3);at(g,'normal',f(e,'n'),3);at(g,'uv',f(e,'uv'),2);at(g,'isk',isk(a,.9),4);at(g,'color',c,3);g.setIndex(ix(e));R.kol=g}return R}).catch(e=>(console.warn('el',e),null));
/* ---- sigara ---- */
const K=new THREE.Group();K.visible=false;scene.add(K);const kol=new THREE.Group();K.add(kol);
const TLd=new THREE.TextureLoader(),dN=TLd.load(base+'d_deri_n.jpg');dN.wrapS=dN.wrapT=THREE.RepeatWrapping;dN.repeat.set(4.2,4.2);
const mE=new THREE.MeshStandardMaterial({color:0xd2b8a4,roughness:.55,normalMap:dN,normalScale:new THREE.Vector2(.35,.35),vertexColors:true,side:THREE.DoubleSide}),mK=new THREE.MeshStandardMaterial({color:0x20283a,roughness:.95,vertexColors:true,side:THREE.DoubleSide});const elG=new THREE.Group(),bil=new THREE.Group();kol.add(elG);K.add(bil);let BL=null;
EL.then(R=>{if(!R)return;BL=R.B;const m=new THREE.Mesh(R.sig,mE),c=new THREE.Mesh(R.kol,mK);m.frustumCulled=c.frustumCulled=false;m.position.set(-BL.ci[0],-BL.ci[1],-BL.ci[2]);elG.add(m);c.position.set(-BL.bilek[0],-BL.bilek[1],-BL.bilek[2]);bil.add(c)});
const cg=new THREE.Group(),cy=(r,h,c,o={})=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,18,1),new THREE.MeshStandardMaterial({color:c,roughness:.8,...o}));m.rotation.x=Math.PI/2;m.scale.y=h;return m};
const fil=cy(.00405,.024,0xc58a4e),hal=cy(.00412,.0014,0xb8963e,{metalness:.6,roughness:.35}),kgt=cy(.00395,.056,0xf1efe9),kul=cy(.0036,.008,0x6f6c69),kor=cy(.0038,.0022,0x2a0a04,{emissive:0xff4a12,emissiveIntensity:0}),korI=new THREE.PointLight(0xff7a30,0,.8,2);cg.add(fil,hal,kgt,kul,kor,korI);cg.rotation.y=Math.PI/2;kol.add(cg);     // sigara: süzgeç avuç tarafında (ağza), kor elin dış tarafında (ileri)
const alev=new THREE.Mesh(new THREE.PlaneGeometry(.016,.042).translate(0,.018,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:U.time,k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float time,k;void main(){vec2 p=(u-vec2(.5,0.))*vec2(2.,1.);p.x+=sin(time*23.+p.y*7.)*.10*p.y;float w=.52*pow(max(0.,1.-p.y),.75)*smoothstep(0.,.16,p.y+.04);float a=smoothstep(w,w*.25,abs(p.x));vec3 c=mix(vec3(.12,.25,1.),vec3(1.,.55,.14),smoothstep(.04,.24,p.y));c=mix(c,vec3(1.,.9,.6),smoothstep(w*.7,0.,abs(p.x))*smoothstep(.12,.35,p.y));gl_FragColor=vec4(c*a*k*3.2,1.);}'})),alI=new THREE.PointLight(0xffa050,0,1.3,2);alev.visible=false;K.add(alev,alI);
export const SG={f:0,t:0,boy:1,yan:0,bek:0,once:0,cek:0};
const boyla=()=>{const L=.054*SG.boy+.002;fil.position.z=-.012;hal.position.z=.0005;kgt.scale.y=L;kgt.position.z=L/2+.001;kul.scale.y=.003+.007*SG.kulu;kul.position.z=L+kul.scale.y/2;kor.position.z=L+.001;korI.position.z=L+.006;SG.uc=L+.004};SG.kulu=.3;SG.uc=.06;boyla();
const _m4=new THREE.Matrix4(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_f=new THREE.Vector3(),_u=new THREE.Vector3(),isk=[1,1,1];
/* el duruşları (kamera uzayı): sigaranın durduğu yer, sonra elin dış yüzünün yönü ve parmakların yönü */
const qz=(d,p)=>{const x=new THREE.Vector3(...d).normalize(),z=new THREE.Vector3(...p).negate();z.addScaledVector(x,-z.dot(x)).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,new THREE.Vector3().crossVectors(z,x),z))};
const DUR={alt:[[.26,-.46,-.36],qz([.2,.3,-1],[-.5,.7,-.5])],din:[[.128,-.092,-.345],qz([.30,.62,-.72],[-.80,.42,.05])],agz:[[.0,-.066,-.098],qz([.06,-.10,-1],[-.80,.56,-.06])]};
const _q=new THREE.Quaternion(),_p=new THREE.Vector3();const poz=(a,b,k)=>[[0,1,2].map(i=>lerp(a[0][i],b[0][i],k)),_q.clone().slerpQuaternions(a[1],b[1],k)];
export function sigara(){if(SG.f===0){SG.f=1;SG.t=0;SG.boy=1;SG.kulu=0;SG.yan=0;SG.ses=0;boyla();snd.efekt?.('zippo')}else if(SG.f===2)SG.bek=0;else if(SG.f===8)return}
export function sigaraAt(){if(SG.f>1&&SG.f<8){SG.f=8;SG.t=0}}
const us=(x,y,z,vx,vy,vz,l,a,b,al,g)=>duman.emit(x,y,z,vx,vy,vz,l,a,b,al,isk[0]*g,isk[1]*g,isk[2]*g,-.035);
export function keyif(dt,cam,ic){const P=HV.P;if(P)for(let i=0;i<3;i++)isk[i]=Math.min(1.1,(P.am[i]*1.35+P.sc[i]*.38)*(ic?.62:1)+.012);duman.step(dt);if(!SG.f){K.visible=false;return}K.updateMatrixWorld(true);SG.t+=dt;K.visible=true;K.position.copy(cam.position);K.quaternion.copy(cam.quaternion);
 const s=SG,D=DUR,t=s.t;let p=D.din,ek=0,kr=.16,al=0;s.agizda=0;
 if(s.f===1){p=poz(D.alt,D.agz,smooth(0,1.0,t));const on=t>1.45&&t<3.1;al=on?smooth(1.45,1.6,t)*smooth(3.1,2.95,t):0;kr=t>1.9?smooth(1.9,2.3,t)*1.5:0;s.yan=t>2?1:0;if(t>2.2&&t<3.2)s.cek=1;if(t>3.4){s.f=5;s.t=0}s.agizda=1}
 else if(s.f===2){p=D.din;s.bek-=dt;if(s.bek<=0){s.f=3;s.t=0}ek=Math.sin(t*1.1)*.002}
 else if(s.f===3){p=poz(D.din,D.agz,smooth(0,.95,t));if(t>1){s.f=4;s.t=0;snd.efekt?.('cek')}}
 else if(s.f===4){p=D.agz;kr=.2+1.9*smooth(0,.4,t)*smooth(1.7,1.4,t);s.boy=Math.max(.05,s.boy-dt*.055);s.kulu=Math.min(1.4,s.kulu+dt*.35);boyla();if(t>1.7){s.f=5;s.t=0}}
 else if(s.f===5){p=poz(D.agz,D.din,smooth(0,.9,t));if(t>1.25){s.f=7;s.t=0;s.pk=0;snd.efekt?.('ufle')}}
 else if(s.f===7){p=D.din;const g=smooth(0,.25,t)*smooth(2.5,1.6,t);s.pk+=dt*150*g;_f.set(0,-.10,-1).applyQuaternion(cam.quaternion);while(s.pk>1){s.pk--;_a.set((Math.random()-.5)*.016,-.062,-.085).applyQuaternion(cam.quaternion).add(cam.position);const v=.75+Math.random()*.65,r=()=>(Math.random()-.5)*.30;us(_a.x,_a.y,_a.z,_f.x*v+r(),_f.y*v+r()*.7+.04,_f.z*v+r(),3.4+Math.random()*2.8,.030,.55+Math.random()*.60,.24,1.10)}
  if(t>2.8){if(s.boy<.16){s.f=8;s.t=0}else{s.f=2;s.t=0;s.bek=4.5+Math.random()*5.5;if(s.kulu>1){s.kulu=.15;boyla();ek=.01}}}}
 else if(s.f===8){p=poz(D.din,D.alt,smooth(.25,1.0,t));if(!s.at&&t>.22){s.at=1;for(let i=0;i<8;i++){_a.set(0,0,0);cg.localToWorld(_a);duman.emit(_a.x,_a.y,_a.z,(Math.random()-.5)*.6,.3*Math.random(),(Math.random()-.5)*.6,.5,.008,.004,1,3,.9,.2,2.5)}cg.visible=false}if(t>1.1){s.f=0;s.at=0;cg.visible=true;K.visible=false;return}}
 const h=Math.sin(MZ.t*1.3)*.0016;kol.position.set(p[0][0],p[0][1]+h+ek,p[0][2]);kol.quaternion.copy(p[1]);
 // ön kol: bilekten aşağıdaki dirseğe uzanır
 if(BL){_a.set(...BL.bilek).sub(_c.set(...BL.ci)).applyQuaternion(kol.quaternion).add(kol.position);bil.position.copy(_a);_b.set(.30,-.60,-.16).sub(_a).normalize();_u.set(1,0,0).applyQuaternion(kol.quaternion);_c.crossVectors(_b,_u).normalize();_u.crossVectors(_c,_b);bil.quaternion.setFromRotationMatrix(_m4.makeBasis(_u,_c,_b))}
 kor.material.emissiveIntensity=kr*3.2*s.yan*(.85+.15*Math.sin(MZ.t*31)*Math.sin(MZ.t*17));korI.intensity=kr*.010*s.yan;
 alev.visible=al>.01;if(al>.01){_b.set(0,0,s.uc);cg.localToWorld(_b);K.worldToLocal(_b);alev.position.set(_b.x,_b.y-.020,_b.z-.002);alev.material.uniforms.k.value=al;alI.position.copy(alev.position).add(_c.set(0,.02,.03));alI.intensity=al*.010*(.9+.1*Math.sin(MZ.t*40))}else alI.intensity=0;
 if(s.yan&&cg.visible){s.w=(s.w||0)+dt*(s.f===4?16:38);while(s.w>1){s.w--;_b.set(0,0,s.uc);cg.updateWorldMatrix(true,false);cg.localToWorld(_b);const q=MZ.t;us(_b.x,_b.y+.002,_b.z,Math.sin(q*1.1)*.022+Math.sin(q*3.1)*.010,.085+Math.random()*.02,Math.cos(q*.9)*.020+.012,2.6+Math.random()*1.4,.0050,.105,.44,1.12)}}}
export const kapat=()=>{MZ.ac=0;MZ.hizli=0;if(SG.f>1&&SG.f<8)SG.f=8,SG.t=0;else if(SG.f===1){SG.f=0;K.visible=false}};
/* arabanın dışında ayakta: sürücü kapısının önünde, 1.68 m */
const _o={};export function disGoz(c,S,out){const s=Math.sin(c.h),k=Math.cos(c.h),lx=S.w+.95,lz=S.hl*.55;out.x=c.x+s*lz+k*lx;out.z=c.z+k*lz-s*lx;out.y=yer(out.x,out.z,_o).y+1.66;return out}

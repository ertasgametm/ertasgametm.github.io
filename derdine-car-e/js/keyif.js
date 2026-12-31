// Manzara modu: dururken etrafa bakma, arabadan inme, sigara
import {THREE,scene,U,particles,clamp,lerp,smooth} from './world.js';
import {yer,HV,SEY,GC} from './open.js';
import * as snd from './audio.js';
import {al} from './yukle.js';
const base=new URL('../m/',import.meta.url).href;
export const MZ={ac:0,dis:0,hizli:0,yaw:0,pitch:0,ty:0,tp:0,t:0};
export const duman=particles(420,false,1);
/* ---- el modeli ---- */
export const EL=al('el.bin').then(({b,O,H})=>{const R={};for(const k in H){if(k==='flt')continue;const e=H[k],f=q=>new Float32Array(b,O+e[q][0],e[q][1]),g=new THREE.BufferGeometry(),p=f('p'),a=f('a'),v=p.length/3,uv=new Float32Array(v*2),is=new Float32Array(v*4),c=new Float32Array(v*3);for(let i=0;i<v;i++){uv[i*2]=(p[i*3]+p[i*3+2]*.6)*3.2;uv[i*2+1]=(p[i*3+1]+p[i*3+2]*.4)*3.2;const s=a[i];is[i*4]=.35+.65*s;is[i*4+1]=.05+.26*s*s;c[i*3]=c[i*3+1]=c[i*3+2]=.25+.75*s}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(f('n'),3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('isk',new THREE.BufferAttribute(is,4));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(b,O+e.i[0],e.i[1]),1));R[k]=g}return R}).catch(()=>null);
/* ---- sigara ---- */
const K=new THREE.Group();K.visible=false;scene.add(K);const kol=new THREE.Group();K.add(kol);
const TLd=new THREE.TextureLoader(),dN=TLd.load(base+'d_deri_n.jpg');dN.wrapS=dN.wrapT=THREE.RepeatWrapping;dN.repeat.set(4.2,4.2);
const mE=new THREE.MeshStandardMaterial({color:0x24160e,roughness:.52,normalMap:dN,normalScale:new THREE.Vector2(1.1,1.1),vertexColors:true}),mK=new THREE.MeshStandardMaterial({color:0x1b2230,roughness:.95,vertexColors:true});
EL.then(R=>{if(!R)return;kol.add(new THREE.Mesh(R.sig_el,mE),new THREE.Mesh(R.sig_kol,mK))});
const cg=new THREE.Group(),cy=(r,h,c,o={})=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,18,1),new THREE.MeshStandardMaterial({color:c,roughness:.8,...o}));m.rotation.x=Math.PI/2;m.scale.y=h;return m};
const fil=cy(.00405,.024,0xc58a4e),hal=cy(.00412,.0014,0xb8963e,{metalness:.6,roughness:.35}),kgt=cy(.00395,.056,0xf1efe9),kul=cy(.0036,.008,0x6f6c69),kor=cy(.0038,.0022,0x2a0a04,{emissive:0xff4a12,emissiveIntensity:0}),korI=new THREE.PointLight(0xff7a30,0,.8,2);cg.add(fil,hal,kgt,kul,kor,korI);cg.position.set(0,.004,.0);kol.add(cg);
const alev=new THREE.Mesh(new THREE.PlaneGeometry(.016,.042).translate(0,.018,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:U.time,k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float time,k;void main(){vec2 p=(u-vec2(.5,0.))*vec2(2.,1.);p.x+=sin(time*23.+p.y*7.)*.10*p.y;float w=.52*pow(max(0.,1.-p.y),.75)*smoothstep(0.,.16,p.y+.04);float a=smoothstep(w,w*.25,abs(p.x));vec3 c=mix(vec3(.12,.25,1.),vec3(1.,.55,.14),smoothstep(.04,.24,p.y));c=mix(c,vec3(1.,.9,.6),smoothstep(w*.7,0.,abs(p.x))*smoothstep(.12,.35,p.y));gl_FragColor=vec4(c*a*k*3.2,1.);}'})),alI=new THREE.PointLight(0xffa050,0,1.3,2);alev.visible=false;K.add(alev,alI);
export const SG={f:0,t:0,boy:1,yan:0,bek:0,once:0,cek:0};
const boyla=()=>{const L=.054*SG.boy+.002;fil.position.z=-.012;hal.position.z=.0005;kgt.scale.y=L;kgt.position.z=L/2+.001;kul.scale.y=.003+.007*SG.kulu;kul.position.z=L+kul.scale.y/2;kor.position.z=L+.001;korI.position.z=L+.006;SG.uc=L+.004};SG.kulu=.3;SG.uc=.06;boyla();
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_f=new THREE.Vector3(),_u=new THREE.Vector3(),isk=[1,1,1];
/* el duruşları: kameraya göre [x,y,z, rx,ry,rz] */
const DUR={alt:[.21,-.42,-.40,.15,-.30,.10],din:[.118,-.088,-.330,-.30,-.30,.42],agz:[.002,-.0700,-.122,.16,-.05,1.20]};const poz=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
export function sigara(){if(SG.f===0){SG.f=1;SG.t=0;SG.boy=1;SG.kulu=0;SG.yan=0;SG.ses=0;boyla();snd.efekt?.('zippo')}else if(SG.f===2)SG.bek=0;else if(SG.f===8)return}
export function sigaraAt(){if(SG.f>1&&SG.f<8){SG.f=8;SG.t=0}}
const us=(x,y,z,vx,vy,vz,l,a,b,al,g)=>duman.emit(x,y,z,vx,vy,vz,l,a,b,al,isk[0]*g,isk[1]*g,isk[2]*g,-.035);
export function keyif(dt,cam,ic){const P=HV.P;if(P)for(let i=0;i<3;i++)isk[i]=Math.min(1.1,(P.am[i]*1.35+P.sc[i]*.38)*(ic?.62:1)+.012);duman.step(dt);if(!SG.f){K.visible=false;return}SG.t+=dt;K.visible=true;K.position.copy(cam.position);K.quaternion.copy(cam.quaternion);
 const s=SG,D=DUR,t=s.t;let p=D.din,ek=0,kr=.16,al=0;s.agizda=0;
 if(s.f===1){p=poz(D.alt,D.agz,smooth(0,1.0,t));const on=t>1.45&&t<3.1;al=on?smooth(1.45,1.6,t)*smooth(3.1,2.95,t):0;kr=t>1.9?smooth(1.9,2.3,t)*1.5:0;s.yan=t>2?1:0;if(t>2.2&&t<3.2)s.cek=1;if(t>3.4){s.f=5;s.t=0}s.agizda=1}
 else if(s.f===2){p=D.din;s.bek-=dt;if(s.bek<=0){s.f=3;s.t=0}ek=Math.sin(t*1.1)*.002}
 else if(s.f===3){p=poz(D.din,D.agz,smooth(0,.95,t));if(t>1){s.f=4;s.t=0;snd.efekt?.('cek')}}
 else if(s.f===4){p=D.agz;kr=.2+1.9*smooth(0,.4,t)*smooth(1.7,1.4,t);s.boy=Math.max(.05,s.boy-dt*.055);s.kulu=Math.min(1.4,s.kulu+dt*.35);boyla();if(t>1.7){s.f=5;s.t=0}}
 else if(s.f===5){p=poz(D.agz,D.din,smooth(0,.9,t));if(t>1.25){s.f=7;s.t=0;s.pk=0;snd.efekt?.('ufle')}}
 else if(s.f===7){p=D.din;const g=smooth(0,.25,t)*smooth(2.0,1.2,t);s.pk+=dt*72*g;_f.set(0,-.10,-1).applyQuaternion(cam.quaternion);while(s.pk>1){s.pk--;_a.set((Math.random()-.5)*.016,-.062,-.085).applyQuaternion(cam.quaternion).add(cam.position);const v=.75+Math.random()*.65,r=()=>(Math.random()-.5)*.30;us(_a.x,_a.y,_a.z,_f.x*v+r(),_f.y*v+r()*.7+.04,_f.z*v+r(),2.6+Math.random()*2.2,.035,.42+Math.random()*.40,.15,1)}
  if(t>2.3){if(s.boy<.16){s.f=8;s.t=0}else{s.f=2;s.t=0;s.bek=4.5+Math.random()*5.5;if(s.kulu>1){s.kulu=.15;boyla();ek=.01}}}}
 else if(s.f===8){p=poz(D.din,D.alt,smooth(.25,1.0,t));if(!s.at&&t>.22){s.at=1;for(let i=0;i<8;i++){_a.set(0,0,0);cg.localToWorld(_a);duman.emit(_a.x,_a.y,_a.z,(Math.random()-.5)*.6,.3*Math.random(),(Math.random()-.5)*.6,.5,.008,.004,1,3,.9,.2,2.5)}cg.visible=false}if(t>1.1){s.f=0;s.at=0;cg.visible=true;K.visible=false;return}}
 const h=Math.sin(MZ.t*1.3)*.0016;kol.position.set(p[0],p[1]+h+ek,p[2]);kol.rotation.set(p[3],p[4],p[5]);
 // sigaranın ucu hep ağızdan dışarı bakar
 cg.rotation.set(-.55*(s.ei=lerp(s.ei||0,s.f===2||s.f===7||s.f===8?1:0,1-Math.exp(-dt*5))),0,0);
 kor.material.emissiveIntensity=kr*3.2*s.yan*(.85+.15*Math.sin(MZ.t*31)*Math.sin(MZ.t*17));korI.intensity=kr*.010*s.yan;
 alev.visible=al>.01;if(al>.01){_b.set(0,0,s.uc);cg.localToWorld(_b);K.worldToLocal(_b);alev.position.set(_b.x,_b.y-.020,_b.z-.002);alev.material.uniforms.k.value=al;alI.position.copy(alev.position).add(_c.set(0,.02,.03));alI.intensity=al*.010*(.9+.1*Math.sin(MZ.t*40))}else alI.intensity=0;
 if(s.yan&&cg.visible){s.w=(s.w||0)+dt*(s.f===4?7:17);while(s.w>1){s.w--;_b.set(0,0,s.uc);cg.updateWorldMatrix(true,false);cg.localToWorld(_b);const q=MZ.t;us(_b.x,_b.y+.002,_b.z,Math.sin(q*1.1)*.022+Math.sin(q*3.1)*.010,.085+Math.random()*.02,Math.cos(q*.9)*.020+.012,1.9+Math.random(),.0055,.075,.30,1.05)}}}
export const kapat=()=>{MZ.ac=0;MZ.hizli=0;if(SG.f>1&&SG.f<8)SG.f=8,SG.t=0;else if(SG.f===1){SG.f=0;K.visible=false}};
/* arabanın dışında ayakta: sürücü kapısının önünde, 1.68 m */
const _o={};export function disGoz(c,S,out){const s=Math.sin(c.h),k=Math.cos(c.h),lx=S.w+.95,lz=S.hl*.55;out.x=c.x+s*lz+k*lx;out.z=c.z+k*lz-s*lx;out.y=yer(out.x,out.z,_o).y+1.66;return out}

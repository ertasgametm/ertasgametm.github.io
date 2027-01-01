// Kalınlığı olan kar: arabanın çevresinde lastiğin oyduğu örtü, yol kenarı yığınları, çatı karı.
import {THREE,mergeGeometries,clamp,smooth,renderer,U,GOL} from './world.js';
import {acik,D,HV,HAVA,KRO,yer,yakin2,yigin,hp,ht,HN,HS,HRW,BR,YOL2,bol} from './open.js';
import {KCATI} from './hayat.js';

/* ---------- Zemin tablosu: yarım metrede bir yükseklik, yol koordinatı, kar tutar mı ---------- */
const NG=96,H=.5,A1=new Float32Array(NG*NG*4),A2=new Float32Array(NG*NG*4);
const dt=a=>{const t=new THREE.DataTexture(a,NG,NG,THREE.RGBAFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t};
const T1=dt(A1),T2=dt(A2),m96=i=>((i%NG)+NG)%NG,_o={};
let gi=1e9,gj=1e9;
function hucre(i,j){const x=i*H,z=j*H,k=(m96(j)*NG+m96(i))*4;yer(x,z,_o);const q=_o.q,kop=q.s>BR[0]-12&&q.s<BR[1]+12;let l=9999,s=0;
 if(q.d<HRW+4){l=q.l;s=q.s2}else{const r=_o.r||yakin2(x,z);if(r.d<8){l=1000+r.l}}
 A1[k]=kop&&q.d>HRW?.02:_o.y;A1[k+1]=l;A1[k+2]=s;A1[k+3]=kop&&Math.abs(q.l)>HRW+.1?-6:_o.su>.02?-2:1}
function egim(i,j){const Y=(a,b)=>A1[(m96(b)*NG+m96(a))*4],k=(m96(j)*NG+m96(i))*4,gx=(Y(i+1,j)-Y(i-1,j))/(2*H),gz=(Y(i,j+1)-Y(i,j-1))/(2*H);A2[k]=gx;A2[k+1]=gz;const ny=1/Math.sqrt(1+gx*gx+gz*gz);A2[k+2]=Math.min(A1[k+3],smooth(.70,.86,ny))}
function zeminTut(x,z){const i=Math.round(x/H),j=Math.round(z/H);if(i===gi&&j===gj)return;const h=NG/2-1,i0=i-h,i1=i+h,j0=j-h,j1=j+h;
 if(Math.abs(i-gi)>h||Math.abs(j-gj)>h){for(let b=j0;b<=j1;b++)for(let a=i0;a<=i1;a++)hucre(a,b);for(let b=j0+1;b<j1;b++)for(let a=i0+1;a<i1;a++)egim(a,b)}
 else{const o0=gi-h,o1=gi+h,p0=gj-h,p1=gj+h;
  for(let b=j0;b<=j1;b++)for(let a=i0;a<=i1;a++)if(a<o0||a>o1||b<p0||b>p1)hucre(a,b);
  for(let b=j0+1;b<j1;b++)for(let a=i0+1;a<i1;a++)if(a<=o0||a>=o1||b<=p0||b>=p1)egim(a,b)}
 gi=i;gj=j;T1.needsUpdate=T2.needsUpdate=true}

export const zeminOlc=zeminTut;
/* ---------- İz haritası: 40 metrelik kare, araba gittikçe kayar ---------- */
const NI=2048,KM=40,HC=1.25,NC=32;
const iz=new THREE.WebGLRenderTarget(NI,NI,{depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const DM=6000,dP=new Float32Array(DM*18),dU=new Float32Array(DM*18),dG=new THREE.BufferGeometry();dG.setAttribute('position',new THREE.BufferAttribute(dP,3).setUsage(THREE.DynamicDrawUsage));dG.setAttribute('u',new THREE.BufferAttribute(dU,3).setUsage(THREE.DynamicDrawUsage));
const dS=new THREE.Scene(),dC=new THREE.OrthographicCamera(),dM=new THREE.Mesh(dG,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:THREE.DoubleSide,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:`attribute vec3 u;varying vec3 v;void main(){v=u;gl_Position=vec4(position.xy*2.-1.,0.,1.);}`,fragmentShader:`varying vec3 v;void main(){float a=abs(v.x);
 if(v.z>.5){gl_FragColor=vec4(0.,0.,smoothstep(1.,.8,a),1.);return;}
 float n=.5+.28*sin(v.y*9.1+v.x*2.)+.22*sin(v.y*23.7-v.x*5.);float r=1.-smoothstep(.80,1.02+.10*n,a);float dis=smoothstep(-.2,.5,sin(v.y*62.+a*3.2))*smoothstep(.12,.22,abs(a-.33));r*=mix(1.,.80+.20*dis,1.-v.z*2.);
 float g=smoothstep(.85,1.18,a)*smoothstep(1.95,1.25+.3*n,a)*(.35+.75*n);gl_FragColor=vec4(r,g,0.,1.);}`}));
dM.frustumCulled=false;dS.add(dM);let dn=0,ci=1e9,cj=1e9;
/* geçmiş izler: aynı yere dönünce yeniden çizilir */
const GN=7000,GA=new Float32Array(GN*11);let gn=0,gk=0;
const BO=1.95;
function koy(a,o){if(dn>=DM-4)return;const mx=(a[o]+a[o+2]+a[o+4]+a[o+6])/4/KM,mz=(a[o+1]+a[o+3]+a[o+5]+a[o+7])/4/KM,bx=Math.floor(mx),bz=Math.floor(mz),fx=mx-bx,fz=mz-bz,e=.05,X=[0],Z=[0];if(fx<e)X.push(1);if(fx>1-e)X.push(-1);if(fz<e)Z.push(1);if(fz>1-e)Z.push(-1);const bo=a[o+10]>.5?1:BO;
 for(const p of X)for(const q of Z){const w=dn*18,P=k=>[a[o+k*2]/KM-bx+p,a[o+k*2+1]/KM-bz+q],A=P(0),B=P(1),C=P(2),E=P(3);let i=w;for(const[v,u,y]of[[A,-bo,8],[B,bo,8],[C,-bo,9],[C,-bo,9],[B,bo,8],[E,bo,9]]){dP[i]=v[0];dP[i+1]=v[1];dP[i+2]=0;dU[i]=u;dU[i+1]=a[o+y];dU[i+2]=a[o+10];i+=3}dn++}}
const ic=(x,z)=>Math.abs(x-ci*HC)<20.5&&Math.abs(z-cj*HC)<20.5;
/* bir tekerleğin yere bastığı parça. h: tekerleğin yönü */
const SON=new Map(),_a=new Float32Array(11);
export function bas(id,x,z,h,w,kay=0,tur=0){let L=SON.get(id);if(!L||Math.hypot(x-L.x,z-L.z)>3){const s=Math.sin(h),k=Math.cos(h),e=[k*w,-s*w];if(!L){SON.set(id,L={v:0})}Object.assign(L,{x:x-s*.13,z:z-k*.13,e,c:0});L.ex=L.x;L.ez=L.z;L.ee=e;L.ev=L.v}
 const dx=x-L.x,dz=z-L.z,d=Math.hypot(dx,dz);if(d<.045)return;const nx=dz/d,nz=-dx/d,s=Math.sin(h),k=Math.cos(h),g=w*Math.abs(nx*k-nz*s)+.17*Math.abs(nx*s+nz*k)*(tur?0:1),yon=nx*L.e[0]+nz*L.e[1]<0?-1:1,e=[nx*yon*g,nz*yon*g],b=tur?1:BO,v=L.v+d;
 const yaz=(a,o,x0,z0,e0,v0,x1,z1,e1,v1)=>{a[o]=x0-e0[0]*b;a[o+1]=z0-e0[1]*b;a[o+2]=x0+e0[0]*b;a[o+3]=z0+e0[1]*b;a[o+4]=x1-e1[0]*b;a[o+5]=z1-e1[1]*b;a[o+6]=x1+e1[0]*b;a[o+7]=z1+e1[1]*b;a[o+8]=v0;a[o+9]=v1;a[o+10]=tur?1:clamp(kay,0,.49)};
 if(ic(x,z)){yaz(_a,0,L.x,L.z,L.e,L.v,x,z,e,v);koy(_a,0)}
 if(Math.hypot(x-L.ex,z-L.ez)>.32||nx*L.ee[0]+nz*L.ee[1]<.8*Math.hypot(...L.ee)){yaz(GA,gk*11,L.ex,L.ez,L.ee,L.ev,x,z,e,v);gk=(gk+1)%GN;gn=Math.min(GN,gn+1);L.ex=x;L.ez=z;L.ee=e;L.ev=v}
 L.x=x;L.z=z;L.e=e;L.v=v>400?0:v}
export const kaldir=id=>SON.delete(id);
export function temizle(){U.ortu.value.z=0;SON.clear();gn=gk=0;dn=0;ci=1e9}
const _cc=new THREE.Color();
function izTut(x,z){const i=Math.round(x/HC),j=Math.round(z/HC),R=renderer,hedef=R.getRenderTarget(),ac=R.autoClear,ca=R.getClearAlpha();R.getClearColor(_cc);const px=NI/NC,h=NC/2,di=i-ci,dj=j-cj;
 if(di||dj){R.setClearColor(0,0);const sil=(a,b,w,q)=>{iz.scissorTest=true;iz.scissor.set(a*px,b*px,w*px,q*px);R.setRenderTarget(iz);R.clear(true,false,false)},mm=k=>((k%NC)+NC)%NC;let F;
  if(Math.abs(di)>=NC||Math.abs(dj)>=NC){sil(0,0,NC,NC);F=()=>true}
  else{const S=[];for(let a=1;a<=Math.abs(di);a++){const c=di>0?ci+h-1+a:ci-h-a;sil(mm(c),0,1,NC);S.push([0,c])}for(let a=1;a<=Math.abs(dj);a++){const c=dj>0?cj+h-1+a:cj-h-a;sil(0,mm(c),NC,1);S.push([1,c])}F=(X,Z)=>S.some(([t,c])=>{const v=(t?Z:X)/HC;return v>c-.6&&v<c+1.6})}
  iz.scissorTest=false;ci=i;cj=j;R.setClearColor(_cc,ca);
  for(let k=0;k<gn;k++){const o=k*11,X=(GA[o]+GA[o+6])/2,Z=(GA[o+1]+GA[o+7])/2;if(ic(X,Z)&&F(X,Z))koy(GA,o)}}
 if(dn){for(const a of[dG.attributes.position,dG.attributes.u]){a.clearUpdateRanges();a.addUpdateRange(0,dn*18);a.needsUpdate=true}dG.setDrawRange(0,dn*6);R.autoClear=false;R.setRenderTarget(iz);R.render(dS,dC);R.autoClear=ac;dn=0}
 R.setRenderTarget(hedef)}

/* ---------- Örtünün kendisi ---------- */
const YR=19.2;
function ag(n){const P=[],I=[],f=u=>YR*u*(.24+.76*u*u);for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(f(i/n*2-1),0,f(j/n*2-1));for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1,m=(k)=>Math.hypot(P[k*3],P[k*3+2]);if(Math.min(m(a),m(b),m(a+1),m(b+1))>YR)continue;(i+j)%2?I.push(a,b,a+1,a+1,b,b+1):I.push(a,b,b+1,a,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);return g}
const K={tG:{value:T1},tE:{value:T2},tIz:{value:iz.texture},mrk:{value:new THREE.Vector3()},arb:{value:new THREE.Vector4()},arH:{value:new THREE.Vector2(.95,2.3)}};
const ORT=`
uniform sampler2D tG,tE,tIz;uniform vec3 mrk;
float kal(float d,vec4 t){return d*(1.-.34*t.b*(1.-t.r))*(1.-.83*t.r)+min(d,.10)*.42*t.g*(1.-t.r);}`;
export const ortu=new THREE.Mesh(ag(148),new THREE.ShaderMaterial({uniforms:{...U,...D,...K},vertexShader:`uniform sampler2D tN,tY2,tKr;uniform vec4 kar;${ORT}${KRO}
varying vec3 w,nZ;varying vec2 q;varying float vM,vR,vC;
void main(){vec2 p=position.xz+mrk.xz;vec2 g=p/${H.toFixed(2)};ivec2 b=ivec2(floor(g));vec2 f=g-vec2(b);float y=0.,W=0.,M=0.;vec3 e=vec3(0.);vec2 L=vec2(0.);
 ivec2 ny=ivec2(floor(g+.5));vec4 N0=texelFetch(tG,((ny%${NG})+${NG})%${NG},0);float kod=abs(N0.y)<500.?0.:N0.y<5000.?1.:2.,yo=0.;
 for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1),c=(((b+o)%${NG})+${NG})%${NG};float k=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y);vec4 a=texelFetch(tG,c,0),d=texelFetch(tE,c,0);y+=k*a.x;e+=k*d.xyz;float kd=abs(a.y)<500.?0.:a.y<5000.?1.:2.;if(kd==kod&&abs(a.z-N0.z)<60.){L+=k*a.yz;W+=k;}yo+=k*(kd<.5?1.-smoothstep(${(HRW-.25).toFixed(2)},${(HRW+.35).toFixed(2)},abs(a.y)):kd<1.5?1.-smoothstep(3.55,4.05,abs(a.y-1000.)):0.);}
 q=W>.001?L/W:N0.yz;if(kod>.5&&kod<1.5)q.x-=1000.;vC=kod;vR=yo;vM=e.z;nZ=vec3(-e.x,1.,-e.y);
 float r=length(position.xz),m=1.-smoothstep(14.,${(YR-.3).toFixed(1)},r);float kr=vR>.01?(kod<.5?krOto(p,q):krKoy(p,q.x)):1.;
 vec4 t=textureLod(tIz,p/${KM}.,0.);t*=smoothstep(14.,8.,r);float d=mix(.165,.075*kr,vR)*clamp(vM,0.,1.);vec2 rp=mat2(.83,.56,-.56,.83)*p;float tm=(textureLod(tKr,rp*.061+.3,2.).z-.5)*.11*(1.-vR)*clamp(vM,0.,1.)*(1.-t.r);
 w=vec3(p.x,y+(kal(d,t)+tm)*m-(1.-m)*.05,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
fragmentShader:GOL+HAVA+`varying vec3 w,nZ;varying vec2 q;varying float vM,vR,vC;uniform sampler2D tN,tY2;uniform float bK,time;uniform vec4 arb;uniform vec2 arH;${KRO}${ORT}
void main(){if(vM<.03)discard;vec3 V=cameraPosition-w;float D=length(V);V/=D;float r=length(w.xz-mrk.xz),m=1.-smoothstep(14.,${(YR-.3).toFixed(1)},r),yR=smoothstep(.3,.7,vR);
 float kr=vR>.01?(vC<.5?krOto(w.xz,q):krKoy(w.xz,q.x)):1.;kr=mix(1.,kr,yR);float d=mix(.165,.075*kr,vR)*clamp(vM,0.,1.)*m;if(d<mix(.004,.011,yR))discard;
 vec2 u=w.xz/${KM}.;const float e=.024;vec4 t=texture2D(tIz,u),tx=texture2D(tIz,u+vec2(e/${KM}.,0.)),tz=texture2D(tIz,u+vec2(0.,e/${KM}.));float h0=kal(d,t);vec2 g=vec2(kal(d,tx)-h0,kal(d,tz)-h0)/e;
 if(yR>.01&&D<16.){const float o=.05;vec3 qx=dFdx(w);vec2 kg;if(vC<.5){vec2 bx=vec2(dFdx(q.x),dFdy(q.x)),by=vec2(dFdx(q.y),dFdy(q.y));vec3 qy=dFdy(w);float dt=qx.x*qy.z-qy.x*qx.z;vec2 lx=abs(dt)>1e-9?vec2(bx.x*qy.z-bx.y*qx.z,qx.x*bx.y-qy.x*bx.x)/dt:vec2(0.);lx/=max(length(lx),1e-3);vec2 ly=vec2(lx.y,-lx.x);kg=vec2(krOto(w.xz+vec2(o,0.),q+o*vec2(lx.x,ly.x)),krOto(w.xz+vec2(0.,o),q+o*vec2(lx.y,ly.y)));}else kg=vec2(krKoy(w.xz+vec2(o,0.),q.x),krKoy(w.xz+vec2(0.,o),q.x));g+=clamp((kg-kr)/o*.075,-1.3,1.3)*yR*(1.-t.r)*smoothstep(16.,9.,D);}g=clamp(g,-2.4,2.4);
 vec3 kd=karDok(w.xz,D),kz=texture2D(tKz,w.xz*.5).rgb;float ky=clamp(t.g*(1.-t.r)*1.3+t.r*.35,0.,1.);
 vec3 N=normalize(normalize(nZ)*1.0+vec3(-g.x+kd.x*mix(.85,.45,yR)+(kz.x-.5)*1.7*ky,0.,-g.y+kd.y*mix(.85,.45,yR)+(kz.y-.5)*1.7*ky));
 float SH=gol(w)*bulut(tN,w.xz,time,bK);
 if(D<18.){vec2 sy=normalize(kSun.xz);float te=kSun.y/max(length(kSun.xz),.05);float a=0.;for(int i=1;i<=3;i++){float s=float(i)*.075;a=max(a,kal(d,texture2D(tIz,u+sy*s/${KM}.))-h0-s*te);}SH*=1.-.85*smoothstep(.0,.022,a);}
 vec2 ap=w.xz-arb.xy;vec2 al=abs(vec2(ap.x*arb.w-ap.y*arb.z,ap.x*arb.z+ap.y*arb.w))-arH;float ad=length(max(al,0.))+min(max(al.x,al.y),0.);float ao=1.-.78*smoothstep(.55,-.45,ad);
 float hh=mix(kd.z,.35+.5*kd.z+.15*kr,yR)-t.r*.42+t.g*(1.-t.r)*(kz.z-.2)*.5;vec3 c=karIsik(w,N,clamp(hh,0.,1.),SH,V,D);
 if(vC<.5&&vR>.01){float s0=mod(q.y+22.5,45.)-22.5,L=exp(-(((abs(q.x)-10.5)*(abs(q.x)-10.5))/120.+s0*s0/210.))*1.25*lbK(q.y);vec3 trf=vec3(0.);for(int i=0;i<6;i++){vec2 k=w.xz-tl[i].xy;float f=clamp(dot(k,tl[i].zw),-90.,200.),l=k.x*tl[i].w-k.y*tl[i].z;trf+=vec3(.95,.95,1.)*exp(-l*l/(1.6+f*f*.045))*exp(-f*.06)*smoothstep(1.6,5.,f)*1.25+vec3(1.,.03,.02)*exp(-l*l*.45-(f+3.4)*(f+3.4)*.20)*.75;}c+=vec3(.70,.73,.80)*(vec3(1.,.71,.42)*L*lamp*2.5*.21*(.55+.45*N.y+dot(N.xz,vec2(.5)))+trf*lamp*.55)*vR;c*=mix(vec3(1.),kirK(w.xz,q),vR);}
 c*=mix(vec3(1.),mix(vec3(.74,.70,.66),vec3(1.),smoothstep(.2,.9,kr)),yR);c*=mix(vec3(1.),mix(vec3(.80,.82,.86),vec3(.40,.405,.42),yR),smoothstep(.35,.95,t.r));
 gl_FragColor=vec4(sis(c*ao,-V,D),1.);}`}));
ortu.frustumCulled=false;ortu.layers.set(1);ortu.visible=false;acik.add(ortu);

/* ---------- Yığınlar ve çatı karı (kış ilk açılınca kurulur) ---------- */
const karM=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...D},vertexShader:`varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:GOL+HAVA+`varying vec3 w,n;uniform sampler2D tN;uniform float bK,time;void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec3 n0=normalize(n);if(n0.y<0.)n0=-n0;vec3 kd=karDok(w.xz,D),kz=texture2D(tKz,w.xz*.5+w.y*.3).rgb;vec3 N=normalize(n0+vec3(kd.x*.6+(kz.x-.5)*.9*smoothstep(50.,6.,D),0.,kd.y*.6+(kz.y-.5)*.9*smoothstep(50.,6.,D)));vec3 c=karIsik(w,N,clamp(kd.z*.6+kz.z*.4+.05,0.,1.),gol(w+n0*.06)*bulut(tN,w.xz,time,bK),V,D);gl_FragColor=vec4(sis(c,-V,D),1.);}`});
const kisG=new THREE.Group();acik.add(kisG);let kuruldu=false;const PAR=[];
function serit(n,ad,nok,rows){const P=[],I=[],m=rows.length,G=[];for(let i=0;i<=n;i++){const[p,t]=nok(i);for(const l of rows){const x=p.x-t.z*l,z=p.z+t.x*l;yer(x,z,_o);const h=_o.yig||0;P.push(x,_o.y-(h<.03?.10:0),z);G.push(h)}}
 for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;if(Math.max(G[a],G[b],G[a+1],G[b+1])<.03)continue;I.push(a,a+1,b,b,a+1,b+1)}if(!I.length)return;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();ekle(g)}
function ekle(g){const m=new THREE.Mesh(g,karM);m.layers.set(1);kisG.add(m);bol(m,260)}
function kur(){kuruldu=true;const a=new THREE.Vector3(),t=new THREE.Vector3(),ks=3,R1=[-1.45,-1.0,-.6,-.15,.35,.9,1.5,2.3,3.6].map(v=>v+HRW);
 for(const s of[-1,1])serit(HN*ks,1,i=>{const k=Math.floor(i/ks)%HN,f=i/ks-Math.floor(i/ks),b=(k+1)%HN;return[a.copy(hp[k]).lerp(hp[b],f),t.copy(ht[k]).lerp(ht[b],f)]},s>0?R1:R1.map(v=>-v).reverse());
 const R2=[3.7,4.05,4.4,4.8,5.3,5.8,6.5];for(const y of YOL2){const n=(y.kp?y.N:y.N-1);for(const s of[-1,1])serit(n*4,1,i=>{const k=Math.floor(i/4)%y.N,f=i/4-Math.floor(i/4),b=y.kp?(k+1)%y.N:Math.min(y.N-1,k+1);return[a.copy(y.p[k]).lerp(y.p[b],f),t.copy(y.t[k]).lerp(y.t[b],f)]},s>0?R2:R2.map(v=>-v).reverse())}
 {const g=mergeGeometries(KCATI);g.computeVertexNormals();ekle(g)}
 for(const m of kisG.children)PAR.push(m)}
/* mevsim değişince */
export function mevsim(k){temizle();gi=1e9;kisG.visible=!!k;ortu.visible=false;if(k&&!kuruldu)kur()}
let say=0;
/* her karede, çizimden önce */
export function karKare(x,z,h,S,acikMi,kam){if(HV.kar&&!(say++%10))for(const m of PAR){const b=m.geometry.boundingSphere;m.visible=Math.hypot(b.center.x-kam.x,b.center.z-kam.z)-b.radius<650}
 ortu.visible=!!(HV.kar&&acikMi);U.ortu.value.set(x,z,ortu.visible?1:0);if(!ortu.visible){dn=0;return}
 const s=Math.sin(h),k=Math.cos(h),cx=x-s*1.2,cz=z-k*1.2;zeminTut(cx,cz);izTut(cx,cz);K.mrk.value.set(cx,0,cz);U.ortu.value.set(cx,cz,1);K.arb.value.set(x,z,s,k);K.arH.value.set(S.w-.08,S.hl-.12)}

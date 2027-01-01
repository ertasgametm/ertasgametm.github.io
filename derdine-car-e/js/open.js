// Açık yol: kapalı devre çok şeritli otoyol, açık arazi, orman, deniz üstü asma köprü, trafik, çarpışma.
import {THREE,mergeGeometries,scene,renderer,clamp,lerp,smooth,canvasTex,noiseTex,softTex,U,FOG,hemi,sunL,nightEnv,rnd,gol,GOL,lens,Q} from './world.js';
import {al} from './yukle.js';
import {MODELS,RENK,TRAF,TRU,trafficMesh} from './cars.js';
import * as ISK from './isik.js';

/* ---------- Ölçüler ---------- */
export const L0=2.7,LW=3.75,LN=5;              // iç çizgi, şerit eni, yön başına şerit
const KN=L0+LW*LN,HRW=24.9;                    // dış çizgi, korkuluk
export const serit=k=>L0+LW*(k+.5);
export const acik=new THREE.Group();acik.visible=false;scene.add(acik);
const base=new URL('../m/',import.meta.url).href,TL=new THREE.TextureLoader();
const dok=(f,srgb,cb)=>{const t=TL.load(base+f,cb);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const V3=()=>new THREE.Color();
export const D={day:{value:1},lamp:{value:0},sun:{value:new THREE.Vector3(-.5,.62,-.4).normalize()},sunC:{value:V3()},amb:{value:V3()},fogD:{value:.0003},tSky:{value:null},skR:{value:0},skK:{value:V3().setScalar(1)},tl:{value:Array.from({length:6},()=>new THREE.Vector4(1e5,1e5,0,1))},tY:{value:dok('y_tane.jpg')},tYn:{value:dok('y_tane_n.jpg')},tY2:{value:dok('y_buyuk.jpg')},bK:{value:1},kar:U.kar,hp3:U.hp3,hd3:U.hd3,farK:U.farK,farR:U.farR,kuyK:U.kuyK,kut:{value:0},lmp:{value:Array.from({length:4},()=>new THREE.Vector4(0,-99,0,0))},tKr:{value:dok('kar.jpg')},tKz:{value:dok('kar2.jpg')},kSun:{value:null},kSunC:{value:null},kAmb:{value:null},tSky2:{value:null},skR2:{value:0},skK2:{value:V3().setScalar(1)},skM:{value:0},lmq:{value:Array.from({length:8},()=>new THREE.Vector4(0,-99,0,0))},uzK:{value:0},sb:{value:0},ruK:{value:0},krA:{value:.6},oyA:{value:new THREE.Vector4(0,0,0,1)},oyB:{value:new THREE.Vector3(.9,2.2,0)}};
D.kSun=D.sun;D.kSunC=D.sunC;D.kAmb=D.amb;
const HAVA=`
uniform sampler2D tSky,tSky2;uniform float skR2,skM;uniform vec3 skK2;uniform float skR,fogD,farK,kut,kuyK,uzK,sb,ruK;uniform vec3 skK,hp3,hd3,farR;uniform vec4 kar;
vec3 karR(vec3 w,float n){float h=fract(sin(dot(floor(w.xz*9.),vec2(12.98,78.23)))*43758.5);return vec3(.60,.65,.745)*(.84+.28*n)+step(.988,h)*.18;}
vec3 farI(vec3 w,vec3 N){if(farK<.01)return vec3(0.);vec3 kr_=vec3(0.);{vec3 K=w-(hp3-hd3*4.75);float g=dot(K,-hd3),q=length(K);if(g>0.&&q<16.)kr_=vec3(1.,.05,.03)*kuyK*.75*smoothstep(16.,3.,q)*smoothstep(-.1,.9,g/q)/(1.+q*q*.10)*max(dot(N,-K/q)*.6+.4,0.);}vec3 y=normalize(vec3(hd3.z,0.,-hd3.x));float T=0.;vec3 o0=w-hp3;if(dot(o0,hd3)<.2)return kr_;for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 Q=o0-y*s*.60;float e=length(Q);Q/=max(e,.01);float fw=dot(Q,hd3);if(fw<.2)continue;float x=dot(Q,y)-s*.010,v=Q.y-hd3.y,h2=x*x;float b=exp(-h2*60.)*1.15*(.45+.55*exp(-pow((v+.030)*15.,2.)))+exp(-h2*8.5)*.62+exp(-h2*2.)*.24;float ce=.013+.030*smoothstep(.0,.13,-x);b*=mix(smoothstep(.011,-.011,v-ce),1.,uzK)*.972+.028;b+=exp(-(h2+v*v)*55.)*1.7*uzK;b*=1.+.13*sin(x*88.+s)*sin(x*37.)*smoothstep(3.,9.,e);T+=b*(26./(e*e*mix(.042,.013,uzK)+e*mix(1.05,.7,uzK)+6.))*smoothstep(.5,2.4,e)*(.30+.70*max(dot(N,-Q),0.));}return kr_+vec3(1.,.965,.90)*farR*farK*T*.70;}
vec3 gok(vec3 d,float lod){float el=asin(clamp(d.y,-1.,1.))*57.29578;vec2 q=vec2(fract(atan(d.z,d.x)*.15915494+.5+skR),clamp((el+4.)/94.,.012,.998));vec3 c=pow(textureLod(tSky,q,lod).rgb,vec3(2.2));c=c/max(1.-c,vec3(.03))*skK;if(skM>.001){q.x=fract(q.x-skR+skR2);vec3 k=pow(textureLod(tSky2,q,lod).rgb,vec3(2.2));c=mix(c,k/max(1.-k,vec3(.03))*skK2,skM);}return c;}
float kuN(sampler2D t,vec2 p){return textureLod(t,p,0.).r*.6+textureLod(t,p*2.3+.3,0.).g*.4;}
vec3 kutup(sampler2D t,vec3 v,float z){if(kut<.01||v.y<.015)return vec3(0.);vec3 c=vec3(0.);float az=atan(v.x,v.z),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int b=0;b<3;b++){float fb=float(b),yb=.13+fb*.15+.10*(textureLod(t,vec2(az*.045+fb*.31,z*.0005+fb*.2),0.).r-.5)*2.+.05*sin(az*(2.3+fb)+z*.03+fb*2.);float h=(v.y-yb)/(.20+.10*fb);if(h<-.12||h>1.6)continue;float ray=textureLod(t,vec2(az*(.42+.1*fb)+z*.0011,fb*.37+z*.0006),0.).g*.55+textureLod(t,vec2(az*1.7-z*.0016,fb*.6),0.).r*.45;float pr=smoothstep(.46,.60,textureLod(t,vec2(az*.055+fb*.4+z*.0004,.3+fb*.2),0.).b+.04);float k=smoothstep(-.10,.03,h)*exp(-max(h,0.)*(2.1+2.*ray))*(.25+1.5*smoothstep(.36,.68,ray))*pr;c+=k*mix(vec3(.05,.80,.27),vec3(.46,.09,.30),smoothstep(.25,1.1,h))*(1.-.22*fb);c+=vec3(.55,.10,.16)*pr*exp(-pow((h+.03)/.035,2.))*.30;}
 return c*(.50+.02*j)*kut*smoothstep(.015,.10,v.y);}
uniform vec4 lmq[8],tl[6];uniform float lamp;
/* ıslak yolda yol lambalarının ve araçların uzayan ışığı. p: 0 pürüzsüz su .. 1 nemli asfalt */
vec3 isikYol(vec3 w,vec3 V,vec2 n,float p){vec2 dh=normalize(-V.xz);float ev=asin(clamp(V.y,.001,1.)),s0=mix(.006,.030,p),e0=mix(.05,.26,p);vec3 c=vec3(0.);
 for(int i=0;i<8;i++){vec3 L=lmq[i].xyz-w;float l=length(L.xz);vec2 h=L.xz/l;if(dot(dh,h)<.2)continue;float da=dh.x*h.y-dh.y*h.x+n.x*mix(.5,.25,p),s=s0+.45/l,el=(atan(L.y,l)-ev)*.5+n.y*mix(.6,.35,p);c+=vec3(1.,.74,.46)*lmq[i].w*exp(-da*da/(s*s)-el*el/(e0*e0))*(1.+20./l);}
 for(int i=0;i<6;i++){vec2 q=tl[i].xy-w.xz;float l=length(q);if(l>140.||l<.5)continue;vec2 h=q/l;if(dot(dh,h)<.2)continue;float yo=dot(tl[i].zw,h),da=dh.x*h.y-dh.y*h.x+n.x*mix(.5,.25,p),s=s0*1.2+.9/l,el=(atan(.75,l)-ev)*.5+n.y*mix(.5,.3,p);c+=(yo>0.?vec3(1.,.03,.02)*1.1:vec3(1.,.95,.86)*2.2)*exp(-da*da/(s*s)-el*el/(e0*e0*.5))*smoothstep(140.,60.,l);}
 c*=lamp*smoothstep(.12,.5,lamp)*(.05+.95*pow(1.-V.y,5.));float t=max(c.r,max(c.g,c.b));return c*(1.5*(1.-exp(-t*.9))/max(t,1e-4));}
uniform vec4 lmp[4];vec3 lmpI(vec3 w,vec3 N){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 L=lmp[i].xyz-w;float d=length(L);c+=vec3(1.,.72,.42)*lmp[i].w*max(dot(N,L/max(d,.1)),0.)/(d*d+2.);}return c;}
uniform sampler2D tKr,tKz;uniform vec3 kSun,kSunC,kAmb;
/* kar yüzeyi: xy eğim, z yükseklik. Yakında ince, uzakta büyük tümsekler */
vec3 karDok(vec2 p,float D){vec2 r=mat2(.83,.56,-.56,.83)*p;vec3 a=texture2D(tKr,p*.25).rgb,b=texture2D(tKr,r*.061+.3).rgb,c=texture2D(tKr,p.yx*.0147+.6).rgb;vec2 e=(a.xy-.5)*.80*smoothstep(75.,8.,D)+(mat2(.83,-.56,.56,.83)*(b.xy-.5))*.55*smoothstep(340.,60.,D)+(c.yx-.5)*.55;return vec3(e,.5+(a.z-.5)*.40*smoothstep(75.,8.,D)+(b.z-.5)*.25+(c.z-.5)*.45);}
float kh1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
/* karın ışığı: güneş yumuşak yayılır, çukurlar mavi ve koyu kalır, taneler parlar */
vec3 karIsik(vec3 w,vec3 N,float h,float SH,vec3 V,float D){float nd=dot(N,kSun);vec2 y=normalize(kSun.xz);vec3 alb=mix(vec3(.50,.56,.68),vec3(.70,.725,.775),smoothstep(-.05,.85,h));
 vec3 F=farI(w,N),l=kAmb*2.75*(.42+.58*N.y)*(.70+.38*h)*(1.+.85*dot(N.xz,y))+kSunC*2.7*SH*(max(nd,0.)*.88+.12*smoothstep(-.35,.6,nd))+F+lmpI(w,N);
 vec2 g=floor(w.xz*75.);float t=step(.9945,kh1(g))*step(.55,kh1(g+floor(V.xz*46.)))*smoothstep(13.,2.5,D);return alb*l+t*(kSunC*SH*2.6+F*1.6+kAmb*1.2);}
float bulut(sampler2D t,vec2 p,float z,float k){return 1.-k*smoothstep(.50,.66,textureLod(t,p*.00055+z*.0011,2.).r*.62+textureLod(t,p*.0019+z*.0023,2.).g*.38);}
vec3 sisR(vec3 d){vec3 a=gok(normalize(vec3(d.x,max(d.y,.0)+.025,d.z)),6.);float y=smoothstep(.0009,.0042,fogD);if(y<.01)return a;vec3 b=(gok(normalize(vec3(.3,.45,.9)),9.)+gok(normalize(vec3(-.8,.45,-.2)),9.)+gok(normalize(vec3(.5,.45,-.8)),9.))/3.;return mix(a,b*1.06,y);}
vec3 sis(vec3 c,vec3 d,float D){float f=1.-exp(-pow(D*fogD,1.35));if(f<.004)return c;return mix(c,sisR(d),f);}
`;

/* ---------- Otoyol çizgisi (kapalı) ---------- */
const HP=[[0,-60],[0,500],[0,1050],[20,1500],[230,1960],[700,2200],[1260,2130],[1700,1890],[2160,1900],[2620,1730],[2830,1290],[2700,830],[2760,380],[2560,-60],[2090,-260],[1600,-190],[1130,-330],[620,-520],[180,-450]];
const hc=new THREE.CatmullRomCurve3(HP.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal');hc.arcLengthDivisions=6000;
export const HL=hc.getLength();const HN=Math.round(HL/4),HS=HL/HN,hp=hc.getSpacedPoints(HN).slice(0,HN),ht=hp.map((p,i)=>hp[(i+1)%HN].clone().sub(hp[(i+HN-1)%HN]).normalize());
const mod=s=>((s%HL)+HL)%HL,ds=(a,b)=>{let d=a-b;return d>HL/2?d-HL:d<-HL/2?d+HL:d};
export function hAt(s,o={}){s=mod(s)/HS;const i=Math.floor(s)%HN,f=s-Math.floor(s),j=(i+1)%HN,a=hp[i],b=hp[j],t=ht[i],u=ht[j];o.x=lerp(a.x,b.x,f);o.z=lerp(a.z,b.z,f);o.tx=lerp(t.x,u.x,f);o.tz=lerp(t.z,u.z,f);const l=Math.hypot(o.tx,o.tz);o.tx/=l;o.tz/=l;return o}
export function hLoc(x,z,q={}){let i0=0,n=HN;if(q.i!==undefined){i0=q.i-14;n=29}let bd=1e12,b=0;for(let k=0;k<n;k++){const i=(i0+k+HN)%HN,d=(hp[i].x-x)**2+(hp[i].z-z)**2;if(d<bd){bd=d;b=i}}
  if(q.i!==undefined&&bd>2500){q.i=undefined;return hLoc(x,z,q)}const t=ht[b],dx=x-hp[b].x,dz=z-hp[b].z;q.i=b;q.s=mod(b*HS+dx*t.x+dz*t.z);q.lat=-dx*t.z+dz*t.x;q.tx=t.x;q.tz=t.z;return q}
const o={},BR=[430,1190];                       // köprü (s)
const UST=[1720,3560,5150,6900].filter(s=>s<HL-200);        // üst geçitler
const YAR=[[2350,3150,1],[4250,4950,-1],[6050,6600,1],[6050,6600,-1]]; // kaya yarmaları (s0,s1,taraf)
export const inCity=()=>false;

/* ---------- Yol yüzeyi ---------- */
export const KRO=`
uniform float krA;
float krOto(vec2 p,vec2 q){float a=abs(q.x),li=fract((a-${L0})/${LW}),iy=step(${L0},a)*step(a,${KN});vec3 n1=texture2D(tN,p*.021).rgb,n2=texture2D(tN,p*.13).rgb;float M=texture2D(tY2,vec2(q.x*.071,q.y*.034)).g;float wl=exp(-pow((li-.25)/.085,2.))+exp(-pow((li-.75)/.085,2.));float gn=texture2D(tN,p*.0043+.3).r,gm=texture2D(tN,vec2(q.x*.045,q.y*.0085)).g,bo=1.-krA;
 // az karda yol yer yer açık ve ıslak, çok karda baştan sona örtülü; izler yol boyunca silinip yeniden çıkar
 float iz_=wl*iy*(.35+.9*gm)*bo*(1.25-.35*krA);return smoothstep(.22,.60,.80+.30*krA-.98*iz_*smoothstep(.30,.55,n1.g*.5+gm*.6)-.16*exp(-pow((li-.5)/.2,2.))*iy*n1.r*bo-bo*bo*1.05*smoothstep(.42,.62,gn*.65+n1.b*.42)*smoothstep(${KN}+2.,${KN}-2.5,a)*step(.9,a)+(n2.r-.5)*(.75-.45*krA)+(M-.45)*.5*bo+smoothstep(${KN}-.4,${KN}+.8,a)*.5
  /* açık havada yol küreli: kar yalnız kenarda ve ortada birikir */-(1.-smoothstep(.06,.44,krA))*(1.05+.25*gn)*smoothstep(${KN}+.9,${KN}-1.1,a+(n1.g-.5)*1.4)*smoothstep(.55,1.15,a+(n1.b-.5)*.5));}
vec3 kirK(vec2 p,vec2 q){float a=abs(q.x),li=fract((a-${L0})/${LW}),iy=step(${L0},a)*step(a,${KN}+.5);vec3 n=texture2D(tN,p*.047).rgb,m=texture2D(tN,p*.31).rgb;float wl=exp(-pow((li-.25)/.17,2.))+exp(-pow((li-.75)/.17,2.));float k=iy*clamp(.30+.62*wl+(n.r-.5)*1.1+(m.g-.5)*.5,0.,1.)+smoothstep(${KN}+3.6,${KN}+.4,a)*(1.-iy)*.35*n.g;return mix(vec3(1.),vec3(.50,.475,.455),k);}
float krKoy(vec2 p,float l){float a=abs(l);return smoothstep(.30,.62,texture2D(tN,p*.13).r*.45+texture2D(tY2,p*.061).g*.35+smoothstep(.5,1.9,abs(a-1.9))*.5+.10);}`;
const roadMat=new THREE.ShaderMaterial({uniforms:{...U,...D},side:THREE.DoubleSide,vertexShader:`
varying vec3 w;varying vec2 q;varying vec4 r;uniform mat4 mR;void main(){w=(modelMatrix*vec4(position,1.)).xyz;q=uv;r=mR*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:GOL+HAVA+`
varying vec3 w;varying vec2 q;varying vec4 r;uniform float shN;uniform sampler2D tR,tN,tY,tYn,tY2;uniform float bK,time,wetK,ringK,day;uniform vec3 hp,amb,sun,sunC;uniform vec2 hd;
${KRO}
float ln(float d,float h){float e=fwidth(d)+.006;return smoothstep(e,0.,abs(d)-h)*min(1.,h*2.2/e+.25);}
uniform vec4 oyA;uniform vec3 oyB;
/* oyuncunun arabasının yol lambasından düşen gölgesi: araba üç kat kutu sayılır */
float lmG(vec2 q){vec2 k=q-oyA.xy;if(oyB.z<.5||dot(k,k)>150.)return 1.;float s=1.;for(int i=0;i<2;i++){vec2 L=vec2(sign(oyA.x)*4.6,(floor(oyA.y/45.)+float(i))*45.);float wg=exp(-pow(L.y-oyA.y,2.)/420.),m=0.;for(int j=0;j<3;j++){float h=j==0?.25:j==1?.78:1.32;vec2 p=q+(L-q)*(h/14.)-oyA.xy;p=vec2(p.x*oyA.w-p.y*oyA.z,p.x*oyA.z+p.y*oyA.w);vec2 b=j==2?vec2(oyB.x*.72,oyB.y*.46):oyB.xy;vec2 d=abs(p)-b;float r=length(max(d,0.))+min(max(d.x,d.y),0.);m=max(m,smoothstep(.16+h*.16,-.10,r));}s*=1.-m*.86*wg;}return s;}
void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;float a=abs(q.x),yon=q.x>0.?1.:-1.;
 vec3 n1=texture2D(tN,w.xz*.021).rgb,n2=texture2D(tN,w.xz*.13).rgb,n0=texture2D(tN,w.xz*.0043).rgb;
 float pud=smoothstep(.50,.64,n1.r*.8+n2.g*.22+smoothstep(20.,24.,a)*.08)*wetK;
 vec2 uA=vec2(q.x,q.y)*.42,uB=vec2(q.y,-q.x)*.31+.37;float bA=smoothstep(.42,.58,n2.r);vec3 A=mix(texture2D(tY,uA).rgb,texture2D(tY,uB).rgb,bA),A1=texture2D(tY,vec2(q.y,q.x)*.083+.3).rgb,M=texture2D(tY2,vec2(q.x*.071,q.y*.034)).rgb,M2=texture2D(tY2,w.xz*.0113+.37).rgb;
 // zemin rengi: tane, şerit şerit farklı dökülmüş asfalt, tekerlek izi, dikiş
 float ser=floor((a-${L0})/${LW}),li=fract((a-${L0})/${LW});float dk=fract(sin(dot(vec2(ser*yon,floor(q.y/310.)),vec2(12.9,78.2)))*437.);
 vec3 tn=A/.463;float g=pow(M.g/.486,.24)*pow(M2.g/.486,.30)*mix(1.,A1.g/.463,.14)*(.95+.10*dk);float yk_=smoothstep(16.,3.,D);if(yk_>.01){vec3 A2=texture2D(tY,uA*2.7+.21).rgb/.463;tn=mix(tn,tn*.55+tn*A2*A2*.50,yk_);}vec3 alb=vec3(.0605,.0600,.0592)*mix(vec3(1.),tn*tn*tn,.88)*g;
 float iy=step(${L0},a)*step(a,${KN});float wl=exp(-pow((li-.25)/.085,2.))+exp(-pow((li-.75)/.085,2.));alb*=1.-.085*wl*iy*(.7+.6*n1.g);alb*=1.-.12*exp(-pow((li-.5)/.16,2.))*iy*(.5+.9*n2.r);
 alb*=mix(1.,1.18,smoothstep(${KN}+.2,${KN}+.7,a));float kir=smoothstep(${(24.9-2.0).toFixed(1)},${(24.9-.1).toFixed(1)},a+n2.g*.9-.3);alb=mix(alb,vec3(.115,.098,.076)*(.6+.8*A.g),kir*.62);alb*=1.-.45*exp(-pow((a-${HRW})/.55,2.))-.55*exp(-pow((a-.36)/.7,2.));
 float dik=ln(fract((a-${L0})/${LW}+.5)*${LW}-1.875+.16,.004+.005*n2.b)*iy*smoothstep(26.,10.,D)*smoothstep(.35,.60,n1.b);alb*=1.-.22*dik;
 vec2 yc=vec2(floor((a-${L0})/${LW}),floor(q.y/47.));float yh=fract(sin(dot(yc+yon*3.,vec2(41.3,17.7)))*917.);float ya=step(.93,yh)*step(.12,li)*step(li,.94)*step(.18,fract(q.y/47.))*step(fract(q.y/47.),.30+yh*.4)*iy;alb*=1.-.10*ya;
 float ck=smoothstep(.36,.20,M.g)*smoothstep(.50,.66,n1.g);alb*=1.-.22*ck;alb*=1.-.22*smoothstep(.62,.85,n2.g*.5+M.b*.5)*iy;
 float kr=kar.x>.5?krOto(w.xz,q):0.;
 // çizgiler
 float e=fwidth(q.y);float dm=mod(q.y,15.),kes=smoothstep(0.,e+.02,dm)*smoothstep(6.+e,6.,dm);kes=mix(kes,.4,smoothstep(3.,9.,e));float pa=max(ln(a-${L0},.10),ln(a-${KN},.10));
 for(int k=1;k<${LN};k++)pa=max(pa,ln(a-${L0}-${LW}*float(k),.075)*kes);
 float tir=step(a,${KN}+.62)*step(${KN}+.24,a)*step(.5,fract(q.y*1.7))*smoothstep(1.2,.3,fwidth(q.y*1.7));alb*=1.-.28*tir;
 {float jn=min(abs(q.y-${BR[0]}.),abs(q.y-${BR[1]}.));if(jn<1.){float tk=step(.5,fract(q.x*7.+step(0.,q.y-floor(q.y/10.)*10.)))*.35;alb=mix(alb,vec3(.085,.088,.092)*(.75+tk),smoothstep(e+.02,0.,jn-.09)*smoothstep(1.5,.2,e)*.75);}}
 float asn=smoothstep(.22,.62,A.g*.80+n2.g*.36);alb=mix(alb,vec3(.60,.60,.575)*(.72+.28*A1.b)*(.86+.2*n2.r),pa*mix(.35,1.,asn)*(1.-.6*ck));pud*=1.-.25*pa;
 alb*=mix(1.,.55,max(wetK,kar.x*.8));
 float kab=smoothstep(45.,4.,D);vec2 nA=texture2D(tYn,uA).rg-.5,nB=texture2D(tYn,uB).rg-.5;vec2 bn=mix(nA,vec2(-nB.y,nB.x),bA)*2.1*kab*(1.-.4*wl*iy);
 vec2 to=w.xz-hp.xz;float hl=length(to),ca=dot(to/max(hl,.01),hd);float hs=smoothstep(.80,.985,ca)*exp(-hl*.026)*smoothstep(1.5,5.,hl)*2.5*(1.-day*.92);
 float s0=mod(q.y+22.5,45.)-22.5,L=exp(-(pow(a-10.,2.)/135.+s0*s0/150.))*1.5+.16*exp(-pow(a-10.,2.)/190.);L*=lmG(q);
 float SH=gol(w)*bulut(tN,w.xz,time,bK);vec3 sl=vec3(1.,.80,.57)*mix(vec3(1.),vec3(.92,1.04,1.36),kar.x)*L*lamp*2.35;
 vec3 trf=vec3(0.);for(int i=0;i<6;i++){vec2 d=w.xz-tl[i].xy;float f=clamp(dot(d,tl[i].zw),-90.,200.),l=d.x*tl[i].w-d.y*tl[i].z;trf+=vec3(.95,.95,1.)*exp(-l*l/(1.6+f*f*.045))*exp(-f*.06)*smoothstep(1.6,5.,f)*1.25+vec3(1.,.03,.02)*exp(-l*l*.45-(f+3.4)*(f+3.4)*.20)*.75;}
 vec3 lit=alb*(amb*2.1*(.80+.20*SH)+sunC*(sun.y*2.5+.10)*SH*(1.+dot(bn,sun.xz)*2.0)+sl*mix(1.,SH,shN*.72)*(1.-.62*kar.x)+farI(w,vec3(bn.x,1.,bn.y))+vec3(.85,.93,1.)*hs*.5*(1.-step(.01,farK))+trf*lamp);
 vec2 rip=vec2(texture2D(tN,w.xz*.35+time*vec2(.05,.03)).g,texture2D(tN,w.zx*.35-time*vec2(.04,.05)).g)-.5;
 vec2 ce=floor(w.xz*1.7),f2=fract(w.xz*1.7)-.5;float h=texture2D(tN,(ce+.5)/256.).b,ph=fract(time*1.3+h*7.);
 float ring=sin(34.*(length(f2)-ph*.5))*smoothstep(.09,0.,abs(length(f2)-ph*.5))*(1.-ph)*smoothstep(26.,6.,D);
 vec2 nn=rip*ringK*mix(.16,.05,pud)+bn*.17*mix(1.,.10,pud)+normalize(f2+.001)*ring*.10*pud*ringK;
 vec2 uv=r.xy/r.w;float near=clamp(14./D,.10,1.);uv+=nn*vec2(.32,.75)*near;float str=mix(.17,.04,pud)*mix(.35,1.,near);vec3 ref=vec3(0.);float tw=0.;
 float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 if(wetK<.01){vec3 rd=reflect(-V,normalize(vec3(bn.x*.35,1.,bn.y*.35)));ref=gok(normalize(vec3(rd.x,abs(rd.y)+.10,rd.z)),5.);tw=1.;}else for(int i=0;i<6;i++){float t=(float(i)+j)/6.*2.-1.,gw=exp(-t*t*2.2);ref+=min(texture2D(tR,uv+vec2((j-.5)*.012*(1.-pud),t*str)).rgb,vec3(7.))*gw;tw+=gw;}ref/=tw;
 float fr=.04+.96*pow(1.-max(V.y,0.),mix(5.6,4.2,wetK));
 vec3 NN=normalize(vec3((bn.x*.9)*(1.-.85*pud)+nn.x*.6,1.,(bn.y*.9)*(1.-.85*pud)+nn.y*.6)),HH=normalize(V+sun);float nh=max(dot(NN,HH),0.),fs=.05+.95*pow(1.-max(dot(V,HH),0.),5.);
 float gz=pow(nh,mix(mix(22.,120.,wetK),700.,pud))*mix(mix(.45,2.4,wetK),14.,pud)*fs;
 vec3 col=lit*(1.-.35*pud)+ref*fr*(1.-kr*.85)*mix(mix(.26,.70,wetK),1.12,pud)+sunC*SH*gz*(1.-.5*pa);if(lamp>.05&&(wetK>.01||kar.x>.5))col+=isikYol(w,V,bn*mix(1.,.25,pud)+nn*1.2,kar.x>.5?.55:mix(.75,.05,pud))*(kar.x>.5?.55:1.15)*(.55+.9*n2.g);
 if(kr>.004){vec3 kd=karDok(w.xz,D);vec2 kg=vec2(dFdx(kr),dFdy(kr));vec3 wx=dFdx(w),wy=dFdy(w);float dt=wx.x*wy.z-wy.x*wx.z;vec2 gr=abs(dt)>1e-9?vec2(kg.x*wy.z-kg.y*wx.z,wx.x*kg.y-wy.x*kg.x)/dt*.055:vec2(0.);gr=clamp(gr,-1.2,1.2)*smoothstep(60.,10.,D);vec3 kN=normalize(vec3(kd.x*.45-gr.x,1.,kd.y*.45-gr.y));vec3 kc=karIsik(w,kN,.35+.5*kd.z+.15*kr,SH,V,D)+vec3(.70,.73,.80)*(sl*vec3(.92,1.,1.22)*.13*(.55+.45*kN.y+dot(kN.xz,vec2(.5)))+trf*lamp*.55);kc*=kirK(w.xz,q);col=mix(col,kc*mix(vec3(.74,.70,.66),vec3(1.),smoothstep(.2,.9,kr)),kr);}
 if(kar.x>.5&&ruK>.2){vec2 rd=vec2(.94,.342);float ru_=dot(w.xz,rd),rv_=dot(w.xz,vec2(-rd.y,rd.x));float sn=texture2D(tN,vec2(ru_*.010-time*(.10+.20*ruK),rv_*.085)).r*.60+texture2D(tN,vec2(ru_*.026-time*(.22+.42*ruK),rv_*.21)).g*.40;float sv=smoothstep(.50,.72,sn)*smoothstep(.15,1.,ruK)*.72;col=mix(col,(amb*2.0+sunC*SH*.5)*vec3(.62,.66,.74)+farI(w,vec3(0.,1.,0.))*.75+sl*.16,sv);}
 if(sb>.5&&D<60.){vec2 yc=floor(w.xz*5.),yf=fract(w.xz*5.)-.5;float h=fract(sin(dot(yc,vec2(127.1,311.7)))*43758.5),an=h*40.;vec2 e2=mat2(cos(an),sin(an),-sin(an),cos(an))*(yf-(vec2(fract(h*13.),fract(h*29.))-.5)*.5);float yp=step(h,.012+.20*smoothstep(${KN}-.6,${KN}+2.6,a)*smoothstep(.35,.65,n2.g))*step(length(e2*vec2(1.7,1.)),.30)*smoothstep(60.,25.,D);col=mix(col,lit/max(alb,vec3(.01))*mix(vec3(.30,.085,.018),vec3(.38,.21,.035),fract(h*57.)),yp);}
 if(farK>.01&&kar.x<.5){float ky=mod(q.y,15.)-10.5,fa=fwidth(a);for(int k=0;k<=${LN};k++){float kx=a-${L0}-${LW}*float(k)+(k==0?.22:k==${LN}?-.22:0.);if(abs(kx)>1.)continue;float r=length(vec2(kx/max(.05,fa*.75),ky/max(.05,e*.75)));if(r<1.3)col+=(k==0?vec3(1.,.72,.22):k==${LN}?vec3(1.,.10,.05):vec3(.95,1.,1.))*smoothstep(1.3,.3,r)*farK*smoothstep(.93,.995,ca)*smoothstep(4.,14.,hl)*exp(-hl*.012)*min(1.,.075/max(e,.02)+.25)*3.2;}}
 gl_FragColor=vec4(sis(col,-V,D),1.);}`});
const flat=(m,y)=>{m.position.y=y;m.layers.set(1);m.frustumCulled=false;acik.add(m);return m};
/* Yol boyunca kesit çizer. rows: [yan, yükseklik, v] ya da f(i) -> satır */
function rib(rows,u=0,i0=0,i1=HN,adim=1){const pos=[],uv=[],ix=[];let n=0;const R0=typeof rows==='function'?rows(0,0):rows,m=R0.length;
  for(let i=i0;i<=i1;i+=adim){const k=i%HN,p=hp[k],t=ht[k],R=typeof rows==='function'?rows(i*HS,k):rows;n++;for(const r of R){pos.push(p.x-t.z*r[0],r[1],p.z+t.x*r[0]);uv.push(u?i*HS/u:r[0],u?r[2]||0:i*HS)}}
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
flat(new THREE.Mesh(rib([-HRW-.7,-16,-8,0,8,16,HRW+.7].map(x=>[x,0])),roadMat),.022);

/* ---------- Korkuluk, orta bariyer ---------- */
const std=q=>new THREE.MeshStandardMaterial(q),A=(g,m)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;acik.add(q);return q},DS2=THREE.DoubleSide;
const bet=dok('z_beton.jpg',1),betn=dok('z_beton_n.jpg');
const gal=std({color:0xa2a9ad,roughness:.38,metalness:.8,side:DS2}),conc=std({color:0xc9c6bd,map:bet,normalMap:betn,roughness:.85,side:DS2}),steel=std({color:0x59636c,roughness:.5,metalness:.5,side:DS2}),brS=std({color:0x7f8a93,roughness:.5,metalness:.25,side:DS2});
const im=(g,m,n,f)=>{const q=new THREE.InstancedMesh(g,m,n),M=new THREE.Matrix4();for(let i=0;i<n;i++){f(M,i,q);q.setMatrixAt(i,M)}q.frustumCulled=false;acik.add(q);return q};
const onH=(M,s,l,y)=>{hAt(s,o);return M.makeRotationY(Math.atan2(o.tx,o.tz)).setPosition(o.x-o.tz*l,y,o.z+o.tx*l)};
const KB0=Math.round((BR[0]-26)/HS),KB1=Math.round((BR[1]+26)/HS);for(const s of[-1,1])A(rib([[s*(HRW+.10),.42],[s*(HRW+.02),.47],[s*(HRW+.02),.51],[s*(HRW+.10),.565],[s*(HRW+.02),.62],[s*(HRW+.02),.66],[s*(HRW+.10),.72]],0,KB0,KB1),gal);
const np=Math.floor((KB1-KB0)*HS/4)+1;im(new THREE.BoxGeometry(.09,.74,.12).translate(0,.37,0),gal,np*2,(M,i)=>onH(M,KB0*HS+(i>>1)*4,(i%2?1:-1)*(HRW+.20),0)).layers.set(1);
im(new THREE.BoxGeometry(.03,.10,.12),new THREE.MeshBasicMaterial({color:0xffffff}),np,(M,i,q)=>{const sd=i%2?1:-1;onH(M,(KB0*HS+(i>>1)*8),sd*(HRW-.01),i>>1<np/2?.59:-5);q.setColorAt(i,new THREE.Color(...(sd>0?[1.4,.05,.03]:[1.2,1.1,.8])))}).layers.set(1);
A(rib([[-.36,0,0],[-.34,.08,.05],[-.20,.33,.2],[-.11,.95,.6],[.11,.95,.75],[.20,.33,1.2],[.34,.08,1.35],[.36,0,1.4]],2.2,KB0,KB1),conc);
/* banket: kum/çakıl kenar betonu */
for(const s of[-1,1])A(rib([[s*(HRW+.5),.03,0],[s*(HRW+.75),.03,.1],[s*(HRW+.75),-.25,.2]],2.2),conc);

/* ---------- Asma köprü ---------- */
const BE=HRW+3.6,ASK=[];
{const i0=Math.round(BR[0]/HS),i1=Math.round(BR[1]/HS);for(const s of[-1,1]){A(rib([[s*BE,.1],[s*BE,-2.6],[s*(BE-5),-3.6]],0,i0,i1),brS);A(rib([[s*(HRW+.7),.10,0],[s*BE,.10,1.4]],2.2,i0,i1),conc)}
 A(rib([[5-BE,-3.6],[BE-5,-3.6]],0,i0,i1),brS);
 for(const s of[-1,1])for(const y of[.45,.8,1.25])A(rib([[s*(BE-.1),y],[s*(BE-.1),y+.05]],0,i0,i1),steel);
 const nf=Math.floor((BR[1]-BR[0])/2);im(new THREE.BoxGeometry(.05,1.25,.05).translate(0,.62,0),steel,nf*2,(M,i)=>onH(M,BR[0]+(i>>1)*2,(i%2?1:-1)*(BE-.1),0));
 const tw=[BR[0]+135,BR[1]-135],TH=118,TX=BE+2.6;for(const s of tw){hAt(s,o);const g=new THREE.Group();g.position.set(o.x,0,o.z);g.rotation.y=Math.atan2(o.tx,o.tz);const bx=(w,h,d,x,y,m=brS)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,0);g.add(q)};
  for(const k of[-1,1]){bx(3.8,TH+18,5.4,k*TX,(TH-18)/2);bx(2.6,TH+10,5.9,k*TX,(TH-18)/2);bx(4.6,1.4,6.4,k*TX,TH+.5);bx(9,6,12,k*TX,-13,conc)}for(const y of[30,68,TH-5]){bx(TX*2,4.6,3.6,0,y);bx(TX*2,2.4,4.2,0,y)}
  const rl=new THREE.Mesh(new THREE.SphereGeometry(.7,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(5,.2,.1)}));rl.position.y=TH+2;g.add(rl);acik.add(g)}
 const cy=s=>{const[a,b]=tw;if(s<a)return lerp(1,TH,Math.pow((s-BR[0]+30)/(a-BR[0]+30),1.35));if(s>b)return lerp(1,TH,Math.pow((BR[1]+30-s)/(BR[1]+30-b),1.35));const t=(s-a)/(b-a)*2-1;return 7+(TH-7)*t*t};
 for(const k of[-1,1]){const pts=[];for(let s=BR[0]-28;s<=BR[1]+28;s+=6){hAt(s,o);pts.push(new THREE.Vector3(o.x-o.tz*TX*k,cy(s),o.z+o.tx*TX*k))}ASK.push(A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),160,.42,8),steel))}
 const nh=Math.floor((BR[1]-BR[0]-20)/11);ASK.push(im(new THREE.BoxGeometry(.12,1,.12).translate(0,.5,0),steel,nh*2,(M,i)=>{const s=BR[0]+10+(i>>1)*11;onH(M,s,(i%2?1:-1)*(TX-.8),0);M.scale(new THREE.Vector3(1,Math.max(.5,cy(s)),1))}))}

/* ---------- Arazi ---------- */
const nz=(()=>{const n=64,g=Array.from({length:n*n},rnd);return(x,y)=>{x=((x%n)+n)%n;y=((y%n)+n)%n;const a=x|0,b=y|0;let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(i,j)=>g[(j%n)*n+i%n];return lerp(lerp(q(a,b),q(a+1,b),u),lerp(q(a,b+1),q(a+1,b+1),u),v)}})();
const yakin=(x,z)=>{let d=1e12,b=0;for(let i=0;i<HN;i+=5){const q=(hp[i].x-x)**2+(hp[i].z-z)**2;if(q<d){d=q;b=i}}for(let i=b-4;i<=b+4;i++){const k=(i+HN)%HN,q=(hp[k].x-x)**2+(hp[k].z-z)**2;if(q<d){d=q;b=k}}const t=ht[b],dx=x-hp[b].x,dz=z-hp[b].z;return{d:Math.sqrt(d),s:b*HS,sd:-dx*t.z+dz*t.x>0?1:-1,i:b,l:-dx*t.z+dz*t.x,s2:b*HS+dx*t.x+dz*t.z}};
/* Göl, göl yolu, seyir tepesi */
export const GY=-4.6,GC=[1400,600],SEY=[1322,88];
const golR=a=>288+40*Math.sin(2*a+.7)+26*Math.sin(3*a+2)+11*Math.sin(7*a+1);
const golK=(x,z)=>Math.hypot(x-GC[0],z-GC[1])/golR(Math.atan2(z-GC[1],x-GC[0]));
const egri=(P,kp)=>{const c=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],0,p[1])),kp,'centripetal');c.arcLengthDivisions=1500;const L=c.getLength(),n=Math.round(L/4),p=c.getSpacedPoints(n);if(kp)p.pop();const N=p.length;return{L,p,N,kp,t:p.map((q,i)=>{const a=p[kp?(i+1)%N:Math.min(N-1,i+1)],b=p[kp?(i+N-1)%N:Math.max(0,i-1)];return a.clone().sub(b).normalize()})}};
export const YOL2=[egri([[1322,52],[1470,88],[1640,150],[1770,290],[1826,480],[1812,700],[1716,900],[1570,1010],[1390,1028],[1210,990],[1060,880],[985,720],[985,540],[1040,370],[1130,220],[1220,110]],true),egri([[1486,-216],[1478,-170],[1420,-110],[1330,-70],[1262,-20],[1270,34],[1322,52]],false),egri([[1716,900],[1770,1010],[1740,1180],[1640,1330],[1610,1500],[1660,1660],[1668,1790],[1656,1880]],false)];
/* en yakın köy yolu noktası */
const yakin2=(x,z)=>{let d=1e12,r=0,b=0;if(x>900&&x<1920&&z>-260&&z<1930)YOL2.forEach((y,k)=>{for(let i=0;i<y.N;i+=3){const q=(y.p[i].x-x)**2+(y.p[i].z-z)**2;if(q<d){d=q;r=k;b=i}}});if(d>1e11)return{d:1e6,y:0};const y=YOL2[r];let bb=b;for(let i=b-3;i<=b+3;i++){const k=y.kp?(i+y.N)%y.N:clamp(i,0,y.N-1),q=(y.p[k].x-x)**2+(y.p[k].z-z)**2;if(q<d){d=q;bb=k}}const p=y.p[bb],t=y.t[bb],dx=x-p.x,dz=z-p.z,f=(dx*t.x+dz*t.z)/4,l=-dx*t.z+dz*t.x,j=y.kp?(bb+(f>0?1:-1)+y.N)%y.N:clamp(bb+(f>0?1:-1),0,y.N-1);return{d:Math.max(Math.abs(l),Math.abs(f)>1.05&&!y.kp?Math.sqrt(d):0),l,r,i:bb,t,y:y.y?lerp(y.y[bb],y.y[j],Math.min(1,Math.abs(f))):null}};
export const KOY=[905,640];
const YW=-13;                                   // su seviyesi
function su(x,z,dr){const w=(nz(z/150+3,2.5)-.5)*110*smooth(15,110,dr),v=(nz(x/170+8,5.5)-.5)*120*smooth(15,110,dr);const bo=smooth(470,540,z+v)*smooth(1160,1090,z+v)*smooth(960,760,x+w*2);const de=smooth(-560,-820,x+w*3);return Math.max(bo,de)}
function terr(x,z,q=yakin(x,z),r){r||=yakin2(x,z);let y=ham(x,z,q);if(r.y!==null&&r.d<26)y=lerp(r.y,y,smooth(5.2,24,r.d));return y}
function ham(x,z,q){const d=q.d-HRW-1.2,n=nz(x/260,z/260)*.60+nz(x/97+9,z/97)*.27+nz(x/37,z/37)*.13,bol=smooth(.40,.68,nz(x/900+4,z/900+2)*.75+nz(x/420,z/420+7)*.25);
  let y=smooth(4,30,d)*n*2.2-.55*smooth(1.2,3.6,d)*smooth(8.5,5,d)+smooth(18,330,d)*(5*n+bol*165*Math.pow(n,1.55));
  const ic=Math.hypot(x-1400,z-850);y+=smooth(2300,4600,ic)*(110+620*Math.pow(Math.abs(nz(x/1500+2,z/1500)*.65+nz(x/520,z/520)*.35),1.7));
  for(const[a,b,k]of YAR)if(k===q.sd){const m=smooth(a,a+120,q.s)*smooth(b,b-120,q.s);if(m>0)y=Math.max(y,m*(smooth(4.5,17+6*n,d)*(17+17*n)+smooth(17,70,d)*14*n))}
  // göl çanağı ve seyir tepesi
  const gk=golK(x,z);if(gk<2.3){const kiy=GY+(gk-1)*golR(0)*.050;y=gk<1?lerp(GY-8,GY-.05,Math.pow(gk,2.4))+(gk>.8?(n-.5)*.5:0):lerp(kiy+(n-.5)*1.2,Math.min(Math.max(kiy,y*.75),GY+1+(gk-1)*37),smooth(1.03,1.6,gk))}
  {const r=Math.hypot(x-SEY[0],z-SEY[1]);if(r<330){y+=13*Math.exp(-r*r/12000)*smooth(330,200,r);y=lerp(y,27,smooth(60,20,r))}}
  for(const s of UST){const e=Math.abs(ds(q.s,s));if(e<30)y=Math.max(y,7.0*smooth(5,16,d)*smooth(26,8,e)*smooth(75,45,d))}
  return lerp(y,-30,su(x,z,q.d))-.06}
/* göl yolunun boyuna yüksekliği: arazinin yumuşatılmışı */
for(const y of YOL2){let h=y.p.map((p,i)=>{const q=yakin(p.x,p.z);return q.d<HRW+1?0:Math.max(ham(p.x,p.z,q),GY+1.1)*smooth(HRW,HRW+26,q.d)});for(let k=0;k<26;k++)h=h.map((v,i)=>{const a=h[y.kp?(i+1)%y.N:Math.min(y.N-1,i+1)],b=h[y.kp?(i+y.N-1)%y.N:Math.max(0,i-1)];return(a+b+v*2)/4});y.y=h}
{const a=YOL2[0].y,b=YOL2[1],c=YOL2[2];const ba=(y,i,h)=>{for(let k=0;k<14;k++){const j=i?y.N-1-k:k;if(j>=0)y.y[j]=lerp(h,y.y[j],smooth(0,13,k))}};ba(b,1,a[0]);let mi=0,md=1e12;YOL2[0].p.forEach((p,i)=>{const d=(p.x-c.p[0].x)**2+(p.z-c.p[0].z)**2;if(d<md){md=d;mi=i}});ba(c,0,a[mi])}
const yol2M=new THREE.ShaderMaterial({uniforms:{...U,...D},side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:`varying vec3 w;varying vec2 q;varying vec3 N;void main(){w=(modelMatrix*vec4(position,1.)).xyz;q=uv;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:GOL+HAVA+`
varying vec3 w,N;varying vec2 q;uniform sampler2D tN,tY,tYn,tY2;uniform float bK,time,wetK,day;uniform vec3 hp,amb,sun,sunC;uniform vec2 hd;
${KRO}
float ln(float d,float h){float e=fwidth(d)+.006;return smoothstep(e,0.,abs(d)-h)*min(1.,h*2.2/e+.25);}
void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;float a=abs(q.x);vec3 n2=texture2D(tN,w.xz*.13).rgb,n1=texture2D(tN,w.xz*.021).rgb;vec3 A=texture2D(tY,w.xz*.42).rgb,M=texture2D(tY2,w.xz*.061).rgb,A1=texture2D(tY,w.zx*.083).rgb;
 float ky=a+(n2.g-.5)*.55;vec3 tn=A/.463;vec3 alb=vec3(.047,.0465,.046)*mix(vec3(1.),tn*tn*tn,.85)*pow(M.g/.486,.8)*mix(1.,A1.g/.463,.4);
 alb*=1.+.16*(exp(-pow((a-1.05)/.35,2.))+exp(-pow((a-2.75)/.35,2.)));alb=mix(alb,vec3(.13,.108,.08)*(.5+A.g),smoothstep(3.35,3.9,ky)*.9);
 float ck=smoothstep(.40,.24,M.g)*smoothstep(.45,.62,n1.g);alb*=1.-.5*ck;
 float e=fwidth(q.y),dm=mod(q.y,9.),kes=mix(smoothstep(0.,e+.02,dm)*smoothstep(3.6+e,3.6,dm),.4,smoothstep(2.5,6.,e));float pa=max(ln(a-3.28,.055),ln(q.x,.055)*kes);pa*=smoothstep(.20,.60,A.g*.8+n2.g*.36);
 alb=mix(alb,vec3(.56,.56,.53)*(.75+.25*A1.g),pa*.9);alb*=mix(1.,.55,wetK);vec2 bn=(texture2D(tYn,w.xz*.42).rg-.5)*1.5*smoothstep(45.,4.,D);
 float kr=kar.x>.5?krKoy(w.xz,q.x):0.;alb*=1.-.35*kar.x;
 float SH=gol(w)*bulut(tN,w.xz,time,bK);vec3 NN=normalize(N+vec3(bn.x,0.,bn.y)*(1.-kr*.7));
 vec3 lit=alb*(amb*2.1*(.80+.20*SH)+sunC*max(dot(NN,sun),0.)*2.6*SH+farI(w,NN)+lmpI(w,NN));
 float fr=.04+.96*pow(1.-max(dot(V,NN),0.),5.6);vec3 rd=reflect(-V,NN);vec3 HH=normalize(V+sun);float gz=pow(max(dot(NN,HH),0.),mix(22.,120.,wetK))*mix(.45,2.4,wetK)*(.05+.95*pow(1.-max(dot(V,HH),0.),5.));
 vec3 col=lit+gok(normalize(vec3(rd.x,abs(rd.y)+.08,rd.z)),5.)*fr*mix(.26,.8,wetK)*(1.-kr*.8)+sunC*SH*gz;if(kr>.004){vec3 kd=karDok(w.xz,D);vec3 kN=normalize(vec3(N.x/N.y+kd.x*.5,1.,N.z/N.y+kd.y*.5));vec3 kc=karIsik(w,kN,.35+.5*kd.z+.15*kr,SH,V,D);col=mix(col,kc*mix(vec3(.74,.70,.66),vec3(1.),smoothstep(.2,.9,kr)),kr);}gl_FragColor=vec4(sis(col,-V,D),1.);}`});
const zU={tO:{value:dok('z_ot.jpg',1)},tO2:{value:dok('z_ot2.jpg',1)},tK:{value:dok('z_kuru.jpg',1)},tKa:{value:dok('z_kaya.jpg',1)},tKn:{value:dok('z_kaya_n.jpg')},tOr:{value:dok('z_orman.jpg',1)},tOn:{value:dok('z_ot_n.jpg')}};
const zemM=std({roughness:.96,metalness:0});zemM.onBeforeCompile=s=>{Object.assign(s.uniforms,D,zU,{tN:U.tN,zt:U.time,tS:U.tS,mS:U.mS,shK:U.shK,shR:U.shR});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP,wN;varying vec2 yK;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=normal;yK=uv;');
 s.fragmentShader=s.fragmentShader.replace('#include <packing>','#include <packing>\n'+GOL.slice(THREE.ShaderChunk.packing.length)).replace('#include <common>','#include <common>\n'+HAVA+`varying vec3 wP,wN;varying vec2 yK;uniform sampler2D tO,tO2,tK,tKa,tKn,tOr,tOn,tN;uniform float bK,zt;float kayaK,karK;vec3 wNf;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 vec3 uc(sampler2D t,vec3 p,vec3 b){return texture2D(t,p.zy).rgb*b.x+texture2D(t,p.xz).rgb*b.y+texture2D(t,p.xy).rgb*b.z;}`)
 .replace('#include <map_fragment>',`{vec3 N=normalize(wN);float D=length(cameraPosition-wP);vec2 p=wP.xz;vec3 m1=texture2D(tN,p*.0031).rgb,m2=texture2D(tN,p*.017).rgb,m3=texture2D(tN,p*.071).rgb;
 float uz=smoothstep(35.,170.,D);vec3 a=mix(texture2D(tO,p*.21).rgb,texture2D(tO,p*.047+.3).rgb,uz*.8),b=mix(texture2D(tO2,p*.17+.4).rgb,texture2D(tO2,p*.031).rgb,uz*.8),k=mix(texture2D(tK,p*.055).rgb,texture2D(tK,p*.0126+.2).rgb,uz*.7);
 vec3 c=mix(a,b,smoothstep(.40,.62,m2.r*.6+m1.g*.4))*vec3(.86,1.04,.74);c=mix(c,k*vec3(1.12,1.0,.72),smoothstep(.54,.76,m1.r*.65+m3.g*.35)*.62);
 // tarlalar
 float dz=smoothstep(.985,.997,N.y)*smoothstep(70.,120.,yK.x)*smoothstep(40.,18.,wP.y)*step(-6.,wP.y);vec2 tp=mat2(.94,.34,-.34,.94)*p/vec2(230.,128.)+vec2(m1.g,m1.b)*.10;vec2 tc=floor(tp),tf=fract(tp);float th=h1(tc),ke=smoothstep(.0,.018,min(tf.x,1.-tf.x))*smoothstep(.0,.03,min(tf.y,1.-tf.y));
 float cz=.5+.5*sin((th>.5?tf.y*128.:tf.x*230.)*2.1);cz=mix(cz,.5,smoothstep(120.,420.,D));vec3 tr=th<.28?vec3(.30,.235,.105):th<.50?vec3(.105,.125,.035):th<.66?vec3(.155,.105,.065):th<.82?vec3(.20,.20,.07):c;tr*=.75+.32*cz+.25*(m3.g-.5)+.35*(m2.b-.5);c=mix(c,mix(c*.8,tr,ke),dz*.92);
 // orman tabanı
 float or=smoothstep(.985,.93,N.y)*.7;c=mix(c,texture2D(tOr,p*.12).rgb*.8,or*smoothstep(.4,.6,m2.g));
 // kaya
 vec3 bl=pow(abs(N),vec3(4.));bl/=bl.x+bl.y+bl.z;kayaK=smoothstep(.80,.66,N.y+(m3.r-.5)*.22+(m2.g-.5)*.12);if(kayaK>.01){vec3 r1=uc(tKa,wP*.115,bl),r2=uc(tKa,wP*.027,bl);vec3 r=r1*(.45+r2*1.35);r=mix(r,r*vec3(.80,.86,.70),smoothstep(.5,.7,m2.r));c=mix(c,r,kayaK);}
 // yol kenarı çakılı, kıyı kumu
 float ca=smoothstep(${(HRW+4.4).toFixed(1)},${(HRW+1.2).toFixed(1)},yK.x+m3.g*1.6)*step(1.,yK.x);c=mix(c,texture2D(tK,p*.31).rgb*vec3(.86,.82,.76),ca*.85);
 c=mix(c,texture2D(tK,p*.31).rgb*vec3(.92,.84,.74),smoothstep(6.4,4.3,yK.y+m3.g*1.5)*.88);{float vr=length(p-vec2(${SEY[0].toFixed(1)},${SEY[1].toFixed(1)}));c=mix(c,texture2D(tK,p*.27).rgb*vec3(.95,.84,.70)*(.8+.4*m3.g),smoothstep(23.,13.,vr+m3.g*7.)*.85);}
 float gd=length(p-vec2(${GC[0].toFixed(1)},${GC[1].toFixed(1)}));if(gd<430.){float kg=smoothstep(-2.9,-4.3,wP.y+m2.g*1.3);c=mix(c,texture2D(tK,p*.43).rgb*vec3(1.05,.96,.84)*(.7+.6*m3.r),kg);c*=1.-.45*smoothstep(-4.05,-4.45,wP.y);}
 float ky=smoothstep(-6.5,-10.,wP.y+m2.g*3.);c=mix(c,vec3(.33,.28,.20)*(.8+.4*m3.g),ky*(1.-kayaK));
 c*=.80+.42*m2.b;c*=mix(1.,.55+.9*texture2D(tO2,p*.63).g/.42*.5,smoothstep(26.,4.,D)*(1.-kayaK));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.90);if(sb>.5){float l=dot(c,vec3(.3,.59,.11));c=mix(c,l*vec3(1.42,1.06,.50),.62*(1.-kayaK));if(D<70.){vec2 yc=floor(p*5.5),yf=fract(p*5.5)-.5;float h=fract(sin(dot(yc,vec2(127.1,311.7)))*43758.5),an=h*40.;vec2 e=mat2(cos(an),sin(an),-sin(an),cos(an))*(yf-(vec2(fract(h*13.),fract(h*29.))-.5)*.5);float yp=step(h,.30*smoothstep(.35,.62,m2.g+.12))*step(length(e*vec2(1.7,1.)),.30);c=mix(c,mix(vec3(.50,.15,.03),vec3(.62,.38,.06),fract(h*57.)),yp*(1.-kayaK)*smoothstep(70.,30.,D));}}float ks=kar.x*smoothstep(.50,.80,N.y+(m3.r-.5)*.30+(m2.g-.5)*.18);karK=ks;c=mix(c,karR(wP,m3.g*.6+m2.g*.4),ks);c*=1.-.40*exp(-pow(max(yK.x-${HRW.toFixed(1)},0.)/1.1,2.))*step(1.,yK.x);float bg=bulut(tN,wP.xz,zt,bK);diffuseColor.rgb*=c*mix(.66,1.,(bg-(1.-bK))/max(bK,.01)*step(.01,bK)+step(bK,.01));}`)
 .replace('#include <normal_fragment_maps>',`{vec3 N=normalize(wN);float D=length(cameraPosition-wP);float g=smoothstep(140.,20.,D);vec3 bl=pow(abs(N),vec3(4.));bl/=bl.x+bl.y+bl.z;vec3 kn=(uc(tKn,wP*.115,bl)-.5)*2.;vec3 kn2=(uc(tKn,wP*.027,bl)-.5)*2.;vec2 on=(texture2D(tOn,wP.xz*.21).rg-.5)*2.;
 vec3 t1=normalize(cross(N,vec3(.0,.02,1.))),t2=cross(N,t1);vec3 W=normalize(N+(t1*(kn.x*.9*smoothstep(260.,40.,D)+kn2.x*.8)+t2*(kn.y*.9*smoothstep(260.,40.,D)+kn2.y*.8))*kayaK+(t1*on.x+t2*on.y)*.65*g*(1.-kayaK)*(1.-karK*.55));wNf=W;normal=normalize((viewMatrix*vec4(W,0.)).xyz);}`)
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*farI(wP,wNf);').replace('#include <fog_fragment>',`if(karK>.01){vec3 kV=cameraPosition-wP;float kD=length(kV);kV/=kD;vec3 kd=karDok(wP.xz,kD),n0=normalize(wN);float yg=smoothstep(.985,.90,n0.y)*step(30.,yK.y)+smoothstep(1.4,.3,abs(yK.x-${HRW.toFixed(1)}-.7));vec3 kz=texture2D(tKz,wP.xz*.5+wP.y*.3).rgb;vec2 e=kd.xy*(1.-.4*yg)+(kz.xy-.5)*1.5*clamp(yg,0.,1.)*smoothstep(60.,8.,kD);vec3 kN=normalize(n0+vec3(e.x,0.,e.y)*.85);gl_FragColor.rgb=mix(gl_FragColor.rgb,karIsik(wP,kN,clamp(kd.z+(kz.z-.5)*.6*yg,0.,1.),gol(wP+n0*.05),kV,kD),karK);}\ngl_FragColor.rgb=sis(gl_FragColor.rgb,normalize(wP-cameraPosition),length(wP-cameraPosition));`.replaceAll('\\n','\n'))};
const ROW=[.75,2.0,3.4,5.2,7,9.5,12.5,16,20,26,34,46,64,88,120].map(v=>v+HRW);
const serY={};for(const s of[-1,1]){const g=rib((ss,k)=>(s>0?ROW:[...ROW].reverse()).map(l=>{const p=hp[k],t=ht[k],x=p.x-t.z*l*s,z=p.z+t.x*l*s;return[l*s,terr(x,z,{d:l,s:ss%HL,sd:s}),0]}),0,0,HN,2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,Math.abs(uv.getX(i)),1e3);A(g,zemM)}
/* göl yolu: asfalt, kenarında kendi arazi şeridi */
const R2=[-46,-34,-25,-18,-13,-9.5,-7,-5.4,-4.4,-3.7];for(const y of YOL2){const n=y.kp?y.N:y.N-1,kos=(rows,yu,uz)=>{const pos=[],uv=[],ix=[],m=rows.length;for(let i=0;i<=n;i++){const k=i%y.N,p=y.p[k],t=y.t[k];for(const l of rows){const x=p.x-t.z*l,z=p.z+t.x*l;pos.push(x,yu(x,z,k,l),z);uv.push(...uz(x,z,l,i))}}const yon=(a,b,c)=>(pos[b*3]-pos[a*3])*(pos[c*3+2]-pos[a*3+2])-(pos[b*3+2]-pos[a*3+2])*(pos[c*3]-pos[a*3]);for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;for(const t of[[a,a+1,b],[b,a+1,b+1]])if(yon(...t)<-.02)ix.push(...t)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g};
 for(const s of[-1,1])A(kos(s<0?R2:R2.map(v=>-v).reverse(),(x,z,k,l)=>{const q=yakin(x,z);return q.d<HRW+1.2?-.4:terr(x,z,q)-(Math.abs(l)>40?.5:0)-.02},(x,z,l)=>[yakin(x,z).d,Math.abs(l)]),zemM);
 const g=kos([-3.95,-2,0,2,3.95],(x,z,k,l)=>y.y[k]+.035-l*l*.0022,(x,z,l,i)=>[l,i*4+(y===YOL2[0]?0:1e4)]);const m=new THREE.Mesh(g,yol2M);m.layers.set(1);m.frustumCulled=false;acik.add(m)}
/* orta refüj: çim */
for(const[a,b]of[[0,KB0],[KB1,HN]])A(rib([[-1.75,.0],[-1.45,.13],[-.5,.20],[.5,.20],[1.45,.13],[1.75,0]],0,a,b),zemM).geometry.attributes.uv.array.forEach((v,i,A)=>{A[i]=i%2?1e3:60});
const IZG=[];{const kur=(x0,z0,x1,z1,nx,nZ,ic)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0,nx,nZ).rotateX(-Math.PI/2).translate((x0+x1)/2,0,(z0+z1)/2),p=g.attributes.position,uv=g.attributes.uv,dd=new Float32Array(p.count),d2=new Float32Array(p.count);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=yakin(x,z);dd[i]=q.d;const r=yakin2(x,z);d2[i]=r.d;p.setY(i,terr(x,z,q,r)-(q.d<150?3.5*smooth(150,135,q.d):0)-(r.d<44?2.2*smooth(44,34,r.d):0)-(ic&&x>ic[0]&&x<ic[2]&&z>ic[1]&&z<ic[3]?300:0));uv.setXY(i,q.d,r.d)}
  const ix=g.index.array,out=[];for(let i=0;i<ix.length;i+=3)if(Math.max(dd[ix[i]],dd[ix[i+1]],dd[ix[i+2]])>118&&Math.max(d2[ix[i]],d2[ix[i+1]],d2[ix[i+2]])>28&&(!ic||[0,1,2].some(k=>p.getY(ix[i+k])>-45)))out.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(out);g.computeVertexNormals();A(g,zemM);IZG.unshift({x0,z0,x1,z1,nx,nZ,h:Float32Array.from({length:p.count},(_,i)=>p.getY(i)),d2,dd})};
 kur(-900,-1500,3900,3300,150,150,[733,-155,2075,1347]);kur(732,-156,2076,1348,140,158);kur(-7200,-6800,10000,8600,96,86,[-840,-1440,3840,3240])}
/* Küreme aracının yol kenarına ittiği kar */
const yigO=(s,d,sd)=>{if(s>BR[0]-30&&s<BR[1]+30||d<HRW-1.5||d>HRW+3.6)return 0;const n=nz(s/7+sd*9,sd*3.3)*.62+nz(s/2.6+5,sd*7.1)*.38,o=d-HRW;return(.24+.62*n)*smooth(-1.4+.5*n,.25,o)*smooth(3.5,1.0+.5*n,o)};
const yigK=(p,l)=>{const a=Math.abs(l);if(a<3.7||a>6.6)return 0;const n=nz(p.x/3.1,p.z/3.1)*.6+nz(p.x/1.3+4,p.z/1.3)*.4;return(.12+.30*n)*smooth(3.65,4.55,a)*smooth(6.4,5.0,a)};
const yigin=(x,z,q,r)=>{if(!HV.kar)return 0;let h=q.d<HRW+4&&!(r.d<9)?yigO(q.s2,Math.abs(q.l),q.sd):0;if(r.d<6.6&&q.d>HRW+3)h=Math.max(h,yigK({x,z},r.l));return h};
/* Tekerleğin altındaki zemin */
const izY=(x,z)=>{for(const g of IZG){if(x<=g.x0||x>=g.x1||z<=g.z0||z>=g.z1)continue;const u=(x-g.x0)/(g.x1-g.x0)*g.nx,v=(z-g.z0)/(g.z1-g.z0)*g.nZ,i=Math.min(g.nx-1,u|0),j=Math.min(g.nZ-1,v|0),W=g.nx+1,a=g.h[j*W+i],b=g.h[(j+1)*W+i],c=g.h[(j+1)*W+i+1],d=g.h[j*W+i+1];if(Math.min(a,b,c,d)<-45)continue;const f=u-i,k=v-j;return f+k<1?a+(d-a)*f+(b-a)*k:c+(b-c)*(1-f)+(d-c)*(1-k)}return terr(x,z)};
/* Ekranda çizilen arazinin üçgenleri: araba tam olarak görünen zemine basar */
const ZH=10,ZX=-900,ZZ=-1500,ZW=480;let zB=null,zN,zT,zP=[];
export function zeminKur(){const M=[];acik.traverse(m=>{if(m.isMesh&&m.material===zemM&&!m.userData.uzak)M.push(m)});let n=0;for(const m of M)n+=m.geometry.index.count/3;zT=new Float32Array(n*9);const Hd=new Int32Array(ZW*ZW).fill(-1),N=[],Q=[];let t=0;
  for(const m of M){const P=m.geometry.attributes.position,I=m.geometry.index.array,ox=m.position.x,oy=m.position.y,oz=m.position.z;for(let i=0;i<I.length;i+=3){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const o=t*9;for(let k=0;k<3;k++){const j=I[i+k],x=P.getX(j)+ox,z=P.getZ(j)+oz;zT[o+k*3]=x;zT[o+k*3+1]=P.getY(j)+oy;zT[o+k*3+2]=z;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    if(x1<ZX||x0>ZX+ZW*ZH||z1<ZZ||z0>ZZ+ZW*ZH)continue;for(let a=Math.max(0,Math.floor((x0-ZX)/ZH));a<=Math.min(ZW-1,Math.floor((x1-ZX)/ZH));a++)for(let c=Math.max(0,Math.floor((z0-ZZ)/ZH));c<=Math.min(ZW-1,Math.floor((z1-ZZ)/ZH));c++){const h=c*ZW+a;N.push(Hd[h]);Q.push(t);Hd[h]=N.length-1}t++}}
  zB=Hd;zN=Int32Array.from(N);zP=Int32Array.from(Q)}
const cizY=(x,z)=>{if(!zB)return null;const a=Math.floor((x-ZX)/ZH),c=Math.floor((z-ZZ)/ZH);if(a<0||c<0||a>=ZW||c>=ZW)return null;let e=null;for(let i=zB[c*ZW+a];i>=0;i=zN[i]){const o=zP[i]*9,ax=zT[o],az=zT[o+2],bx=zT[o+3],bz=zT[o+5],cx=zT[o+6],cz=zT[o+8],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(d<1e-7&&d>-1e-7)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d;if(u<-1e-4)continue;const v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d;if(v<-1e-4||u+v>1.0001)continue;const y=u*zT[o+1]+v*zT[o+4]+(1-u-v)*zT[o+7];if(e===null||y>e)e=y}return e};
/* o: {y, tur: 0 asfalt 1 çim/toprak 2 köy yolu, su: derinlik} */
export function yer(x,z,o={}){const q=yakin(x,z);const y=yer0(x,z,o,q);if(HV.kar&&q.d>HRW-1.5){const r=yakin2(x,z);o.r=r;const h=yigin(x,z,q,r);if(h>.001){o.y+=h;o.yig=h;if(h>.1)o.tur=1}}o.q=q;return y}
function yer0(x,z,o,q){o.yig=0;o.r=null;const kp=q.s>BR[0]-10&&q.s<BR[1]+10;o.tur=0;o.su=0;o.d=q.d;if(q.d<HRW+.72||kp&&q.d<HRW+4){if(q.d<1.75&&!(q.s>BR[0]-26&&q.s<BR[1]+26)){o.tur=1;o.y=.20*smooth(1.75,.7,q.d)}else o.y=.02;return o}
  const r=yakin2(x,z);if(r.d<3.95){o.tur=2;o.y=r.y+.035-r.l*r.l*.0022;return o}o.tur=1;o.y=cizY(x,z)??(q.d<136||r.d<36?terr(x,z,q,r):izY(x,z));const gk=x>1000&&x<1820&&z>200&&z<980?golK(x,z):2,w=gk<1.06?GY:YW;if(o.y<w)o.su=w-o.y;return o}
export const y2=(x,z)=>yakin2(x,z);
/* su */
{const wt=new THREE.Mesh(new THREE.PlaneGeometry(12000,18000).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{...U,...D},vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:HAVA+`
varying vec3 w;uniform sampler2D tN;uniform float time,day;uniform vec3 sun,sunC,amb;void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;
 vec2 a=(texture2D(tN,w.xz*.012+time*.004).rg-.5)*1.1+(texture2D(tN,w.zx*.037-time*.009).gb-.5)*.9+(texture2D(tN,w.xz*.15+time*.02).gb-.5)*.55*smoothstep(500.,60.,D);float uz=smoothstep(200.,2500.,D);vec3 n=normalize(vec3(a.x*mix(.34,.14,uz),1.,a.y*mix(.34,.14,uz)));
 float f=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 sk=gok(normalize(R),4.)+kutup(tN,normalize(R),time);vec3 c=mix(amb*vec3(.035,.10,.115),sk,f)+sunC*(pow(max(dot(R,sun),0.),220.)*5.+pow(max(dot(R,sun),0.),30.)*.25);
 gl_FragColor=vec4(sis(c,-V,D),1.);}`}));wt.position.set(-4700,YW,1000);wt.frustumCulled=false;acik.add(wt);const gl=new THREE.Mesh(new THREE.CircleGeometry(372,96).rotateX(-Math.PI/2),wt.material);gl.position.set(GC[0],GY,GC[1]);gl.frustumCulled=false;acik.add(gl)}

/* ---------- Ağaç, çalı ve ot: gerçek ağaç modellerinden alınmış görüntüler ---------- */
const atl=TL.load(base+'agac.webp');atl.colorSpace=THREE.SRGBColorSpace;atl.anisotropy=4;
const HU={x:[],};const hc2=(x,y,w,h,en,boy)=>({u:[x/2048,1-(y+h)/1536,w/2048,h/1536],en,boy});
const TIP=[...Array(8).keys()].map(i=>hc2(i*256,0,256,640,[6.6,6.6,5.7,5.9,8.2,7,7.3,7.5][i],[16.5,16.5,14.2,14.8,20.4,17.5,18.2,18.7][i])).concat([hc2(0,640,400,512,6.4,8.2),hc2(400,640,512,512,8.4,8.4),hc2(912,640,336,512,5.7,8.7),hc2(1248,640,416,512,7.0,8.6),hc2(1664,640,384,512,6.6,8.6),hc2(0,1415,512,121,2.6,0.63),hc2(512,1421,512,115,2.6,0.60),hc2(1024,1446,256,90,2.6,0.91),hc2(1280,1448,256,88,2.6,0.89),hc2(1536,1435,256,101,2.4,0.95),hc2(1792,1402,256,134,2.4,1.26)]);
const bV=`attribute vec4 iP;attribute vec4 iU;attribute vec2 iE;varying vec2 v;varying vec3 w;varying float hY,ko;uniform float uz0,uz1;void main(){vec3 R=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float d=length(iP.xyz-kam);float k=iP.w*smoothstep(uz1,uz0,d)*step(uyk,d);w=iP.xyz+R*position.x*iE.x*abs(k)+vec3(0.,position.y*iE.y*abs(k),0.);hY=position.y;ko=fract(iP.x*.137+iP.z*.071);float fl=step(.5,fract(iP.x*.73))*2.-1.;v=iU.xy+vec2((position.x*fl+.5)*iU.z,position.y*iU.w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const kamU={value:new THREE.Vector3()};
const UYK={value:0},SIF={value:0};const bitki=(a,b,ot)=>{const u={uyk:a>1000?UYK:SIF,...U,...D,tT:{value:atl},kam:kamU,uz0:{value:a},uz1:{value:b}},m=new THREE.ShaderMaterial({uniforms:u,side:DS2,alphaToCoverage:true,vertexShader:'uniform vec3 kam;uniform float uyk;'+bV,fragmentShader:GOL+HAVA+`varying vec2 v;varying vec3 w;varying float hY,ko;uniform sampler2D tT,tN;uniform vec3 amb,sun,sunC;uniform float day,bK,time;void main(){vec4 t=texture2D(tT,v);float e=${ot?'.30':'mix(.36,mix(.10,.30,smoothstep(.22,.50,hY)),smoothstep(50.,260.,length(cameraPosition-w)))'};t.a=clamp((t.a-e)/max(fwidth(t.a),.02)+.5,0.,1.);if(t.a<.04)discard;vec3 V=normalize(cameraPosition-w);float D=length(cameraPosition-w);
  float ar=max(dot(-V,sun),0.),SH=${ot?'gol(w+vec3(0.,.3,0.))':'1.'}*bulut(tN,w.xz,time,bK);vec3 c=t.rgb*mix(vec3(.90,.92,.86),vec3(1.16,1.08,.92),ko);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.92)*vec3(1.02,1.02,.92);if(v.x>.5&&v.y>.583)c*=vec3(.80,1.06,.74);if(sb>.5){float l=dot(c,vec3(.3,.59,.11)),z=fract(ko*3.7);${ot?'c=mix(c,l*vec3(1.55,1.18,.52),.72);':'if(v.y<.583){vec3 s=ko<.22?vec3(1.75,.42,.10):mix(vec3(1.95,.82,.10),vec3(1.75,1.28,.22),z);c=mix(c,l*s*1.18,.90);}else c*=vec3(1.02,.97,.90);'}}${ot?'if(kar.x>.5&&ko<.62)discard;':''}${ot?'c*=mix(vec3(3.0,2.25,1.55),vec3(1.75,2.0,1.35),smoothstep(.35,.75,ko))*(.62+.62*smoothstep(0.,.8,hY));':''}
  vec3 L=amb*1.75*(.45+.55*smoothstep(0.,.55,hY))+sunC*SH*(1.05+pow(ar,6.)*1.6)*mix(.55,1.,smoothstep(0.,.4,hY))+vec3(1.,.8,.55)*lamp*${ot?'.42*(1.-.93*kar.x)':'.10*smoothstep(26.,2.,w.y)'};
  {float lm=dot(t.rgb,vec3(.3,.59,.11));c=mix(c,vec3(.60,.65,.745),kar.x*${ot?'(.70+.28*hY)':'smoothstep(.030,.20,lm+hY*.05)*.74*smoothstep(.14,.42,hY)'});}L+=farI(w,normalize(vec3(V.x,.15,V.z)))*1.1;
  gl_FragColor=vec4(sis(c*L,-V,D),t.a);}`});
 const dm=new THREE.ShaderMaterial({uniforms:u,side:DS2,vertexShader:'uniform vec3 kam;uniform float uyk;'+bV,fragmentShader:`#include <packing>\nvarying vec2 v;uniform sampler2D tT;void main(){if(texture2D(tT,v).a<.4)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});return[m,dm]};
const bG=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
function serp(L,mt,ch,golgeli,uz){const B={};for(const t of L){const k=Math.floor(t[0]/ch)+'_'+Math.floor(t[2]/ch);(B[k]||=[]).push(t)}for(const k in B){const l=B[k],g=new THREE.InstancedBufferGeometry();g.index=bG.index;g.setAttribute('position',bG.attributes.position);const a=new Float32Array(l.length*4),b=new Float32Array(l.length*4),e=new Float32Array(l.length*2);const bx=new THREE.Box3(),v=new THREE.Vector3();l.forEach((t,i)=>{const T=TIP[t[5]];a.set([t[0],t[1],t[2],t[3]],i*4);b.set(T.u,i*4);e.set([T.en,T.boy],i*2);bx.expandByPoint(v.set(t[0],t[1]+8,t[2]))});
  g.setAttribute('iP',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iU',new THREE.InstancedBufferAttribute(b,4));g.setAttribute('iE',new THREE.InstancedBufferAttribute(e,2));g.instanceCount=l.length;g.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=14;const m=new THREE.Mesh(g,mt[0]);m.customDepthMaterial=mt[1];m.castShadow=!!golgeli;m.userData.uz=uz;if(!golgeli)m.layers.set(1);acik.add(m)}}
/* [başlangıç, bitiş, ağaç türleri] */
export const AGYOL=[[1260,1690,[0,1,2,3,0,1]],[3600,4230,[4,5,6,7,4,7]],[5190,5960,[0,1,2,3,4,0]],[6940,7560,[4,6,7,5,4,7]],[8250,8980,[0,1,2,3]]];
const AGL=[],TT3=[];{const T=[],C=[],G=[],P={};const koy=(x,z,s,tipler,k,L,q)=>{const r=yakin2(x,z);if(r.d<(L===G?4.7:L===C?6:8.5)||Math.hypot(x-SEY[0],z-SEY[1])<(L===G?17:30))return;const y=terr(x,z,q,r),gk=golK(x,z);if(y<-7||gk<1.02||y<GY+.4&&gk<1.4)return;if(L===T&&(Math.hypot(x-KOY[0],z-KOY[1])<118||x>1230&&x<1430&&z>88&&z<330))return;L.push([x,y-.12*k-.05,z,k,s,tipler[rnd()*tipler.length|0]])};
 const orman=(x,z)=>nz(x/210+5,z/210)*.62+nz(x/64+1,z/64)*.38;
 for(let k=0;k<26000&&T.length<7600;k++){const s=rnd()*HL,sd=rnd()<.5?-1:1,l=HRW+9+Math.pow(rnd(),1.9)*430;hAt(s,o);const x=o.x-o.tz*l*sd,z=o.z+o.tx*l*sd,q=yakin(x,z);if(q.d<HRW+8||UST.some(u=>Math.abs(ds(q.s,u))<26&&q.d<110))continue;const f=orman(x,z);if(f<.50+(rnd()-.5)*.10)continue;const yr=YAR.some(([a,b,c])=>c===q.sd&&q.s>a&&q.s<b&&q.d<HRW+24);if(yr)continue;
  const cam=nz(x/300+20,z/300)<.52;koy(x,z,s,cam?[0,1,2,3,0,1,2,3,4,5]:[8,9,10,8,11,12,5,7],.72+rnd()*.62,T,q)}
 for(let k=0;k<900;k++){const s=rnd()*HL,l=(rnd()<.5?-1:1)*(HRW+10+rnd()*120);hAt(s,o);const x=o.x-o.tz*l,z=o.z+o.tx*l,q=yakin(x,z);if(q.d<HRW+9)continue;koy(x,z,s,[8,9,10,11,12],.75+rnd()*.55,T,q)}
 for(let k=0;k<5200;k++){const s=rnd()*HL,l=(rnd()<.5?-1:1)*(HRW+5+Math.pow(rnd(),1.6)*70);hAt(s,o);const x=o.x-o.tz*l,z=o.z+o.tx*l;if(orman(x,z)<.42)continue;if(YAR.some(([a,b,c])=>c===Math.sign(l)&&s>a&&s<b)&&Math.abs(l)<HRW+34)continue;koy(x,z,s,[15,16,17,18,17,18],.45+rnd()*.75,C,{d:Math.abs(l),s,sd:Math.sign(l)})}
 for(let k=0;k<34000;k++){const s=rnd()*HL,l=(rnd()<.5?-1:1)*(HRW+1.7+Math.pow(rnd(),1.5)*17);hAt(s,o);const x=o.x-o.tz*l,z=o.z+o.tx*l;if(nz(x/9,z/9)<.30)continue;if(YAR.some(([a,b,c])=>c===Math.sign(l)&&s>a&&s<b)&&Math.abs(l)>HRW+4.2)continue;koy(x,z,s,[13,14],.6+rnd()*.8,G,{d:Math.abs(l),s,sd:Math.sign(l)})}
 for(let k=0;k<30000;k++){const s=rnd()*HL,l=(rnd()<.5?-1:1)*(HRW+11+Math.pow(rnd(),1.25)*46);hAt(s,o);const x=o.x-o.tz*l,z=o.z+o.tx*l;if(nz(x/13+4,z/13)<.36||YAR.some(([a,b,c])=>c===Math.sign(l)&&s>a-60&&s<b+60))continue;koy(x,z,s,[13,14],.8+rnd()*1.0,G,{d:Math.abs(l),s,sd:Math.sign(l)})}
 for(let k=0;k<9000;k++){const x=720+rnd()*1400,z=-150+rnd()*1640,q=yakin(x,z);if(q.d<HRW+120)continue;const f=orman(x,z)+.10*smooth(500,950,z);if(f<.50+(rnd()-.5)*.12)continue;const cam=nz(x/300+20,z/300)<.60;koy(x,z,q.s,cam?[0,1,2,3,0,1,2,3,4,5]:[8,9,10,8,11,12,5,7],.72+rnd()*.62,T,q)}
 for(const y of YOL2)for(let i=0;i<y.N;i+=1)for(let j=0;j<9;j++){const p=y.p[i],t=y.t[i],l=(rnd()<.5?-1:1)*(5+Math.pow(rnd(),1.5)*24),x=p.x-t.z*l+(rnd()-.5)*4,z=p.z+t.x*l+(rnd()-.5)*4;const q=yakin(x,z);if(q.d<HRW+3)continue;if(j<7)koy(x,z,q.s,[13,14],.7+rnd()*.9,G,q);else if(rnd()<.35)koy(x,z,q.s,[15,16,17,18],.5+rnd()*.6,C,q)}
 /* yolun hemen kenarında uzun ağaçlı bölümler: sıra sıra yüksek çamlar */
 for(const[a,b,tp]of AGYOL)for(const sd of[-1,1]){const n=yakin;for(let r=0;r<4;r++){const ar=[7.5,8.5,10,12][r];for(let s=a+(r%2)*ar*.5;s<b;s+=ar){const ss=s+(rnd()-.5)*2.6,l=HRW+[5.4,10.5,16.5,24][r]+(rnd()-.5)*[1.2,3,4,6][r];if(rnd()<[.04,.10,.16,.25][r]||UST.some(u=>Math.abs(ds(ss,u))<30)||YAR.some(([c,d,e])=>e===sd&&ss>c-20&&ss<d+20))continue;hAt(ss,o);const x=o.x-o.tz*l*sd,z=o.z+o.tx*l*sd,q=n(x,z);if(q.d<HRW+4.2)continue;const uc=Math.min(1,Math.min(ss-a,b-ss)/60);koy(x,z,ss,tp,(1.12+rnd()*.34)*(.80+.20*uc),T,q)}}
  for(let k=0;k<(b-a)*.30;k++){const ss=a+rnd()*(b-a),l=HRW+30+rnd()*45;hAt(ss,o);const x=o.x-o.tz*l*sd,z=o.z+o.tx*l*sd,q=n(x,z);if(q.d<HRW+20||UST.some(u=>Math.abs(ds(ss,u))<34))continue;koy(x,z,ss,tp,.95+rnd()*.5,T,q)}}
 TT3.push(...T);for(const t of T)AGL.push([t[0],t[2],.16+.16*t[3]]);
 serp(T,bitki(1500,1900),340,1,1900);serp(C,bitki(420,520),300,1,520);serp(G,bitki(105,165,1),120,0,165)}

const engU=[],kutU=[];
/* Yakındaki ağaçlar gerçek üç boyutlu model: gövde + dal kümeleri. Uzaktakiler resim */
const YR=matchMedia('(pointer:coarse)').matches?70:84,MX3=matchMedia('(pointer:coarse)').matches?64:90,TUR3=['firA','firA','firB','firB','cam','cam','cam','cam','mese','mese','mese','ada','ada'],A3={};
const a3V=(yap)=>`varying vec2 v;varying vec3 w,nn;varying float hY,ko;uniform vec3 kam;uniform float time,H,uyk;void main(){vec4 p=vec4(position,1.);vec3 o=instanceMatrix[3].xyz;ko=fract(o.x*.137+o.z*.071);hY=clamp(position.y/H,0.,1.);${yap?'p.xyz+=vec3(sin(time*1.7+position.x*2.+o.x),sin(time*2.3+position.z*3.),cos(time*1.4+position.y*2.+o.z))*.035*(.3+hY);':''}p=instanceMatrix*p;w=p.xyz;nn=normalize(mat3(instanceMatrix)*normal);v=uv;gl_Position=projectionMatrix*viewMatrix*p;if(length(o-kam)>=uyk)gl_Position=vec4(2.,2.,2.,0.);}`;
const a3F=yap=>GOL+HAVA+`varying vec2 v;varying vec3 w,nn;varying float hY,ko;uniform sampler2D tT,tN;uniform vec3 amb,sun,sunC;uniform float bK,time;void main(){vec4 t=texture2D(tT,v);${yap?'t.a=clamp((t.a-.34)/max(fwidth(t.a),.03)+.5,0.,1.);if(t.a<.04)discard;':'t.a=1.;'}vec3 V=normalize(cameraPosition-w);float D=length(cameraPosition-w);vec3 N=normalize(nn);
 vec3 c=t.rgb*${yap?'mix(vec3(.88,.95,.80),vec3(1.20,1.08,.86),ko)*1.12':'vec3(.80,.76,.72)'};${yap===2?'if(sb>.5){float l=dot(c,vec3(.3,.59,.11));vec3 s=ko<.22?vec3(1.75,.42,.10):mix(vec3(1.95,.82,.10),vec3(1.75,1.28,.22),fract(ko*3.7));c=mix(c,l*s*1.18,.90);}':''}float SH=gol(w+N*.12)*bulut(tN,w.xz,time,bK);float nl=dot(N,sun);float df=${yap?'mix(max(nl,0.),.5+.5*nl,.55)':'max(nl,0.)'};float ar=pow(max(dot(-V,sun),0.),5.);
 {float lt=dot(t.rgb,vec3(.33));c=mix(c,vec3(.50,.55,.64)${yap?'*clamp(.30+lt*3.6,.3,1.15)':''},kar.x*smoothstep(${yap?'.10,.34':'.45,.8'},${yap?'lt*1.5+N.y*.16':'N.y+(lt-.15)*1.2'})*${yap?'.66':'.78'});}
 vec3 L=amb*1.85*(.42+.58*hY)*(.72+.28*N.y)+sunC*SH*(df*1.75${yap?'+ar*vec3(1.5,1.6,.55)*1.3':''})+farI(w,N*.5+V*.5)*1.1+vec3(1.,.8,.55)*lamp*.10*smoothstep(24.,2.,w.y);gl_FragColor=vec4(sis(c*L,-V,D),t.a);}`;
export const agac3=al('agac3.bin').then(async({b,O,H:J})=>{const n=O-4,tY=await new Promise((r,j)=>{const t=TL.load(base+'agac3.webp',()=>r(t),undefined,j);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8}),kb=[dok('kabuk1.jpg',1),dok('kabuk2.jpg',1)];
 for(const k in J){if(k==='flt')continue;const e=J[k],ge=(...l)=>{const g=new THREE.BufferGeometry();l.forEach((q,i)=>g.setAttribute(['position','normal','uv'][i],new THREE.BufferAttribute(new Float32Array(b,4+n+e[q][0],e[q][1]),i===2?2:3)));return g},u={...U,...D,kam:kamU,uyk:UYK,H:{value:e.H}},mk=(g,tx,yap)=>{const m=new THREE.ShaderMaterial({uniforms:{...u,tT:{value:tx}},side:yap?DS2:THREE.FrontSide,alphaToCoverage:!!yap,vertexShader:a3V(yap),fragmentShader:a3F(yap)}),q=new THREE.InstancedMesh(g,m,MX3);q.count=0;q.frustumCulled=false;q.castShadow=true;q.customDepthMaterial=new THREE.ShaderMaterial({uniforms:m.uniforms,side:DS2,vertexShader:a3V(yap),fragmentShader:`#include <packing>\nvarying vec2 v;uniform sampler2D tT;void main(){${yap?'if(texture2D(tT,v).a<.4)discard;':''}gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});acik.add(q);return q};
  A3[k]={H:e.H,g:mk(ge('gp','gn','gu'),kb[k==='mese'||k==='ada'?1:0],0),y:mk(ge('kp','kn','ku'),tY,k==='mese'||k==='ada'?2:1)}}
 UYK.value=YR}).catch(()=>{});
const T3H={};for(const t of TT3)(T3H[Math.floor(t[0]/60)+'_'+Math.floor(t[2]/60)]||=[]).push(t);let a3n=0;const _a3=new THREE.Matrix4(),_q3=new THREE.Quaternion(),_v3=new THREE.Vector3(),_s3=new THREE.Vector3(),_Y=new THREE.Vector3(0,1,0);
export function agacGuncelle(){if(!A3.cam||a3n++%10)return;const yr=Q.tier>2?46:YR,p=kamU.value,a=Math.floor(p.x/60),b=Math.floor(p.z/60),L=[];for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){const q=T3H[i+'_'+j];if(q)for(const t of q){const d=(t[0]-p.x)**2+(t[2]-p.z)**2;if(d<(yr+9)**2)L.push([d,t])}}L.sort((x,y)=>x[0]-y[0]);for(const k in A3)A3[k].n=0;
 let dm=yr;for(const[dd,t]of L){const e=A3[TUR3[t[5]]];if(!e)continue;if(e.n>=MX3){dm=Math.min(dm,Math.sqrt(dd));continue}const h=Math.abs(Math.sin(t[0]*12.9+t[2]*7.7)*437)%1,s=TIP[t[5]].boy*t[3]/e.H;_a3.compose(_v3.set(t[0],t[1],t[2]),_q3.setFromAxisAngle(_Y,h*6.283),_s3.set(s*(.92+.16*h),s,s*(.92+.16*h)));e.g.setMatrixAt(e.n,_a3);e.y.setMatrixAt(e.n++,_a3)}
 UYK.value=dm;for(const k in A3){const e=A3[k];for(const q of[e.g,e.y]){q.count=e.n;q.visible=e.n>0;q.instanceMatrix.needsUpdate=true}}}

/* ---------- Üst geçit, levha, direk ---------- */
for(const s of UST){hAt(s,o);{const a=Math.atan2(o.tx,o.tz);for(const z of[-3.6,0,3.6])engU.push([o.x+o.tx*z,o.z+o.tz*z,.75]);for(const x of[-1,1])kutU.push([o.x-o.tz*x*(HRW+7.5),o.z+o.tx*x*(HRW+7.5),a,1.7,5.8])}const g=new THREE.Group();g.position.set(o.x,0,o.z);g.rotation.y=Math.atan2(o.tx,o.tz);const b=(w,h,d,x,y,z=0,m=conc)=>{const G=new THREE.BoxGeometry(w,h,d),u=G.attributes.uv,n=G.attributes.normal;for(let i=0;i<u.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));u.setXY(i,u.getX(i)*(nx>.5?d:w)/3,u.getY(i)*(ny>.5?d:h)/3)}const q=new THREE.Mesh(G,m);q.position.set(x,y,z);g.add(q)};
 b(96,1.3,11,0,6.75);b(96,.9,.35,0,7.75,5.3);b(96,.9,.35,0,7.75,-5.3);for(const z of[-3.6,0,3.6])b(.95,6.4,.95,0,3,z);for(const x of[-1,1]){b(3.2,7.2,11.4,x*(HRW+7.5),2.7)}b(1.3,.8,9.6,0,5.9);for(const z of[5.32,-5.32])b(96,.06,.06,0,8.6,z,steel);acik.add(g)}
const engL=[];export const lampsO=[];const lampM=new THREE.MeshBasicMaterial({color:0xffffff});
{const n=Math.floor(HL/45),o2={},p2=mergeGeometries([new THREE.CylinderGeometry(.09,.17,14,10).translate(0,7,0),new THREE.CylinderGeometry(.05,.06,4.4,8).rotateZ(Math.PI/2-.10).translate(2.15,14.1,0),new THREE.CylinderGeometry(.05,.06,4.4,8).rotateZ(-Math.PI/2+.10).translate(-2.15,14.1,0)]),bas=mergeGeometries([new THREE.BoxGeometry(1.25,.12,.36).translate(4.6,14.32,0),new THREE.BoxGeometry(1.25,.12,.36).translate(-4.6,14.32,0)]),h2=mergeGeometries([new THREE.BoxGeometry(1.0,.03,.28).translate(4.6,14.25,0),new THREE.BoxGeometry(1.0,.03,.28).translate(-4.6,14.25,0)]);
 const ks=Array.from({length:n},(_,i)=>i*45).filter(s=>!UST.some(u=>Math.abs(ds(s,u))<9));for(const[g,m]of[[p2,gal],[bas,steel],[h2,lampM]])im(g,m,ks.length,(M,i)=>onH(M,ks[i],0,0));for(const s of ks){hAt(s,o2);engL.push([o2.x,o2.z,.2])}for(const s of ks)for(const l of[-4.6,4.6]){hAt(s,o2);lampsO.push(new THREE.Vector3(o2.x-o2.tz*l,14,o2.z+o2.tx*l))}}
const halo=(()=>{const g=new THREE.BufferGeometry().setFromPoints(lampsO),m=new THREE.PointsMaterial({map:softTex,size:7,color:0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),p=new THREE.Points(g,m);m.onBeforeCompile=s=>{s.uniforms.fogD=D.fogD;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vD;').replace('#include <fog_vertex>','vD=-mvPosition.z;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vD;uniform float fogD;').replace('#include <opaque_fragment>','outgoingLight*=exp(-pow(vD*fogD,1.15)*1.1);\n#include <opaque_fragment>')};p.frustumCulled=false;p.layers.set(1);acik.add(p);return m})();
const signTex=(rows,bg)=>canvasTex(1024,320,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=8;g.beginPath();g.roundRect(12,12,w-24,h-24,18);g.stroke();g.fillStyle='#fff';g.textBaseline='middle';rows.forEach((r,i)=>{const y=h*(i+.5)/rows.length+4;g.font='700 92px "Saira Condensed",sans-serif';g.textAlign='left';g.fillText(r[0],60,y);g.textAlign='right';g.fillText(r[1],w-60,y)})});
const sgM=[],Y='#0a5b36',MV='#0b4a94';for(const[s,d,rows,bg]of[[190,1,[['Boğaz Köprüsü','250 m'],['Ankara','442']],Y],[1480,1,[['Ankara','440'],['Digor','1 215']],Y],[2900,1,[['Dinlenme tesisi','2 km']],MV],[4300,1,[['Ankara','437'],['Digor','1 212']],Y],[5700,1,[['Boğaz Köprüsü','3 km']],Y],[7300,1,[['Ankara','434'],['Digor','1 209']],Y],[1420,-1,[['Boğaz Köprüsü','250 m']],Y],[3300,-1,[['Digor','1 211'],['Ankara','436']],Y],[5400,-1,[['Dinlenme tesisi','1,5 km']],MV],[6700,-1,[['Digor','1 208'],['Ankara','433']],Y]]){if(s>HL-40)continue;hAt(s,o);const g=new THREE.Group();g.position.set(o.x,0,o.z);g.rotation.y=Math.atan2(o.tx,o.tz)+(d>0?0:Math.PI);const X=HRW+1.1;
 const P=[],b=(w,h,e,x,y,z=0,r=0)=>P.push(new THREE.BoxGeometry(w,h,e).rotateZ(r).translate(x,y,z));for(const z of[-.45,.45]){b(.28,8.8,.28,-X,4.4,z);b(X-.6,.16,.16,-X/2-.3,8.7,z);b(X-.6,.16,.16,-X/2-.3,7.3,z);for(let k=0;k<17;k++)b(.07,2.0,.07,-1.2-k*1.5,8,z,k%2?.78:-.78)}b(.28,8.8,.28,-.0,4.4);const q=new THREE.Mesh(mergeGeometries(P),gal);g.add(q);
 const m=new THREE.MeshBasicMaterial({map:signTex(rows,bg)});sgM.push(m);const p=new THREE.Mesh(new THREE.PlaneGeometry(9.6,3.0),m);p.position.set(-12,8.0,-.62);p.rotation.y=Math.PI;g.add(p);const ar=new THREE.Mesh(new THREE.BoxGeometry(9.6,3.0,.06),steel);ar.position.set(-12,8.0,-.57);g.add(ar);acik.add(g)}
/* yüksek gerilim hattı */
{const P=[],cb=(a,b,r=.09)=>{const A_=new THREE.Vector3(...a),B_=new THREE.Vector3(...b),d=B_.clone().sub(A_),g=new THREE.BoxGeometry(r,d.length(),r).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())).translate(...A_.add(B_).multiplyScalar(.5).toArray());P.push(g)};
 const w=y=>y<22?lerp(3.6,1.1,y/22):lerp(1.1,.45,(y-22)/14),C4=[[1,1],[1,-1],[-1,-1],[-1,1]];for(let i=0;i<9;i++){const y0=i*4,y1=y0+4,a=w(y0),b=w(y1);C4.forEach(([p,q],k)=>{const[r,t]=C4[(k+1)%4];cb([p*a,y0,q*a],[p*b,y1,q*b],.16);cb([p*a,y0,q*a],[r*b,y1,t*b]);cb([r*a,y0,t*a],[p*b,y1,q*b]);cb([p*b,y1,q*b],[r*b,y1,t*b])})}
 for(const[y,l]of[[22.5,6.5],[28,5.2],[33,4]])for(const s of[-1,1]){cb([0,y,.5],[s*l,y+.2,0],.13);cb([0,y,-.5],[s*l,y+.2,0],.13);cb([0,y+2,0],[s*l,y+.2,0],.1);cb([s*l,y+.2,0],[s*l,y-1.4,0],.12)}
 const g=mergeGeometries(P),H=[],TEL=[];for(const[x0,z0,x1,z1]of[[250,-1100,1500,3100],[1900,-1300,3500,1500],[-250,1750,3300,900]]){const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/310),y=Math.atan2(x1-x0,z1-z0);let pr=null;for(let i=0;i<=n;i++){let x=lerp(x0,x1,i/n),z=lerp(z0,z1,i/n),q=yakin(x,z);if(q.d<HRW+14){pr=null;continue}const h=terr(x,z,q);if(h<-5){pr=null;continue}H.push([x,h-.4,z,y]);const c=Math.cos(y),s=Math.sin(y),uc=[];for(const[yy,l]of[[22.5,6.5],[28,5.2],[33,4]])for(const k of[-1,1])uc.push([x+c*l*k,h+yy-1.6,z-s*l*k]);if(pr)uc.forEach((b,k)=>{const a=pr[k];for(let t=0;t<14;t++){const f=u=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)-9*4*u*(1-u)*.8,lerp(a[2],b[2],u)];TEL.push(...f(t/14),...f((t+1)/14))}});pr=uc}}
 im(g,gal,H.length,(M,i)=>M.makeRotationY(H[i][3]).setPosition(H[i][0],H[i][1],H[i][2])).layers.set(1);const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(TEL,3));const l=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x2a2e32,transparent:true,opacity:.55}));l.frustumCulled=false;l.layers.set(1);acik.add(l)}

/* ---------- Gökyüzü (fotoğraf) ve günün saati ---------- */
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...D,tN:U.tN,time:U.time,gd:{value:1},yer:{value:V3()},ez:{value:0}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:HAVA+`
varying vec3 d;uniform vec3 sun,sunC,yer;uniform float gd,ez,time;uniform sampler2D tN;void main(){vec3 v=normalize(d);vec3 c=gok(v,ez>.5?2.:0.);float s=max(dot(v,sun),0.);c+=sunC*gd*(smoothstep(.99990,.99996,s)*26.+pow(s,1800.)*4.+pow(s,60.)*.16);c+=kutup(tN,v,time);c=mix(c,gok(normalize(vec3(v.x,.03,v.z)),6.),smoothstep(.035,.0,v.y)*.8);if(ez>.5)c=mix(c,yer,smoothstep(.01,-.03,v.y));else if(fogD>.0011){float g=(fogD-.0011)*900./(.16+5.5*max(v.y,0.));c=mix(c,sisR(v),1.-exp(-g));}gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(3000,48,24),skyM);sky.renderOrder=-1;sky.frustumCulled=false;acik.add(sky);export const skyO=sky;
const GOK={},gokAl=f=>GOK[f]||=new Promise(r=>{const t=TL.load(base+f+'.jpg',()=>r(t),undefined,()=>r(t));t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=1;t.colorSpace=THREE.NoColorSpace});
const envs={};let ist=0;
const VAKIT=[{f:'g_gun',u:.5951,sun:[-.57,.65,-.46],k:[1.0,1.02,1.05],am:[.335,.425,.60],sc:[2.42,2.04,1.52],day:1,lamp:0,ex:.70,h:1.02,sl:4.7,d:.00030,gd:1,env:1,fl:.5},
 {f:'g_aksam',u:.6073,sun:[-.10,.139,.985],k:[.95,.88,.86],am:[.225,.235,.315],sc:[1.95,1.02,.46],day:.93,lamp:.7,ex:.98,h:.62,sl:2.6,d:.00024,gd:.7,env:1,fl:.30},
 {f:'g_gece',u:.5990,sun:[.30,.29,.90],k:[.030,.036,.050],am:[.026,.032,.050],sc:[.016,.020,.030],day:.5,lamp:1,ex:1.15,h:.40,sl:.30,d:.00040,gd:3,env:1.3,fl:0}];
const KAPALI=[{f:'g_kapali',u:.4686,k:[.80,.82,.86],am:[.36,.40,.46],sc:[.12,.12,.12],ex:.86,h:.55,sl:.35,d:.00055,gd:0,fl:0,lamp:.0},{f:'g_aksam2',u:.6102,k:[.20,.20,.25],am:[.105,.11,.145],sc:[.10,.06,.04],ex:1.2,h:.42,sl:.25,d:.00065,gd:0,fl:0,lamp:.95},{f:'g_kapali',u:.4686,k:[.066,.052,.046],am:[.032,.032,.040],sc:[0,0,0],d:.0011,gd:0,lamp:1}];
const ALACA={f:'g_aksam2',u:.6102,sun:[-.02,.06,.998],k:[.42,.34,.46],am:[.15,.135,.20],sc:[.20,.09,.10],day:.8,lamp:.95,ex:1.12,h:.5,sl:.5,d:.00036,gd:0,env:1,fl:0};
const KIS=[{f:'g_kapali',u:.4686,sun:[-.66,.30,-.69],k:[1.05,1.08,1.14],am:[.27,.32,.43],sc:[.60,.52,.41],day:1,lamp:.1,ex:.80,h:.72,sl:1.15,d:.00085,gd:.02,env:1,fl:0,far:.12},
 {f:'g_kapali',u:.4686,sun:[-.10,.34,.93],k:[.285,.245,.345],am:[.082,.072,.116],sc:[.045,.032,.05],day:.8,lamp:.7,ex:1.12,h:.30,sl:.22,d:.0024,gd:0,env:1,fl:0,far:.20},
 {f:'g_gece',u:.5990,sun:[.30,.62,.72],k:[.020,.026,.040],am:[.0125,.0155,.0225],sc:[.020,.026,.040],day:.5,lamp:1,ex:1.15,h:.10,sl:.16,d:.00050,gd:.25,env:.55,fl:0,far:.46,kut:1}];
const FARK=[0,.24,.95],ayar=(t,wet,kis)=>{const h=HV.h,hi=h?h.i:wet?3:0,P=havala(t===1.5?{...ALACA}:kis?{...KIS[t]}:{...VAKIT[t],...(hi?KAPALI[t]:{})},t,kis,hi,h);P.t=t;P.key=t+(kis?'q':'k')+hi+'_'+(h?h.mev:0);P.far??=t===1.5?.8:Math.max(FARK[t],wet?.3:0);P.kut??=0;const fi=Math.atan2(P.sun[2],P.sun[0]);P.skR=P.u-.5-fi/6.2831853;P.sun=new THREE.Vector3(...P.sun).normalize();P.gu=t===2?[.27,.38,.55]:t===1.5?[.62,.58,.82]:t?[.75,.78,.95]:[.82,.90,1];P.gz=t===2?[.02,.022,.025]:t===1.5?[.10,.09,.12]:[.20,.20,.14];if(kis){P.gu=[[.86,.92,1],[.70,.64,.92],[.30,.42,.62]][t|0];P.gz=[[.55,.60,.70],[.22,.20,.32],[.05,.065,.10]][t|0]}
 P.sr=t===2?[.68,.75,.86]:t===1.5?[.9,.55,.6]:t?(kis?[.8,.7,.95]:[1,.62,.34]):[1,.91,.77];P.yar=t===2?(kis?60:36):t?72:78;P.bk=!wet&&!kis&&t===0&&!hi?.50:0;P.fs=t===2?1.4:1.05;P.lv=t===2?.62:t?.55:.85;P.sr2=t?[1,.66,.34]:[1,.94,.82];P.shN=t===2&&!kis?1:0;P.tr=t?1:wet||kis?.6:.10;P.sg=t===2&&!kis?new THREE.Vector3(.32,.92,.24).normalize():P.sun.clone();P.env??=1;return P};
const carp=(a,m)=>a.map((v,i)=>v*(Array.isArray(m)?m[i]:m));
function havala(P,t,kis,hi,h){const g=t>=2?2:t>=1?1:0;
 if(kis&&t!==1.5){
  if(hi===0&&g<2){const V=VAKIT[g];Object.assign(P,{f:V.f,u:V.u,sun:V.sun,k:carp(V.k,g?[.92,.95,1.05]:[1.02,1.08,1.18]),am:g?[.20,.215,.33]:[.315,.395,.56],sc:g?[1.75,.90,.46]:[1.42,1.25,1.0],ex:g?.80:.46,h:g?.52:.80,sl:g?2.3:3.9,d:.00022,gd:g?.6:.9,fl:g?.3:.5,lamp:g?.6:0,far:g?.2:0})}
  else if(hi===1){P.d*=g===1?.45:.7;if(g===2)P.kut=.45}
  else if(hi===2){P.d=g===2?.0050:.0058;P.kut=0;P.sc=carp(P.sc,.25)}
  else if(hi===4){P.d=g===1?.0032:.0023;P.k=carp(P.k,.86);P.am=carp(P.am,.90);P.kut=0}
  else if(hi===5){P.d=g===2?.0085:.0105;P.k=carp(P.k,g===2?[1.9,1.9,1.9]:[.74,.76,.80]);P.am=carp(P.am,g===2?1.25:.80);P.sc=carp(P.sc,.12);P.kut=0;P.far=Math.max(P.far||0,g===0?.35:.6)}
 }else if(hi){
  if(hi===1)P.d=g===2?.0006:.00042;else if(hi===2)P.d=g===2?.0052:.0056;
  else if(hi===4){P.k=carp(P.k,.80);P.am=carp(P.am,.86);P.d=.0013}
  else if(hi===5){P.k=carp(P.k,g===2?.9:.50);P.am=carp(P.am,g===2?.9:.60);P.d=.0019;P.lamp=Math.max(P.lamp||0,g?1:.55)}
  if(hi===2)P.far=g===2?.95:.35}
 if(h&&h.mev===2&&!hi){P.sc=carp(P.sc,[1.02,.90,.70]);P.am=carp(P.am,[1.04,.99,.92])}
 if(h&&h.sis)P.d=[0,.00020,.0017,.0056,.0140][h.sis]*(g===2?.85:1);
 return P}
const kar_=(a,b,f)=>typeof a==='number'?lerp(a,b,f):Array.isArray(a)?a.map((v,i)=>lerp(v,b[i],f)):a?.isVector3?a.clone().lerp(b,f).normalize():f<.5?a:b;
export const HV={h:null,saat:0,kar:0,t:0,akan:0,wet:0,P:null};
function uygula(P){const C=(k,a,m=1)=>k.setRGB(a[0]*m,a[1]*m,a[2]*m);HV.P=P;D.sun.value.copy(P.sun);C(D.sunC.value,P.sc);C(D.amb.value,P.am);D.day.value=P.day;D.lamp.value=P.lamp;D.fogD.value=P.d;D.bK.value=P.bk;skyM.uniforms.gd.value=P.gd;TRU.lamp.value=P.tr;D.farK.value=P.far;D.kut.value=P.kut;
 C(FOG,P.am,P.fs);scene.fog.color.copy(FOG);scene.fog.density=P.d*.8;hemi.color.setRGB(...P.gu);hemi.groundColor.setRGB(...P.gz);hemi.intensity=P.h;sunL.color.setRGB(...P.sr);sunL.intensity=P.sl;
 gol.dir.copy(P.sg);gol.yar=P.yar;U.shN.value=P.shN;gol.sun=P.fl;lens.uniforms.sc.value.setRGB(...P.sr2);renderer.toneMappingExposure=P.ex;
 lampM.color.setRGB(...(P.lamp>.2?[9*P.lamp,6.0*P.lamp,3.2*P.lamp]:[.5,.5,.48]));{const sf=Math.min(3.2,P.d*420),q=P.lamp*(1-sf*.10);halo.size=7*(1+sf*.62);halo.color.setRGB(.30*q,.215*q,.125*q)}huzme.userData.k=Math.min(1,.045+P.d*105+(HV.h?.yag||0)*.16);for(const m of sgM)m.color.setScalar(P.lv);PENC.value=P.lamp;scene.environmentIntensity=P.env}
export const PENC={value:0};
export const huzme=ISK.huzmeKur(D);acik.add(huzme);acik.add(ISK.parla);const TK=[0,0,0,0,0,0,0,0],TB=[1,1,1];
/* trafikteki yakın arabaların lamba parlaması */
export function trafikIsik(cam,gc){const P=HV.P;if(!P)return;const ak=P.lamp>.25||(HV.h&&HV.h.i>1)||HV.kar;for(const c of cars){if(c.off||c.park)continue;const x=c.x+c.ex,z=c.z+c.ez,d=(x-cam.x)**2+(z-cam.z)**2;if(d>19e4)continue;TK[0]=TK[5]=ak?1:0;TK[1]=c.br?1:0;const S=c.S;ISK.araba(S.id,S.hl,S.w,x,c.y||0,z,c.h+c.eh,TK,TB,gc,cam,0)}}

const envYap=P=>{if(envs[P.key])return;const C=(k,a,m=1)=>k.setRGB(a[0]*m,a[1]*m,a[2]*m);const s=new THREE.Scene(),q=new THREE.Mesh(new THREE.SphereGeometry(60,48,24),skyM);s.add(q);skyM.uniforms.ez.value=1;const g0=skyM.uniforms.gd.value,m0=D.skM.value;skyM.uniforms.gd.value=g0*.12;C(skyM.uniforms.yer.value,P.am,HV.kar?.75:.30);
   if(P.lamp>.3)for(const X of[-7,7])for(let i=-3;i<=3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.4,.2,1.8),new THREE.MeshBasicMaterial({color:new THREE.Color(7*P.lamp,5.8*P.lamp,4.2*P.lamp)}));b.position.set(X,11,i*13);s.add(b)}
   const pm=new THREE.PMREMGenerator(renderer);envs[P.key]=pm.fromScene(s,0,.1,200).texture;pm.dispose();skyM.uniforms.ez.value=0;skyM.uniforms.gd.value=g0;D.skM.value=m0};
export function setTime(t,wet,kis=0,h){if(h)HV.h=h;D.sb.value=HV.h?.mev===2&&!kis?1:0;if(HV.h)D.krA.value=[.03,.26,.34,.62,.90,1][HV.h.i];const P=ayar(t,wet,kis),no=++ist,C=(k,a,m=1)=>k.setRGB(a[0]*m,a[1]*m,a[2]*m);D.kar.value.x=kis?1:0;HV.saat=t;HV.kar=kis?1:0;HV.wet=wet;HV.t=[0,1,3][t];HV.a=null;D.skR.value=P.skR;C(D.skK.value,P.k);D.skM.value=0;uygula(P);if(envs[P.key])scene.environment=envs[P.key];
 return gokAl(P.f).then(x=>{if(no!==ist)return;D.tSky.value=x;D.tSky2.value=x;envYap(P);scene.environment=envs[P.key]})}
/* Saat aksın: gündüz -> gün batımı -> alacakaranlık -> gece. Gökyüzü fotoğrafları birbirine karışır */
export function akit(dt){const L=HV.kar?[0,1,2]:[0,1,1.5,2],n=L.length-1,mx=n;if(HV.kar&&!HV.a)HV.t=HV.saat;HV.t=Math.min(mx,HV.t+dt);const i=Math.min(n-1,HV.t|0),f=HV.t-i,g=f*f*(3-2*f);if(HV.a!==i){HV.a=i;HV.A=ayar(L[i],HV.wet,HV.kar);HV.B=ayar(L[i+1],HV.wet,HV.kar);HV.ok=0;const no=ist,k=i;Promise.all([gokAl(HV.A.f),gokAl(HV.B.f)]).then(([a,b])=>{if(no!==ist||HV.a!==k)return;D.tSky.value=a;D.tSky2.value=b;D.skR.value=HV.A.skR;D.skR2.value=HV.B.skR;D.skK.value.setRGB(...HV.A.k);D.skK2.value.setRGB(...HV.B.k);HV.ok=1})}
 if(!HV.ok)return;D.skM.value=g;const P={};for(const k in HV.A)P[k]=kar_(HV.A[k],HV.B[k],g);uygula(P);const K=f<.5?HV.A:HV.B;if(HV.ek!==K.key){HV.ek=K.key;if(!envs[K.key]){const m=D.skM.value;D.skM.value=f<.5?0:1;envYap(K);D.skM.value=m}scene.environment=envs[K.key]}HV.saat=f<.5?Math.round(L[i]-.01):Math.round(L[i+1]-.01)}

/* Lapa lapa kar */
export const karY=(()=>{const n=6200,g=new THREE.InstancedBufferGeometry(),p=new Float32Array(n*4);for(let i=0;i<n*4;i++)p[i]=rnd();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('b',new THREE.InstancedBufferAttribute(p,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...U,...D,off:{value:new THREE.Vector3()},vel:{value:new THREE.Vector3()},sc:{value:500},amt:{value:0},isk:{value:new THREE.Color(0,0,0)}},vertexShader:`attribute vec4 b;uniform vec3 off,vel;uniform float time,ruK;varying float a;varying vec2 q;varying vec3 w;void main(){vec3 B=vec3(46.,18.,46.);vec3 p=b.xyz*B+off;float rz=ruK*ruK;p.x+=sin(time*.9+b.w*40.)*(.55+rz)+time*(1.1+15.*rz);p.z+=cos(time*.7+b.w*70.)*(.55+rz)+time*(.5+5.5*rz);p.y-=time*(1.05+b.w*.9+1.6*rz);w=mod(p-cameraPosition,B)-B*.5+cameraPosition;float d=length(w-cameraPosition);vec3 v=(w-cameraPosition)/d;
 vec3 st=(vec3(1.1+15.*rz,-1.5-1.6*rz,.5+5.5*rz)-vel)*.017;st-=v*dot(st,v)*.72;float sl=length(st);float r=(.007+.013*b.w*b.w)*(1.+d*.028);vec3 y=sl>1e-4?st/sl:vec3(0.,1.,0.);vec3 x=normalize(cross(v,y));y=normalize(cross(x,v));w+=x*position.x*r+y*position.y*(r+sl*.5);a=smoothstep(.9,3.2,d)*smoothstep(23.,14.,d)*mix(1.,r/(r+sl*.5),.62);q=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:HAVA+`uniform float amt;uniform vec3 amb,isk;varying float a;varying vec2 q;varying vec3 w;void main(){float r=length(vec2(q.x,max(abs(q.y)-.35,0.)/.65));float k=smoothstep(1.,.25,r)*a*amt;if(k<.01)discard;gl_FragColor=vec4(amb*2.1+vec3(.012)+isk*.55+farI(w,normalize(cameraPosition-w))*.75,k);}`});const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.layers.set(1);q.visible=false;acik.add(q);return q})();
/* Sonbaharda uçuşan yapraklar */
export const yapY=(()=>{const n=610,g=new THREE.InstancedBufferGeometry(),p=new Float32Array(n*4);for(let i=0;i<n*4;i++)p[i]=rnd();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('b',new THREE.InstancedBufferAttribute(p,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...D,amt:{value:1}},vertexShader:`attribute vec4 b;uniform float time,ruK;varying vec2 q;varying vec3 w,n;varying float kx;void main(){vec3 B=vec3(60.,9.,60.);float r1=b.w*50.,rz=.15+ruK;vec3 p=b.xyz*B;p.x+=time*(.8+9.*rz*rz)*(.7+.6*b.w)+sin(time*1.7+r1)*.9;p.z+=time*(.3+3.2*rz*rz)+cos(time*1.3+r1)*.9;p.y-=time*(.55+.5*b.w)*(1.-.35*ruK)+sin(time*2.1+r1)*.35;vec3 c=vec3(cameraPosition.x,4.3,cameraPosition.z);w=mod(p-c,B)-B*.5+c;float d=length(w-cameraPosition);
 float a=time*(2.+3.*b.w)+r1,e=time*(1.3+2.*b.w)+r1*2.;mat3 R=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(e),sin(e),0.,-sin(e),cos(e));float s=(.035+.030*fract(r1))*smoothstep(1.2,3.,d)*smoothstep(30.,22.,d);n=R*vec3(0.,0.,1.);w+=R*vec3(position.xy*vec2(.72,1.)*s,0.);q=position.xy;kx=fract(b.w*17.3);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:GOL+HAVA+`uniform vec3 amb,sun,sunC;varying vec2 q;varying vec3 w,n;varying float kx;void main(){float y=q.y*.5+.5,en=.95*pow(sin(3.1416*pow(y,.75)),.8)*(1.+.14*sin(q.y*17.));if(abs(q.x)>en||y<.02)discard;vec3 c=mix(vec3(.42,.10,.018),mix(vec3(.62,.27,.03),vec3(.55,.42,.06),smoothstep(.5,.9,kx)),smoothstep(.15,.5,kx));c*=.75+.5*smoothstep(.10,.0,abs(q.x))*.5+.25*sin(abs(q.x)*9.+q.y*12.)*.3;vec3 N=normalize(n);vec3 L=amb*2.+sunC*abs(dot(N,sun))*1.9*gol(w)+farI(w,normalize(cameraPosition-w));gl_FragColor=vec4(sis(c*L,normalize(w-cameraPosition),length(w-cameraPosition)),1.);}`});const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.layers.set(1);q.visible=false;acik.add(q);return q})();
/* en yakın yol lambaları: ıslak yoldaki yansımaları için */
export function lambaSec(cam,h){const s=Math.sin(h),k=Math.cos(h),L=[];for(const p of lampsO){const dx=p.x-cam.x,dz=p.z-cam.z,f=dx*s+dz*k;if(f<-20||f>420)continue;const l=Math.abs(dx*k-dz*s);if(l>160)continue;L.push([f<0?-f*3:f+l*.6,p])}L.sort((a,b)=>a[0]-b[0]);const q=D.lmq.value;for(let i=0;i<8;i++)L[i]?q[i].set(L[i][1].x,L[i][1].y+.25,L[i][1].z,smooth(400,300,L[i][0])):q[i].set(0,-99,0,0)}

/* Bariyer, ev, tabela gibi düz malzemelere kar örtüsü ve far ışığı */
export const donat=m=>{const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o.call(m,s,r);Object.assign(s.uniforms,D);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 dW,dN;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 n=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;n=mat3(instanceMatrix)*n;\n#endif\ndW=(modelMatrix*q).xyz;dN=normalize(mat3(modelMatrix)*n);}');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 dW,dN;\n'+HAVA).replace('#include <roughnessmap_fragment>','{vec3 n=normalize(dN);if(!gl_FrontFacing&&n.y<0.)n=-n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.65,.745),kar.x*smoothstep(.38,.72,n.y));}\n#include <roughnessmap_fragment>').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*farI(dW,normalize(cameraPosition-dW));').replace('#include <fog_fragment>','gl_FragColor.rgb=sis(gl_FragColor.rgb,normalize(dW-cameraPosition),length(dW-cameraPosition));')};m.customProgramCacheKey=()=>'dn'+(m.userData.ck||'');return m};
for(const m of[gal,conc,steel,brS])donat(m);

/* ---------- Trafik ---------- */
const MAXI=30,meshes=TRAF.map(i=>{const m=trafficMesh(i,MAXI);acik.add(m);return m}),uzakM=TRAF.map(i=>{const m=trafficMesh(i,MAXI,1);acik.add(m);return m});
/* önce uzaktan görünen hafif halleri, sonra yakın halleri */
let tyk=null;export const trafikYukle=()=>tyk||=Promise.all(uzakM.map(m=>m.yukle())).then(()=>{meshes.reduce((p,m)=>p.then(()=>m.yukle()),Promise.resolve()).catch(()=>{})}).catch(()=>{tyk=null});
const shT=canvasTex(64,128,(g,w,h)=>{g.filter='blur(7px)';g.fillStyle='rgba(0,0,0,.9)';g.fillRect(12,12,w-24,h-24)});
const shI=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false,color:0,polygonOffset:true,polygonOffsetFactor:-2}),90);shI.frustumCulled=false;shI.layers.set(1);acik.add(shI);
const TC=[0,0,0,6,6,7,16,15,3,1,16,9,12,7].map(i=>new THREE.Color(RENK[i][1]));
export const cars=[],parked=[],yarisci=[];const pk=[];
const mk=()=>{const k=TRAF.length<3?+(Math.random()>.82):Math.random()*TRAF.length|0;return{k,S:MODELS[TRAF[k]],col:TC[Math.random()*TC.length|0],x:0,z:0,h:0,v:0,ex:0,ez:0,eh:0,kx:0,kz:0,kr:0,dead:0,br:0,near:0,sp:0,net:1}};
const HIZ=[37,32.5,28.5,25,22];
function spawn(c,me,first){Object.assign(c,mk());let ok=false;const q=hLoc(me.x,me.z,{}),sg=Math.cos(me.h)*q.tz+Math.sin(me.h)*q.tx>0?1:-1;for(let t=0;t<14&&!ok;t++){c.dir=Math.random()<.62?sg:-sg;const ayni=c.dir===sg,rel=first?-80+Math.random()*620:(ayni&&(me.vx<26&&Math.random()<.45||me.vx<12)?-1:1)*(260+Math.random()*300);c.s=mod(q.s+rel*sg);c.ln=Math.random()*LN|0;c.vt=HIZ[c.ln]+Math.random()*4-1;c.lat=c.tl=c.dir*serit(c.ln);hwPos(c);
  const dd=Math.hypot(c.x-me.x,c.z-me.z);ok=dd>(first?22:230)&&!cars.some(k=>k!==c&&!k.off&&Math.hypot(k.x-c.x,k.z-c.z)<12)}c.off=!ok;c.v=c.vt*.9}
function hwPos(c){hAt(c.s,o);c.x=o.x-o.tz*c.lat;c.z=o.z+o.tx*c.lat;c.h=Math.atan2(o.tx*c.dir,o.tz*c.dir)}
export function resetTraffic(n,me){cars.length=0;for(let i=0;i<n;i++){const c=mk();cars.push(c);spawn(c,me,true)}}
export function stepTraffic(dt,me,meS){const mq=hLoc(me.x,me.z,{i:me.hi});
 for(const c of cars){if(c.off){if(Math.random()<dt*2)spawn(c,me);continue}const dd=Math.hypot(c.x-me.x,c.z-me.z);if(dd>640||c.dead>0&&dd>110){spawn(c,me);continue}
  if(c.dead>0){drift(c,dt);continue}
  const sx=Math.sin(c.h),sz=Math.cos(c.h);let gap=1e9,lv=0;const look=(x,z,v,hl,w)=>{const dx=x-c.x,dz=z-c.z,f=dx*sx+dz*sz;if(f<=0||f>110)return;const l=Math.abs(dx*sz-dz*sx);if(l<w+c.S.w+.25){const g=f-hl-c.S.hl;if(g<gap){gap=g;lv=v}}};
  for(const q of cars)if(q!==c&&!q.off)look(q.x+q.ex,q.z+q.ez,q.v*Math.max(0,Math.cos(q.h-c.h)),q.S.hl,q.S.w-.25);for(const q of yarisci)look(q.x,q.z,q.vx*Math.max(0,Math.cos(q.h-c.h)),q.S.hl,q.S.w-.1);look(me.x,me.z,Math.max(0,me.vx*Math.cos(me.h-c.h)),meS.hl,meS.w-.1);
  const vt=c.vt,s0=2.6+c.v*1.0+Math.max(0,c.v*(c.v-lv)/7.5);let a=1.9*(1-Math.pow(c.v/vt,4)-(gap<150?Math.pow(s0/Math.max(gap,.4),2):0));a=clamp(a,-8.5,1.9);c.v=Math.max(0,c.v+a*dt);c.br=a<-.9||c.v<.3?1:0;c.sp+=c.v*dt/c.S.r;
  c.s=mod(c.s+c.v*c.dir*dt);if(gap<46&&lv<c.v-.5&&Math.random()<dt*1.3&&Math.abs(c.lat-c.tl)<.3){const n=c.ln+(Math.random()<.65?-1:1);if(n>=0&&n<LN){const L=c.dir*serit(n),fre=(s,lat,m,p)=>!(Math.abs(lat-L)<2.4&&ds(s,c.s)*c.dir>-m&&ds(s,c.s)*c.dir<p);if(cars.every(k=>k===c||k.off||k.dir!==c.dir||fre(k.s,k.lat,18,20))&&fre(mq.s,mq.lat,28,14)&&yarisci.every(k=>fre(k.abs||0,k.lat,34,14))){c.ln=n;c.tl=L}}}
  const old=c.lat;c.lat+=clamp(c.tl-c.lat,-dt*1.8,dt*1.8)*Math.min(1,c.v/8);hwPos(c);c.h-=Math.atan2((c.lat-old)*c.dir/dt,Math.max(c.v,5))*.9}}
function drift(c,dt){c.v=0;const v=Math.hypot(c.kx,c.kz),d=Math.min(v,7.5*dt);if(v>0){c.kx-=c.kx/v*d;c.kz-=c.kz/v*d}c.ex+=c.kx*dt;c.ez+=c.kz*dt;c.eh+=c.kr*dt;c.kr*=Math.exp(-dt*2.6);if(v<.05){c.kx=c.kz=0;if(Math.abs(c.kr)<.03)c.kr=0}c.br=1}
const _m=new THREE.Matrix4(),_s=new THREE.Vector3();
export function drawTraffic(cam,h=0,ic=0){for(const m of meshes)m.count=0;for(const m of uzakM)m.count=0;let ns=0;const hs=Math.sin(h),hc=Math.cos(h),gor=(x,z)=>{const dx=x-cam.x,dz=z-cam.z,f=dx*hs+dz*hc,d=dx*dx+dz*dz;return d>4&&(f>-9||ic&&d<3600)&&(d<1e4||Math.abs(dx*hc-dz*hs)<f*1.35+12)};const put=c=>{let m=meshes[c.k];if(!m.hazir||(c.x+c.ex-cam.x)**2+(c.z+c.ez-cam.z)**2>2900)m=uzakM[c.k];if(m.count>=MAXI)return;const i=m.count++,x=c.x+c.ex,z=c.z+c.ez;_m.makeRotationY(c.h+c.eh).setPosition(x,.0,z);m.setMatrixAt(i,_m);m.geometry.attributes.iC.setXYZW(i,c.col.r,c.col.g,c.col.b,c.park&&!c.kx?0:c.br);m.geometry.attributes.iS.setX(i,(c.sp||0)%6.2832);if(ns<90){_m.scale(_s.set(c.S.w*2.75,1,c.S.hl*2.3));_m.elements[13]=HV.kar?.11:.034;shI.setMatrixAt(ns++,_m)}};
 for(const c of cars)if(!c.off&&gor(c.x+c.ex,c.z+c.ez))put(c);for(const p of pk)if(gor(p.x+p.ex,p.z+p.ez))put(p);
 for(const m of[...meshes,...uzakM]){if(!m.count&&!m.visible)continue;m.visible=m.count>0&&!!m.hazir;m.instanceMatrix.needsUpdate=true;m.geometry.attributes.iC.needsUpdate=m.geometry.attributes.iS.needsUpdate=true}{let k=0;for(const c of cars){if(k>5)break;if(c.off||c.dead||Math.hypot(c.x-cam.x,c.z-cam.z)>95)continue;D.tl.value[k++].set(c.x,c.z,Math.sin(c.h),Math.cos(c.h))}for(;k<6;k++)D.tl.value[k].set(1e5,1e5,0,1)}shI.count=ns;shI.instanceMatrix.needsUpdate=true}


/* ---------- Çarpışma: iki boyutlu katı cisim itmesi (çarpan araba gerçekten döner) ---------- */
function imp(c,m,nx,nz,rx,rz,e,mu,ovx=0,ovz=0,om=1e9){const s=Math.sin(c.h),k=Math.cos(c.h);let wx=s*c.vx+k*c.vy,wz=k*c.vx-s*c.vy;const I=m*1.9,px=wx+c.r*rz-ovx,pz=wz-c.r*rx-ovz,vn=px*nx+pz*nz;if(vn>=0)return 0;const a=rz*nx-rx*nz,J=-(1+e)*vn/(1/m+1/om+a*a/I),tx=-nz,tz=nx,vt=px*tx+pz*tz,b=rz*tx-rx*tz,Jt=clamp(-vt/(1/m+1/om+b*b/I),-mu*J,mu*J);
 wx+=(J*nx+Jt*tx)/m;wz+=(J*nz+Jt*tz)/m;c.r+=(a*J+b*Jt)/I;c.vx=s*wx+k*wz;c.vy=k*wx-s*wz;c._j=[J*nx+Jt*tx,J*nz+Jt*tz];return -vn}
/* cb(kuvvet, x, z, nx, nz) */
/* Ağaç, direk, ev: hepsi 20 metrelik karelere dizilir */
const ENG={},KUTU=[];export const engelKoy=(x,z,r)=>{(ENG[Math.floor(x/20)+'_'+Math.floor(z/20)]||=[]).push([x,z,r])},kutuKoy=(x,z,h,hx,hz)=>KUTU.push({x,z,s:Math.sin(h),k:Math.cos(h),hx,hz});
export function engel(c,S,m,cb){const s=Math.sin(c.h),k=Math.cos(c.h),R=S.w,hs=S.hl-R;let on=0;const vur=(nx,nz,pen,rx,rz)=>{c.x+=nx*pen;c.z+=nz*pen;const f=imp(c,m,nx,nz,rx-nx*R,rz-nz*R,.14,.35);if(f>.4){cb(f,c.x+rx-nx*R,c.z+rz-nz*R,nx,nz);on=1}};
 for(const t of[hs,0,-hs]){const rx=s*t,rz=k*t,a=Math.floor((c.x+rx)/20),b=Math.floor((c.z+rz)/20);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const L=ENG[i+'_'+j];if(L)for(const e of L){const dx=c.x+rx-e[0],dz=c.z+rz-e[1],d=Math.hypot(dx,dz);if(d<R+e[2]&&d>1e-3)vur(dx/d,dz/d,R+e[2]-d,rx,rz)}}
  for(const q of KUTU){const dx=c.x+rx-q.x,dz=c.z+rz-q.z;if(dx*dx+dz*dz>900)continue;const u=dx*q.k-dz*q.s,v=dx*q.s+dz*q.k,pu=clamp(u,-q.hx,q.hx),pv=clamp(v,-q.hz,q.hz);let nu=u-pu,nv=v-pv,d=Math.hypot(nu,nv),pen;if(d>R)continue;if(d<1e-3){if(q.hx-Math.abs(u)<q.hz-Math.abs(v)){nu=Math.sign(u)||1;nv=0;pen=q.hx-Math.abs(u)+R}else{nu=0;nv=Math.sign(v)||1;pen=q.hz-Math.abs(v)+R}}else{nu/=d;nv/=d;pen=R-d}vur(nu*q.k+nv*q.s,-nu*q.s+nv*q.k,pen,rx,rz)}}
 // çok dik yamaç duvar gibidir
 const y=Math.sign(c.vx)||1,ux=s*y,uz=k*y,h0=yer(c.x+ux*S.hl*.7,c.z+uz*S.hl*.7,_y).y,h1=yer(c.x+ux*(S.hl+.9),c.z+uz*(S.hl+.9),_y).y,eg=(h1-h0)/(S.hl*.3+.9);if(eg>1.0&&c.vx*y>.3){const f=imp(c,m,-ux,-uz,ux*S.hl,uz*S.hl,.1,.3);if(f>1)cb(f*.7,c.x+ux*S.hl,c.z+uz*S.hl,-ux,-uz);on=1}
 return on}
const _y={};
/* üstünde olunan yolun gidişi (köy yolu) */
export function y2yon(x,z,h){const r=yakin2(x,z);if(r.d>7)return null;const Y=YOL2[r.r],d=Math.sin(h)*r.t.x+Math.cos(h)*r.t.z<0?-1:1,al=n=>{const i=r.i+d*n;return Y.t[Y.kp?(i%Y.N+Y.N)%Y.N:clamp(i,0,Y.N-1)]},A=t=>Math.atan2(t.x*d,t.z*d),h0=A(r.t),a=Math.atan2(Math.sin(A(al(3))-h0),Math.cos(A(al(3))-h0));return{h0,kr:a/12,yh:A(al(7)),L:r.l*d}}
export function collide(c,S,m,cb){const s=Math.sin(c.h),k=Math.cos(c.h),R=S.w,hs=S.hl-R;let on=0;
 for(const t of[hs,0,-hs]){const rx=s*t,rz=k*t;let x=c.x+rx,z=c.z+rz,nx=0,nz=0,pen=0;
  const q=hLoc(x,z,{i:c.hi});c.hi=q.i;const l=q.lat,rnx=-q.tz,rnz=q.tx;const kp=q.s>BR[0]-24&&q.s<BR[1]+24;if(!kp||Math.abs(l)>HRW+3.6);else if(Math.abs(l)>HRW-R){const g=Math.sign(l);pen=Math.abs(l)-HRW+R;nx=-g*rnx;nz=-g*rnz}else if(Math.abs(l)<.36+R){const g=Math.sign(c.side||l||1);pen=.36+R-l*g;nx=g*rnx;nz=g*rnz}if(t===0)c.side=Math.sign(l);
  if(pen>0){c.x+=nx*pen;c.z+=nz*pen;const f=imp(c,m,nx,nz,rx-nx*R,rz-nz*R,.18,.30);on=1;if(f>.4||Math.abs(c.vx)>8)cb(f,x-nx*R,z-nz*R,nx,nz)}}
 for(const q of yarisci.length?[...cars,...yarisci]:cars){if(q.off)continue;const qx=q.x+q.ex,qz=q.z+q.ez;if((qx-c.x)**2+(qz-c.z)**2>49)continue;const H=q.h+q.eh,qs=Math.sin(H),qk=Math.cos(H),qR=q.S.w,qh=q.S.hl-qR;
  for(const t of[hs,0,-hs])for(const u of[qh,0,-qh]){const rx=s*t,rz=k*t,ax=qx+qs*u,az=qz+qk*u,dx=c.x+rx-ax,dz=c.z+rz-az,d=Math.hypot(dx,dz);if(d>=R+qR||d<1e-3)continue;const nx=dx/d,nz=dz/d,p=R+qR-d,M=q.S.kg;c.x+=nx*p*.6;c.z+=nz*p*.6;q.ex-=nx*p*.4;q.ez-=nz*p*.4;const vx=q.dead?q.kx:qs*q.v,vz=q.dead?q.kz:qk*q.v,f=imp(c,m,nx,nz,rx-nx*R,rz-nz*R,.12,.25,vx,vz,M);
   if(f>0){const j=c._j,ox=ax+nx*qR-qx,oz=az+nz*qR-qz;q.kx=vx-j[0]/M;q.kz=vz-j[1]/M;q.kr+=clamp((oz*-j[0]-ox*-j[1])/(M*1.9),-3,3);if(q.yar){q.vx=Math.max(0,q.kx*qs+q.kz*qk);q.lv=clamp((q.lv||0)-q.kx*qk+q.kz*qs,-3,3);q.qv+=clamp(f*.03,0,.2)*Math.sign(q.lv||1)}else if(f>.8||q.dead)q.dead=1;if(!q.dead){q.kx=q.kz=q.kr=0}cb(f*.9,ax+nx*qR,az+nz*qR,nx,nz,q)}}}
 return on}
for(const e of[...engL,...engU,...AGL])engelKoy(...e);for(const e of kutU)kutuKoy(...e);
/* Zemin: banket ve tırtıklı kenar daha pürüzlü */
export function surf(x,z){const q=hLoc(x,z,{}),a=Math.abs(q.lat);return a>KN+.2&&a<KN+.7?.45:a>KN+.7?.22:0}
export function rescuePos(c){const y=yakin2(c.x,c.z);if(y.d<Math.abs(hLoc(c.x,c.z,{}).lat)-HRW){const Y=YOL2[y.r],p=Y.p[y.i],t=y.t,d=Math.sin(c.h)*t.x+Math.cos(c.h)*t.z>0?1:-1;return{x:p.x-t.z*1.9*d,z:p.z+t.x*1.9*d,h:Math.atan2(t.x*d,t.z*d)}}const q=hLoc(c.x,c.z,{}),d=Math.sin(c.h)*q.tx+Math.cos(c.h)*q.tz>0?1:-1;hAt(q.s,o);const l=d*serit(3);return{x:o.x-o.tz*l,z:o.z+o.tx*l,h:Math.atan2(o.tx*d,o.tz*d)}}
export const GOLB=()=>{const y=YOL2[1],i=y.N-14,p=y.p[i],t=y.t[i];return{x:p.x-t.z*1.8,z:p.z+t.x*1.8,h:Math.atan2(t.x,t.z)}};
export const START=(()=>{hAt(120,o);const l=serit(2);return{x:o.x-o.tz*l,z:o.z+o.tx*l,h:Math.atan2(o.tx,o.tz)}})();
const _ol={};export function oyuncuGolge(c,S){const q=hLoc(c.x,c.z,_ol),s=Math.sin(c.h),k=Math.cos(c.h);D.oyA.value.set(q.lat,q.s,k*q.tx-s*q.tz,s*q.tx+k*q.tz);D.oyB.value.set(S.w*.96,S.hl*.97,D.lamp.value>.2?1:0)}
export const yerAdi=c=>{const s=hLoc(c.x,c.z,{i:c.hi}).s;return s>BR[0]&&s<BR[1]?'Boğaz Köprüsü':'Otoyol O-4'};
export const wrongWay=c=>{const q=hLoc(c.x,c.z,{i:c.hi});return(Math.sin(c.h)*q.tx+Math.cos(c.h)*q.tz)*q.lat<0&&Math.abs(q.lat)>3&&Math.abs(q.lat)<25};
export const noktaAt=(s,l)=>{hAt(s,o);return{x:o.x-o.tz*l,z:o.z+o.tx*l,h:Math.atan2(o.tx,o.tz)}};
/* Küçük harita: oyuncu ortada */
const hPath=new Path2D();hp.forEach((p,i)=>hPath[i?'lineTo':'moveTo'](p.x,p.z));hPath.closePath();
const gPath=new Path2D();for(let i=0;i<60;i++){const a=i/60*6.2832;gPath[i?'lineTo':'moveTo'](GC[0]+Math.cos(a)*golR(a),GC[1]+Math.sin(a)*golR(a))}gPath.closePath();const yPath=YOL2.map(y=>{const q=new Path2D();y.p.forEach((p,i)=>q[i?'lineTo':'moveTo'](p.x,p.z));if(y.kp)q.closePath();return q});
export function mini(g,c){const R=88;g.clearRect(0,0,176,176);g.save();g.beginPath();g.arc(R,R,R-3,0,7);g.fillStyle='rgba(8,12,16,.72)';g.fill();g.clip();g.translate(R,R+18);const k=.24-.10*clamp(Math.abs(c.vx)/60,0,1);g.scale(-k,-k);g.rotate(c.h);g.translate(-c.x,-c.z);g.lineCap='round';if(Math.hypot(c.x-1400,c.z-600)<1700){g.fillStyle='#2f6f95';g.fill(gPath);g.strokeStyle='#c9ced2';g.lineWidth=20;for(const p of yPath)g.stroke(p);g.fillStyle='#ffd257';g.beginPath();g.arc(SEY[0],SEY[1],26,0,7);g.fill()}g.strokeStyle='#d8a53a';g.lineWidth=46;g.stroke(hPath);g.strokeStyle='#2a2110';g.lineWidth=3;g.stroke(hPath);
 g.fillStyle='#e8edf1';for(const q of cars)if(!q.off){g.beginPath();g.arc(q.x,q.z,11,0,7);g.fill()}g.fillStyle='#ff4a3a';for(const q of yarisci){g.beginPath();g.arc(q.x,q.z,19,0,7);g.fill()}g.restore();g.fillStyle='#fff';g.beginPath();g.moveTo(R,R+4);g.lineTo(R+10,R+30);g.lineTo(R,R+24);g.lineTo(R-10,R+30);g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;g.beginPath();g.arc(R,R,R-3,0,7);g.stroke()}

/* Yarış takları: yolun üstünde start ve bitiş */
export const TAK=[0,1].map(b=>{const g=new THREE.Group(),X=HRW+.9,P=[],k=(w,h,e,x,y,z=0,r=0)=>P.push(new THREE.BoxGeometry(w,h,e).rotateZ(r).translate(x,y,z));for(const x of[-X,-.0])for(const z of[-.6,.6])k(.22,8.4,.22,x,4.2,z);for(const z of[-.6,.6]){k(X,.14,.14,-X/2,8.4,z);k(X,.14,.14,-X/2,6.5,z);for(let i=0;i<16;i++)k(.07,2.4,.07,-1-i*1.6,7.45,z,i%2?.72:-.72)}
 const q=new THREE.Mesh(mergeGeometries(P),gal);g.add(q);const T=canvasTex(2048,200,(c,w,h)=>{c.fillStyle='#14171b';c.fillRect(0,0,w,h);const n=6,s=h/n;for(const x0 of[0,w-s*8])for(let i=0;i<8;i++)for(let j=0;j<n;j++){c.fillStyle=(i+j)%2?'#f1f1ee':'#101214';c.fillRect(x0+i*s,j*s,s+1,s+1)}c.fillStyle='#f4f4f1';c.font='800 150px "Saira Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(b?'BİTİŞ':'START',w/2,h/2+8)});
 const m=new THREE.MeshBasicMaterial({map:T}),p=new THREE.Mesh(new THREE.PlaneGeometry(22,2.15),m);p.position.set(-X/2,7.45,-.72);p.rotation.y=Math.PI;g.add(p);sgM.push(m);
 const L=canvasTex(1024,64,(c,w,h)=>{const s=h/2;for(let i=0;i<w/s;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#d9dad6':'#15171a';c.fillRect(i*s,j*s,s,s)}}),lm=new THREE.MeshStandardMaterial({map:L,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}),l=new THREE.Mesh(new THREE.PlaneGeometry(LW*LN,1.2).rotateX(-Math.PI/2),lm);l.position.set(-(L0+LW*LN/2),.036,0);l.layers.set(1);g.add(l);g.visible=false;acik.add(g);return g});
export function takKoy(a,b){[a,b].forEach((s,i)=>{const g=TAK[i];g.visible=s!==null;if(s===null)return;hAt(s,o);g.position.set(o.x,0,o.z);g.rotation.y=Math.atan2(o.tx,o.tz)})}
/* Gölge düşüren ve alan nesneler */
acik.traverse(m=>{if(!m.isMesh||m===sky||m.customDepthMaterial)return;const M=m.material;if(M.isMeshStandardMaterial)m.receiveShadow=true;if(M.isMeshBasicMaterial||M.transparent||M.isShaderMaterial||M===zemM||m.layers.mask===2)return;m.castShadow=!ASK.includes(m)});
acik.traverse(m=>{if(!m.isMesh||m.isInstancedMesh)return;const M=m.material;if(m===sky||M===zemM||M===roadMat||M===yol2M||M.isMeshStandardMaterial||m.geometry.isInstancedBufferGeometry&&m.castShadow)m.layers.enable(3)});
/* Haritayı kaplayan büyük parçalar karelere bölünür: kameranın görmediği kare hiç çizilmez */
export function bol(m,h=0){const g=m.geometry,P=g.attributes.position;if(!h){g.computeBoundingBox();const b=g.boundingBox;h=Math.max(480,(b.max.x-b.min.x)/6,(b.max.z-b.min.z)/6)}const I=g.index?g.index.array:null,n=I?I.length:P.count,B={};for(let i=0;i<n;i+=3){const a=I?I[i]:i,b=I?I[i+1]:i+1,c=I?I[i+2]:i+2,k=Math.floor((P.getX(a)+P.getX(b)+P.getX(c))/3/h)+'_'+Math.floor((P.getZ(a)+P.getZ(b)+P.getZ(c))/3/h);(B[k]||=[]).push(a,b,c)}
 const v=new THREE.Vector3();for(const k in B){const q=new THREE.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(new THREE.BufferAttribute(new Uint32Array(B[k]),1));const bx=new THREE.Box3();for(const j of B[k])bx.expandByPoint(v.fromBufferAttribute(P,j));q.boundingBox=bx;q.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());const y=new THREE.Mesh(q,m.material);y.position.copy(m.position);y.castShadow=m.castShadow;y.receiveShadow=m.receiveShadow;y.layers.mask=m.layers.mask;y.renderOrder=m.renderOrder;m.parent.add(y)}m.parent.remove(m)}
for(const m of[...acik.children])if(m.isMesh&&!m.isInstancedMesh&&!m.geometry.isInstancedBufferGeometry&&m!==sky&&!m.frustumCulled&&m.geometry.attributes.position.count>2500)bol(m);
/* uzak ağaç, çalı ve ot kareleri kapatılır */
const KARE=acik.children.filter(m=>m.userData.uz);let krN=0;export function kareler(p){if(krN++%12)return;for(const m of KARE){const b=m.geometry.boundingSphere;m.visible=Math.hypot(b.center.x-p.x,b.center.z-p.z)-b.radius<m.userData.uz}}
export {zemM as zemMat,yol2M as yol2Mat,BR,HAVA,yakin2,yigin,hp,ht,HN,HS,TRAF as TRF,kamU,mod,ds,HRW,GOK};

zeminKur();

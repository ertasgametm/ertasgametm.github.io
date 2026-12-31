import * as THREE from 'three';
// Çevre: çizici, pist, ıslak yol, şehir, tünel, garaj, yağmur, görüntü efektleri
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

/* ---------- Ayarlar ---------- */
const HW=7;             // yolun yarı genişliği (m)
const WALL=HW+1.3;      // bariyer uzaklığı
const LAMP=30;          // lamba aralığı
const FOG=new THREE.Color(.020,.027,.042), FOGD=.0062;
const $=i=>document.getElementById(i);
const view={w:innerWidth,h:innerHeight};  // döndürülmüş ekranın ölçüleri (main.js doldurur)
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

/* ---------- Çizici ---------- */
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene(); scene.background=FOG; scene.fog=new THREE.FogExp2(FOG,FOGD);
const cam=new THREE.PerspectiveCamera(60,1,.1,900); cam.layers.enable(1); // katman 1: yansımada görünmeyenler

/* ---------- Pist ---------- */
const ctrl=[[0,-170],[0,-40],[0,110],[8,235],[70,312],[165,318],[232,262],[238,175],[285,100],[352,35],[350,-62],[278,-112],[190,-98],[142,-150],[120,-235],[55,-272],[8,-240]];
const curve=new THREE.CatmullRomCurve3(ctrl.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal');
curve.arcLengthDivisions=3000;
const LEN=curve.getLength(), N=Math.round(LEN/2), DS=LEN/N;
const P=curve.getSpacedPoints(N).slice(0,N);
const T=P.map((p,i)=>P[(i+1)%N].clone().sub(P[(i+N-1)%N]).normalize());
const K=T.map((t,i)=>{const a=T[(i+N-3)%N],b=T[(i+3)%N];return (a.z*b.x-a.x*b.z)/(6*DS)}); // eğrilik, + = sola
const wrap=s=>((s%LEN)+LEN)%LEN;
function at(s,o={}){s=wrap(s)/DS;const i=Math.floor(s)%N,j=(i+1)%N,f=s-Math.floor(s);
  o.x=lerp(P[i].x,P[j].x,f);o.z=lerp(P[i].z,P[j].z,f);o.tx=lerp(T[i].x,T[j].x,f);o.tz=lerp(T[i].z,T[j].z,f);
  const l=Math.hypot(o.tx,o.tz);o.tx/=l;o.tz/=l;o.k=lerp(K[i],K[j],f);return o}
// tünel: turun ikinci yarısındaki en düz bölüm
const TUN=(()=>{const n=Math.round(120/DS);let best=1e9,b0=0;for(let i=Math.floor(N*.38);i<N*.86-n;i++){let m=0;for(let j=0;j<n;j+=3)m=Math.max(m,Math.abs(K[i+j]));if(m<best){best=m;b0=i}}return[b0*DS,(b0+n)*DS]})();
const inTun=(s,pad=0)=>s>TUN[0]-pad&&s<TUN[1]+pad;
function ribbon(rows,uRep,i0=0,i1=N){ // rows: [yanal, y, v]; pist boyunca şerit örer
  const pos=[],uv=[],nor=[],idx=[],m=rows.length;
  for(let i=i0;i<=i1;i++){const p=P[i%N],t=T[i%N];
    for(const r of rows){pos.push(p.x-t.z*r[0],r[1],p.z+t.x*r[0]);uv.push(uRep?i*DS/uRep:r[0],uRep?r[2]:i*DS);nor.push(...(r[3]?[t.z*r[3],0,-t.x*r[3]]:[0,1,0]))}}
  for(let i=0;i<i1-i0;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g}

/* ---------- Dokular ---------- */
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const noiseTex=(()=>{ // döşenebilir gürültü: r=iri, g=orta, b=ince
  const n=256,d=new Uint8Array(n*n*4);
  const oct=cells=>{const g=Array.from({length:cells*cells},rnd);return(x,y)=>{x=x/n*cells;y=y/n*cells;const a=x|0,b=y|0;let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
    const q=(i,j)=>g[(j%cells)*cells+i%cells];return lerp(lerp(q(a,b),q(a+1,b),u),lerp(q(a,b+1),q(a+1,b+1),u),v)}};
  const o=[4,8,16,32,64,128].map(oct);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,v=o.map(f=>f(x,y));
    d[i]=255*(v[0]*.5+v[1]*.28+v[2]*.14+v[3]*.08);d[i+1]=255*(v[2]*.45+v[3]*.35+v[4]*.2);d[i+2]=255*(v[4]*.4+v[5]*.3+rnd()*.3);d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();
const softTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.42)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});

const haloTex=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=16;i++){const t=i/16;r.addColorStop(t,`rgba(255,255,255,${(.8*Math.pow(1-t,3.2)).toFixed(4)})`)}g.fillStyle=r;g.fillRect(0,0,128,128)});

/* ---------- Islak yol ---------- */
const mirrorRT=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType});
const U={sinT:{value:0},yag:{value:0},ortu:{value:new THREE.Vector3(0,0,0)},kuyK:{value:0},tKup:{value:null},kupK:{value:0},kar:{value:new THREE.Vector4(0,0,0,0)},farK:{value:0},hp3:{value:new THREE.Vector3()},hd3:{value:new THREE.Vector3(0,0,1)},tR:{value:mirrorRT.texture},mR:{value:new THREE.Matrix4()},tN:{value:noiseTex},time:{value:0},fogC:{value:FOG},
  hp:{value:new THREE.Vector3()},hd:{value:new THREE.Vector2(0,1)},len:{value:LEN},wetK:{value:1},ringK:{value:1},tun:{value:new THREE.Vector2(TUN[0],TUN[1])},car:{value:new THREE.Vector4()},tA:{value:null},tC:{value:null},tS:{value:null},mS:{value:new THREE.Matrix4()},shK:{value:0},shR:{value:2048},shN:{value:0}};
/* Asfalt: taş taneleri (yükseklik+eğim), çatlaklar, katran dikişleri, yağ lekesi */
{const n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#262626';g.fillRect(0,0,n,n);
 for(let i=0;i<15000;i++){const x=rnd()*n,y=rnd()*n,r=1.2+Math.pow(rnd(),2.6)*5.2,v=60+rnd()*165|0,a=rnd()*3,k=.6+rnd()*.4;g.fillStyle=`rgb(${v},${v},${v})`;for(const dx of[0,-n,n])for(const dy of[0,-n,n]){if(x+dx<-9||x+dx>n+9||y+dy<-9||y+dy>n+9)continue;g.beginPath();g.ellipse(x+dx,y+dy,r,r*k,a,0,7);g.fill()}}
 const s=g.getImageData(0,0,n,n).data,d=new Uint8Array(n*n*4),H=(x,y)=>s[(((y+n)%n)*n+(x+n)%n)*4];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=clamp(128+(H(x-1,y)-H(x+1,y))*.42,0,255);d[i+1]=clamp(128+(H(x,y-1)-H(x,y+1))*.42,0,255);d[i+2]=H(x,y);d[i+3]=255}
 const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;U.tA.value=t;
 U.tC.value=canvasTex(1024,1024,(q,w)=>{q.fillStyle='#000';q.fillRect(0,0,w,w);q.globalCompositeOperation='lighter';q.lineCap='round';const yol=(x,y,a,l,W,col,br)=>{for(let i=0;i<l;i++){const nx=x+Math.cos(a)*7,ny=y+Math.sin(a)*7;q.strokeStyle=col;q.lineWidth=W*(.55+rnd()*.9);for(const dx of[0,-w,w])for(const dy of[0,-w,w]){q.beginPath();q.moveTo(x+dx,y+dy);q.lineTo(nx+dx,ny+dy);q.stroke()}x=(nx+w)%w;y=(ny+w)%w;if(Math.abs(nx-x)>9||Math.abs(ny-y)>9){}a+=(rnd()-.5)*.85;if(br&&rnd()<.045)yol(x,y,a+(rnd()<.5?1:-1)*(.6+rnd()*.7),8+rnd()*18,W*.7,col,0)}};
  for(let i=0;i<9;i++)yol(rnd()*w,rnd()*w,rnd()*6.3,30+rnd()*60,1.1,'rgb(235,0,0)',1);for(let i=0;i<5;i++)yol(rnd()*w,rnd()*w,(rnd()<.5?0:1.57)+(rnd()-.5)*.2,45+rnd()*60,2.6,'rgb(0,190,0)',0);
  q.filter='blur(9px)';for(let i=0;i<46;i++){q.fillStyle=`rgba(0,0,255,${.15+rnd()*.5})`;q.beginPath();q.ellipse(40+rnd()*(w-80),40+rnd()*(w-80),6+rnd()*26,6+rnd()*18,rnd()*3,0,7);q.fill()}},false)}
export const GOL=THREE.ShaderChunk.packing+`uniform sampler2D tA,tC,tS;uniform mat4 mS;uniform float shK,shR;
float gol(vec3 p){if(shK<.01)return 1.;vec4 q=mS*vec4(p,1.);q.xyz/=q.w;vec2 b=min(q.xy,1.-q.xy);float fd=smoothstep(0.,.06,min(b.x,b.y));if(fd<=0.||q.z>1.)return 1.;vec2 t=q.xy*shR-.5,f=fract(t);t=(floor(t)+.5)/shR;float s=0.,z=q.z-.00022,e=1./shR;
 for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 k=vec2(float(i),float(j));float wx=i==-1?1.-f.x:i==2?f.x:1.,wy=j==-1?1.-f.y:j==2?f.y:1.;s+=wx*wy*step(z,unpackRGBAToDepth(texture2D(tS,t+k*e)));}
 return mix(1.,s/9.,fd);}
`;
const wet=road=>new THREE.ShaderMaterial({uniforms:U,defines:road?{ROAD:1}:{},vertexShader:`
varying vec3 w;varying vec2 q;varying vec4 r;uniform mat4 mR;
void main(){w=(modelMatrix*vec4(position,1.)).xyz;q=uv;r=mR*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`
${GOL}
varying vec3 w;varying vec2 q;varying vec4 r;uniform sampler2D tR,tN;uniform float shN;uniform float time,len,wetK,ringK;uniform vec2 tun;uniform vec4 car;uniform vec3 fogC,hp;uniform vec2 hd;
float pool(vec2 p,float side,float off){float s=mod(q.y-off+15.,30.)-15.;float d=q.x-side*4.6;return exp(-(d*d/38.+s*s/60.));}
void main(){
  vec3 V=cameraPosition-w;float D=length(V);V/=D;
  vec3 n1=texture2D(tN,w.xz*.021).rgb,n2=texture2D(tN,w.xz*.13).rgb,n3=texture2D(tN,w.xz*.9).rgb;
  float puddle=smoothstep(.47,.60,n1.r*.8+n2.g*.22)*wetK;
  vec3 A=texture2D(tA,w.xz*.62).rgb,A2=texture2D(tA,w.zx*.19+.3).rgb,C=texture2D(tC,w.xz*.052).rgb;float cz=smoothstep(.42,.58,n1.g);
  vec3 alb=vec3(.034,.036,.040)*(.35+A.b*.95+A2.b*.55)*(.75+.5*n2.g);alb*=1.-.8*C.r*cz;alb=mix(alb,vec3(.008),C.g*.85);alb*=1.-.35*C.b;
  float lamp=.12,LT=0.;
#ifdef ROAD
  float a=abs(q.x),e=fwidth(q.x)+.01;float inT=smoothstep(tun.x-3.,tun.x+3.,q.y)*smoothstep(tun.y+3.,tun.y-3.,q.y);puddle*=1.-.75*inT;
  float jw=fwidth(q.y);float jn=abs(mod(q.y,7.5)-3.75);alb*=1.-.55*smoothstep(jw+.05,0.,jn-.03)*smoothstep(1.2,.2,jw);
  float pt=step(.62,texture2D(tN,floor(vec2(q.x/3.5,q.y/11.))*.173+.09).r);alb*=1.-.22*pt; // yama asfalt
  float lane=exp(-pow((a-2.2)/1.3,2.));alb*=1.-.28*lane;puddle*=1.-.45*lane;
  float edge=smoothstep(e,0.,abs(a-6.55)-.08);
  float dash=smoothstep(e,0.,abs(a-2.35)-.06)*step(mod(q.y,12.),4.);
  float paint=max(edge,dash)*(.55+.45*n3.b);
  alb=mix(alb,vec3(.42),paint);
  if(a>6.78&&a<7.6){float k=step(.5,fract(q.y/3.));alb=mix(vec3(.40,.018,.012),vec3(.42),k)*(.7+.3*n2.g);puddle*=.35;}
  float st=mod(q.y+len*.5,len)-len*.5; // başlangıç çizgisi
  if(abs(st)<1.5&&a<6.5){float c=mod(floor(q.x/.75)+floor(st/.75),2.);alb=mix(vec3(.02),vec3(.5),c);}
  for(int i=0;i<6;i++){float g=-8.-float(i)*8.;float sx=mod(float(i),2.)<.5?-2.6:2.6;float dx=abs(q.x-sx),dy=st-g; // ızgara yerleri
    if((abs(dy-2.7)<.08&&dx<1.35)||(abs(dx-1.35)<.07&&dy>1.2&&dy<2.7))alb=vec3(.42);}
  lamp+=pool(q,-1.,0.)*1.25+pool(q,1.,15.)*1.25;
  LT=inT;lamp=mix(lamp,.85+.75*pow(.5+.5*cos(q.y*.7854),2.),inT);
#endif
  vec2 to=w.xz-hp.xz;float hl=length(to);float ca=dot(to/max(hl,.01),hd);
  float head=smoothstep(.80,.985,ca)*exp(-hl*.030)*smoothstep(1.5,5.,hl)*2.3;
  float SH=mix(1.,gol(w),shN);float rl=1.+dot(A.xy-.5,normalize(to+.001))*2.2*smoothstep(26.,4.,D);
  vec3 lit=alb*(mix(vec3(.95,.93,.86),vec3(1.,.66,.34),LT)*lamp*2.6*mix(1.,SH,.72)+vec3(.75,.88,1.)*head*1.9*rl);
  // su yüzeyi: dalga + damla halkaları
  vec2 rip=vec2(texture2D(tN,w.xz*.35+time*vec2(.05,.03)).g,texture2D(tN,w.zx*.35-time*vec2(.04,.05)).g)-.5;
  vec2 cell=floor(w.xz*1.7),f=fract(w.xz*1.7)-.5;float h=texture2D(tN,(cell+.5)/256.).b;float ph=fract(time*1.3+h*7.);
  float ring=sin(34.*(length(f)-ph*.5))*smoothstep(.09,0.,abs(length(f)-ph*.5))*(1.-ph)*smoothstep(26.,6.,D);
  vec2 nn=rip*ringK*mix(.16,.05,puddle)+((n3.gb-.5)*.06+(A.xy-.5)*.16)*mix(1.,.10,puddle)+normalize(f+.001)*ring*.10*puddle*ringK;
  vec2 uv=r.xy/r.w;float near=clamp(14./D,.12,1.);uv+=nn*vec2(.32,.75)*near;
  float str=mix(.20,.055,puddle)*mix(.35,1.,near);vec3 ref=vec3(0.);float tw=0.;
  float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  for(int i=0;i<8;i++){float t=(float(i)+j)/8.*2.-1.;float g=exp(-t*t*2.2);
    vec2 c=uv+vec2((j-.5)*.012*(1.-puddle),t*str);ref+=min(texture2D(tR,c).rgb,vec3(7.))*g;tw+=g;}
  ref/=tw;
  float fr=.045+.955*pow(1.-max(V.y,0.),4.2);
  vec3 col=lit*(1.-.35*puddle)+ref*fr*mix(mix(.16,.72,wetK),1.12,puddle);
  float fg=1.-exp(-pow(D*${FOGD},2.));
  gl_FragColor=vec4(mix(col,fogC,fg),1.);
}`});
const road=new THREE.Mesh(ribbon([-WALL,-3,0,3,WALL].map(x=>[x,0,0])),wet(true));
road.material.side=THREE.DoubleSide;road.layers.set(1);road.frustumCulled=false;scene.add(road);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000).rotateX(-Math.PI/2),wet(false));
ground.position.set(170,-.04,20);ground.layers.set(1);scene.add(ground);

/* ---------- Bariyer ve ışıklı panolar ---------- */
const boardTex=canvasTex(2048,64,(g,w,h)=>{
  const a=[['ERTAŞ GAME','#c81f16','#fff'],['DİGOR OKEY 101','#0d6b4f','#fff'],['ZAGROS','#e9e6dc','#15181c'],['DERDİNE CAR-E','#143a8c','#fff'],['ZERLAND','#e0a11a','#16130c'],['ERTAŞ GAME','#101418','#fff']];
  a.forEach((b,i)=>{const x=i*w/6;g.fillStyle=b[1];g.fillRect(x,0,w/6+1,h);g.fillStyle=b[2];g.font='800 40px "Saira Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b[0],x+w/12,h/2+2,w/6-24)});
  g.fillStyle='rgba(0,0,0,.22)';for(let x=0;x<w;x+=4)g.fillRect(x,0,1,h)});
const boardM=new THREE.MeshBasicMaterial({map:boardTex,side:THREE.DoubleSide,color:new THREE.Color(.62,.62,.62)});
const concM=new THREE.MeshStandardMaterial({color:0x6a7076,roughness:.55,side:THREE.DoubleSide});
for(const s of[-1,1]){
  // panoların yazısı sürücüye düz görünsün diye iki kenarda yön ters
  const b=new THREE.Mesh(ribbon([[s*(WALL+.02),.42,0],[s*(WALL+.02),1.08,1]],-s*42),boardM);
  const c=new THREE.Mesh(ribbon([[s*(WALL-.12),0,0,s],[s*(WALL),.42,1,s]],4),concM);
  const t=new THREE.Mesh(ribbon([[s*WALL,1.08,0],[s*(WALL+.5),1.08,1]],4),concM);
  for(const m of[b,c,t]){m.frustumCulled=false;scene.add(m)}
}

/* ---------- Sokak lambaları ---------- */
const lamps=[];const nL=Math.floor(LEN/LAMP);
{const poles=[],o={};
  const pole=mergeGeometries([new THREE.CylinderGeometry(.07,.12,9,8).translate(0,4.5,0),new THREE.BoxGeometry(3.6,.10,.12).translate(1.7,9,0)]);
  const head=new THREE.BoxGeometry(1.5,.07,.42).translate(3.2,8.92,0);
  const pm=new THREE.InstancedMesh(pole,new THREE.MeshStandardMaterial({color:0x30363d,roughness:.5,metalness:.6}),nL*2);
  const hm=new THREE.InstancedMesh(head,new THREE.MeshBasicMaterial({color:new THREE.Color(9,8.6,7.6)}),nL*2);
  const m=new THREE.Matrix4(),hp=[];
  for(let i=0;i<nL*2;i++){const sd=i%2?1:-1,s=i*LAMP/2;at(s,o);const off=sd*(WALL+.9);
    const x=o.x-o.tz*off,z=o.z+o.tx*off;m.makeRotationY(Math.atan2(-o.tx*sd*-1,o.tz*sd));
    // kol yola doğru: yerel +x ekseni -sd*sağ yönüne bakar
    const ix=o.tz*sd,iz=-o.tx*sd;m.makeBasis(new THREE.Vector3(ix,0,iz),new THREE.Vector3(0,1,0),new THREE.Vector3(-iz,0,ix));const tn=inTun(s,6);m.setPosition(x,tn?-60:0,z);if(tn){pm.setMatrixAt(i,m);hm.setMatrixAt(i,m);lamps.push(new THREE.Vector3(o.x,5.6,o.z));hp.push(0,-60,0);continue}
    pm.setMatrixAt(i,m);hm.setMatrixAt(i,m);const l=new THREE.Vector3(x+ix*3.2,8.8,z+iz*3.2);lamps.push(l);hp.push(l.x,l.y,l.z)}
  pm.frustumCulled=hm.frustumCulled=false;scene.add(pm,hm);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));
  const halo=new THREE.Points(g,new THREE.PointsMaterial({map:haloTex,size:15,color:new THREE.Color(.30,.30,.29),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:true}));halo.frustumCulled=false;halo.layers.set(1);scene.add(halo)}

/* ---------- Şehir ---------- */
const trackDist=(x,z)=>{let d=1e9;for(let i=0;i<N;i+=3){const q=(P[i].x-x)**2+(P[i].z-z)**2;if(q<d)d=q}return Math.sqrt(d)};
{const list=[];
  for(let k=0;k<5200&&list.length<330;k++){const x=-190+rnd()*730,z=-430+rnd()*910,w=13+rnd()*17,d=13+rnd()*17,td=trackDist(x,z);
    if(td<Math.hypot(w,d)/2+19||td>175)continue;if(x<0&&x>-62&&z>-160&&z<20)continue;
    if(list.some(b=>Math.abs(b[0]-x)<(b[2]+w)/2+2&&Math.abs(b[1]-z)<(b[3]+d)/2+2))continue;
    list.push([x,z,w,d,(td<50?12:22)+Math.pow(rnd(),2.2)*(td<50?34:95),rnd()])}
  const mat=new THREE.ShaderMaterial({uniforms:{fogC:{value:FOG}},vertexShader:`
varying vec3 l,w;varying vec3 n;varying vec3 sz;flat varying float id;
void main(){sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 l=position*sz;n=normal;id=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);w=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`
varying vec3 l,w,n,sz;flat varying float id;uniform vec3 fogC;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
void main(){vec3 c=mix(vec3(.010,.012,.016),vec3(.026,.023,.021),id);
 if(abs(n.y)<.5){float u=abs(n.x)>.5?l.z:l.x;float fh=mix(3.1,3.9,id),bw=mix(2.2,3.6,fract(id*7.3));
  vec2 g=vec2(u/bw+50.,w.y/fh),c0=floor(g),f=fract(g);vec2 aa=fwidth(g);
  float win=smoothstep(0.,aa.x+.02,f.x-.16)*smoothstep(0.,aa.x+.02,.84-f.x)*smoothstep(0.,aa.y+.02,f.y-.22)*smoothstep(0.,aa.y+.02,.82-f.y);
  float s=floor(n.x+.5)*3.+floor(n.z+.5)*7.+floor(id*91.);float r=h(vec3(c0,s));float fl=h(vec3(c0.y,s,2.));
  float on=step(.80-.28*step(.86,fl),r);float t=h(vec3(c0.yx,s+4.));
  vec3 wc=t<.62?vec3(1.,.70,.38):t<.85?vec3(1.,.90,.74):vec3(.62,.80,1.);
  float far=smoothstep(.52,.20,max(aa.x,aa.y));
  float curtain=.35+.65*smoothstep(.2,.9,h(vec3(c0,s+9.)));curtain*=.75+.25*f.y;
  c+=mix(vec3(.062,.050,.038)*(.6+.8*fract(id*5.1)),win*(on*wc*curtain*.95+vec3(.006,.008,.012)),far);
  if(w.y<fh){float sh=step(.35,h(vec3(floor(u/7.),s,5.)));vec3 sc=h(vec3(floor(u/7.),s,6.))<.6?vec3(1.,.82,.6):vec3(.7,.85,1.);c+=mix(vec3(.10,.08,.06),sc*sh*.34,far)*smoothstep(.10,.2,f.y)*smoothstep(.92,.8,f.y)*smoothstep(.03,.06,fract(u/7.));}
  c+=vec3(.035,.032,.028)*exp(-w.y*.12);
 }else c*=.6;
 float D=length(cameraPosition-w);gl_FragColor=vec4(mix(c,fogC*(1.+.9*exp(-w.y*.02)),1.-exp(-pow(D*${FOGD}*.72,2.))),1.);}`});
  const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),mat,list.length),m=new THREE.Matrix4();
  list.forEach((b,i)=>{m.makeScale(b[2],b[4],b[3]).setPosition(b[0],0,b[1]);im.setMatrixAt(i,m)});im.frustumCulled=false;scene.add(im);
  // yüksek binalarda uçak ikaz ışığı
  const rp=[];list.forEach(b=>{if(b[4]>62)rp.push(b[0],b[4]+1,b[1])});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));
  scene.add(new THREE.Points(g,new THREE.PointsMaterial({map:softTex,size:5,color:new THREE.Color(3,.12,.08),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})))}
// gökyüzü: şehir ışığı vuran bulutlar
{const sky=new THREE.Mesh(new THREE.SphereGeometry(800,24,14),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{tN:{value:noiseTex},fogC:{value:FOG}},
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;uniform sampler2D tN;uniform vec3 fogC;void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec2 p=v.xz/(y+.22);
  float c=texture2D(tN,p*.055).r*.65+texture2D(tN,p*.17+.3).r*.35;
  vec3 col=mix(fogC*1.9,vec3(.006,.009,.017),pow(y,.45));col+=vec3(.030,.026,.030)*smoothstep(.42,.75,c)*(1.-y*.7);gl_FragColor=vec4(col,1.);}`}));
  sky.renderOrder=-1;scene.add(sky);scene.userData.sky=sky}

/* ---------- Tribün ve başlangıç kapısı ---------- */
const startLights=[];
{const g=new THREE.Group();
  const steel=new THREE.MeshStandardMaterial({color:0x2b3138,roughness:.5,metalness:.6});
  const crowd=canvasTex(1024,256,(c,w,h)=>{c.fillStyle='#0a0c10';c.fillRect(0,0,w,h);for(let r=0;r<11;r++)for(let i=0;i<150;i++){if(rnd()<.2)continue;const x=i*6.9+rnd()*3,y=r*23+9+rnd()*4;c.fillStyle=`hsl(${rnd()*360} ${15+rnd()*45}% ${14+rnd()*26}%)`;c.fillRect(x,y+4,5.4,11);c.fillStyle=`hsl(25 32% ${22+rnd()*22}%)`;c.beginPath();c.arc(x+2.7,y+2,2.5,0,7);c.fill()}});
  const L=130,z0=-75; // tribün düzlüğün sol tarafında (sürücüye göre sağ: -x)
  const slope=new THREE.Mesh(new THREE.PlaneGeometry(L,14),new THREE.MeshBasicMaterial({map:crowd,side:THREE.DoubleSide}));crowd.repeat.set(3,1);
  slope.rotation.set(-Math.PI/2+.62,0,0);const h=new THREE.Group();h.add(slope);h.rotation.y=Math.PI/2;h.position.set(-20,5.6,z0);g.add(h);
  const front=new THREE.Mesh(new THREE.BoxGeometry(.4,1.6,L),steel);front.position.set(-14.4,.8,z0);g.add(front);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(15,.35,L),steel);roof.position.set(-20.5,14.5,z0);roof.rotation.z=-.06;g.add(roof);
  const strip=new THREE.Mesh(new THREE.BoxGeometry(.3,.16,L-4),new THREE.MeshBasicMaterial({color:new THREE.Color(4.6,4.9,5.4)}));strip.position.set(-13.6,14.6,z0);g.add(strip);
  for(let i=0;i<9;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,14.6),steel);p.position.set(-27.3,7.3,z0-L/2+3+i*15.5);g.add(p)}
  // kapı
  const s0=at(3);const gate=new THREE.Group();gate.position.set(s0.x,0,s0.z);gate.rotation.y=Math.atan2(s0.tx,s0.tz);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(20,1.5,.7),steel);beam.position.y=7.3;gate.add(beam);
  for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.6,8,.7),steel);p.position.set(s*9.8,4,0);gate.add(p)}
  const sign=canvasTex(1024,96,(c,w,h)=>{c.fillStyle='#0c1015';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 74px "Saira Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('DERDİNE CAR-E',w/2,h/2+4)});
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(13,1.2),new THREE.MeshBasicMaterial({map:sign,color:new THREE.Color(1.3,1.3,1.3)}));sg.position.set(0,7.35,-.37);sg.rotation.y=Math.PI;gate.add(sg);
  for(let i=0;i<5;i++){const m=new THREE.MeshBasicMaterial({color:0x140202});const b=new THREE.Mesh(new THREE.CircleGeometry(.36,24),m);b.position.set(2.2-i*1.1,5.95,-.38);b.rotation.y=Math.PI;gate.add(b);startLights.push(m)}
  const box=new THREE.Mesh(new THREE.BoxGeometry(6,1,.6),new THREE.MeshStandardMaterial({color:0x0b0d10,roughness:.6}));box.position.set(0,5.95,0);gate.add(box);
  g.add(gate);scene.add(g)}

/* ---------- Hız hissi veren yakın nesneler: direkler, reflektörler, viraj okları, tünel ---------- */
{const o={},m=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3();
  const n=Math.floor(LEN/5),post=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,2.5,.07).translate(0,1.25,0),new THREE.MeshStandardMaterial({color:0x59626b,roughness:.5,metalness:.5}),n*2);
  const eye=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.10,.20),new THREE.MeshBasicMaterial({color:0xffffff}),n*2);const c=new THREE.Color();
  for(let i=0;i<n*2;i++){const sd=i%2?1:-1,s=(i>>1)*5;at(s,o);const f=(l,y)=>m.makeRotationY(Math.atan2(o.tx,o.tz)).setPosition(o.x-o.tz*l,y,o.z+o.tx*l);
    post.setMatrixAt(i,f(sd*(WALL+.42),inTun(s,2)?-9:1));eye.setMatrixAt(i,f(sd*(WALL-.10),.26));eye.setColorAt(i,sd>0?c.setRGB(1.9,.06,.05):c.setRGB(1.5,1.5,1.35))}
  post.frustumCulled=eye.frustumCulled=false;scene.add(post,eye);
  for(const sd of[-1,1])for(const y of[2.1,3.4]){const w=new THREE.Mesh(ribbon([[sd*(WALL+.42),y,0],[sd*(WALL+.42),y+.035,1]],9),new THREE.MeshStandardMaterial({color:0x59626b,roughness:.5,metalness:.5,side:THREE.DoubleSide}));w.frustumCulled=false;scene.add(w)}
  const ct=canvasTex(128,128,g=>{g.fillStyle='#c8170f';g.fillRect(0,0,128,128);g.strokeStyle='#fff';g.lineWidth=22;g.lineJoin='miter';g.beginPath();g.moveTo(84,16);g.lineTo(40,64);g.lineTo(84,112);g.stroke()});
  const L=[];for(let s=0;s<LEN;s+=7){at(s,o);if(Math.abs(o.k)>1/85&&!inTun(s,4))L.push([s,Math.sign(o.k)])}
  const cm=new THREE.MeshBasicMaterial({map:ct,color:new THREE.Color(.95,.95,.95),side:THREE.DoubleSide});const ch=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25,1.25),cm,L.length);
  L.forEach(([s,k],i)=>{at(s,o);const l=k*(WALL+.32);Z.set(-o.tx+o.tz*k*.5,0,-o.tz-o.tx*k*.5).normalize();X.crossVectors(Y,Z);m.makeBasis(X.clone().multiplyScalar(k),Y,Z).setPosition(o.x-o.tz*l,1.75,o.z+o.tx*l);ch.setMatrixAt(i,m)});ch.frustumCulled=false;scene.add(ch);
  // tünel
  const i0=Math.round(TUN[0]/DS),i1=Math.round(TUN[1]/DS),tt=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8a8987';g.fillRect(0,0,w,h);for(let i=0;i<160;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},.05)`;g.fillRect(rnd()*w,rnd()*h,rnd()*60,rnd()*30)}g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,6,h);for(const y of[.30,.5,.7])g.fillRect(0,h*y,w,3);g.fillStyle='#c9b48c';g.fillRect(0,h*.155,w,14);g.fillRect(0,h*.82,w,14)});
  const pr=[];for(let k=0;k<=18;k++){const a=Math.PI*k/18;pr.push([-Math.cos(a)*9.5,Math.min(6.6,Math.pow(Math.sin(a),.62)*7.1),k/18])}
  const tg=ribbon(pr,6,i0,i1);tg.computeVertexNormals();const tm=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({map:tt,roughness:.6,side:THREE.DoubleSide,emissive:0xffb884,emissiveMap:tt,emissiveIntensity:.13}));tm.frustumCulled=false;scene.add(tm);
  const tl=[];for(let s=TUN[0]+2;s<TUN[1]-1;s+=8)for(const l of[-3.6,3.6])tl.push([s,l]);const tL=new THREE.InstancedMesh(new THREE.BoxGeometry(.34,.10,3.6),new THREE.MeshBasicMaterial({color:new THREE.Color(5.2,3.1,1.3)}),tl.length);
  tl.forEach(([s,l],i)=>{at(s,o);tL.setMatrixAt(i,m.makeRotationY(Math.atan2(o.tx,o.tz)).setPosition(o.x-o.tz*l,6.35,o.z+o.tx*l))});tL.frustumCulled=false;scene.add(tL);
  for(const s of TUN){at(s,o);const sh=new THREE.Shape();sh.moveTo(-15,0);sh.lineTo(-15,9.6);sh.lineTo(15,9.6);sh.lineTo(15,0);sh.lineTo(9.5,0);for(let k=0;k<=18;k++){const a=Math.PI*k/18;sh.lineTo(Math.cos(a)*9.5,Math.min(6.6,Math.pow(Math.sin(a),.62)*7.1))}sh.lineTo(-15,0);
    const f=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:1.2,bevelEnabled:false}).translate(0,0,-.6),new THREE.MeshStandardMaterial({color:0x5d6065,roughness:.75}));f.position.set(o.x,0,o.z);f.rotation.y=Math.atan2(o.tx,o.tz);scene.add(f)}}

/* ---------- Işıklar + ortam yansıması ---------- */
const city=new THREE.Group();for(const c of[...scene.children])if(c!==ground)city.add(c);scene.add(city);
const hemi=new THREE.HemisphereLight(0x8fa6c4,0x14161a,.55),sunL=new THREE.DirectionalLight(0xffffff,0);sunL.position.set(-300,420,-260);scene.add(hemi,sunL,sunL.target);
/* Güneş / gece gökyüzü gölgesi: oyuncuyu izler, dokuya kilitlenir (titremez) */
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;const SR=matchMedia('(pointer:coarse)').matches?1536:2048;sunL.castShadow=true;sunL.shadow.mapSize.set(SR,SR);sunL.shadow.bias=-.00012;sunL.shadow.normalBias=.05;U.shR.value=SR;
const gol={dir:new THREE.Vector3(.32,.92,.24).normalize(),yar:36,ac:1,t:0},_g=new THREE.Vector3(),_x=new THREE.Vector3(),_y=new THREE.Vector3();
function golge(x,z,h,ac,gy=0){U.shK.value=ac?1:0;if(!ac)return;const c=sunL.shadow.camera,R=gol.yar;if(c.right!==R){c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=760;c.updateProjectionMatrix()}
  _g.set(x+Math.sin(h)*R*.45,gy,z+Math.cos(h)*R*.45);_x.crossVectors(_x.set(0,1,0),gol.dir).normalize();_y.crossVectors(gol.dir,_x);const tx=2*R/SR,a=Math.round(_g.dot(_x)/tx)*tx,b=Math.round(_g.dot(_y)/tx)*tx,k=_g.dot(gol.dir);_g.set(0,0,0).addScaledVector(_x,a).addScaledVector(_y,b).addScaledVector(gol.dir,k);
  sunL.target.position.copy(_g);sunL.position.copy(_g).addScaledVector(gol.dir,360);sunL.updateMatrixWorld();sunL.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
  sunL.shadow.updateMatrices(sunL);U.mS.value.copy(sunL.shadow.matrix);U.tS.value=sunL.shadow.map?sunL.shadow.map.texture:null;if(!U.tS.value)U.shK.value=0}
const lampL=[0,1,2,3].map(()=>{const l=new THREE.PointLight(0xfff0d8,0,34,1.6);scene.add(l);return l});
{const s=new THREE.Scene();s.background=new THREE.Color(.012,.016,.026);
  const box=(x,y,z,w,h,d,r,g,b)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)}));m.position.set(x,y,z);s.add(m)};
  for(const q of[-1,1]){for(let i=-3;i<=3;i++)box(q*5,8,i*8,1.6,.2,2.4,17,16,14);box(q*14,.8,0,.2,1,60,.5,.42,.38);
    for(let i=0;i<26;i++)box(q*(20+rnd()*8),2+rnd()*14,-34+rnd()*68,.3,1.1,1.6,2.2,1.5,.85)}
  box(0,-1.5,0,90,.1,90,.018,.02,.024);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(s,.015).texture;scene.environmentIntensity=.95}

/* ---------- Garaj ---------- */
const GAR={x:-700,z:0};
const garage=new THREE.Group();garage.position.set(GAR.x,0,GAR.z);garage.visible=false;scene.add(garage);
{const add=(g,m,x,y,z,ry=0)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.rotation.y=ry;garage.add(q);return q};
  const wt=canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#3b4046';g.fillRect(0,0,w,h);for(let i=0;i<300;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},.014)`;g.beginPath();g.arc(rnd()*w,rnd()*h,20+rnd()*90,0,7);g.fill()}g.fillStyle='rgba(0,0,0,.5)';for(let x=0;x<w;x+=256)g.fillRect(x,0,4,h);g.fillRect(0,h*.48,w,4);
    g.fillStyle='#23272c';g.fillRect(0,h*.80,w,h*.2);g.fillStyle='#a3201a';g.fillRect(0,h*.785,w,9)});
  const W=new THREE.MeshStandardMaterial({map:wt,roughness:.72}),dk=new THREE.MeshStandardMaterial({color:0x1a1d21,roughness:.7}),rd=new THREE.MeshStandardMaterial({color:0x8d1712,roughness:.35,metalness:.3}),mt=new THREE.MeshStandardMaterial({color:0x8a9096,roughness:.3,metalness:.9}),rb=new THREE.MeshStandardMaterial({color:0x0d0d0e,roughness:.8}),sm2=new THREE.MeshStandardMaterial({color:0x4c5359,roughness:.6,metalness:.2});
  add(new THREE.PlaneGeometry(24,5.4),W,0,2.7,-9);add(new THREE.PlaneGeometry(24,5.4),W,0,2.7,9,Math.PI);add(new THREE.PlaneGeometry(18,5.4),W,-12,2.7,0,Math.PI/2);add(new THREE.PlaneGeometry(18,5.4),W,12,2.7,0,-Math.PI/2);
  const cl=add(new THREE.PlaneGeometry(24,18),dk,0,5.4,0);cl.rotation.x=Math.PI/2;
  const lt=new THREE.MeshBasicMaterial({color:new THREE.Color(3.4,3.5,3.7)});for(const x of[-7.2,-2.4,2.4,7.2])for(const z of[-3.4,3.4])add(new THREE.BoxGeometry(.22,.07,4.6),lt,x,5.05,z);
  for(const x of[-7.2,-2.4,2.4,7.2])add(new THREE.BoxGeometry(.4,.1,11.8),dk,x,5.13,0);
  const sg=canvasTex(1024,160,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fff';c.font='800 130px "Saira Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('ERTAŞ GAME',w/2,h/2+8)});
  const sm=new THREE.MeshBasicMaterial({map:sg,transparent:true,color:new THREE.Color(.95,.95,.95)});add(new THREE.PlaneGeometry(6.4,1),sm,0,3.75,-8.95);add(new THREE.PlaneGeometry(6.4,1),sm,11.95,3.75,0,-Math.PI/2);
  // kepenk, dolaplar, lastikler, kaldıraç
  for(let i=0;i<16;i++)add(new THREE.BoxGeometry(6,.20,.06),sm2,-3.5,.14+i*.235,8.93);
  const cab=(x,z,ry)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;const b=new THREE.Mesh(new THREE.BoxGeometry(1.7,1.15,.65),rd);b.position.y=.68;g.add(b);for(let i=0;i<5;i++){const h=new THREE.Mesh(new THREE.BoxGeometry(1.45,.03,.03),mt);h.position.set(0,.28+i*.21,.34);g.add(h)}const t=new THREE.Mesh(new THREE.BoxGeometry(1.8,.05,.75),mt);t.position.y=1.28;g.add(t);garage.add(g)};
  cab(-6.5,-8.4,0);cab(-4.6,-8.4,0);cab(7.2,-8.4,0);cab(11.4,-4.6,-Math.PI/2);cab(-11.4,3.5,Math.PI/2);
  const tr=new THREE.TorusGeometry(.26,.115,12,28).rotateX(Math.PI/2);for(const[x,z,n]of[[9.6,-8.2,5],[10.4,-8.2,4],[-11.2,-7.9,5],[-10.4,-8.2,3],[11.2,6.8,4]])for(let i=0;i<n;i++)add(tr,rb,x,.13+i*.23,z);
  for(const x of[-8.6,8.6])for(const z of[-5,5]){add(new THREE.BoxGeometry(.35,5.4,.35),dk,x*1.3,2.7,z)}}

/* ---------- Yağmur, su püskürmesi, kıvılcım ---------- */
const rain=(()=>{const n=1500,g=new THREE.InstancedBufferGeometry(),b=new Float32Array(n*3);for(let i=0;i<n*3;i++)b[i]=rnd();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('b',new THREE.InstancedBufferAttribute(b,3));g.instanceCount=n;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{time:U.time,amt:{value:1},vel:{value:new THREE.Vector3()},off:{value:new THREE.Vector3()}},vertexShader:`
attribute vec3 b;uniform vec3 vel,off;varying float a;void main(){vec3 B=vec3(34.,17.,34.);vec3 p=mod(b*B+off-cameraPosition,B)-B*.5+cameraPosition;
 vec3 st=(vec3(1.2,-19.,.5)-vel*.75)*.021;vec3 v=normalize(p-cameraPosition),r=normalize(cross(v,st));float d=length(p-cameraPosition);
 p+=st*position.y+r*position.x*(.0035+d*.00042);a=smoothstep(.7,3.,d)*smoothstep(17.,9.,d)*(position.y*.7+.3);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying float a;uniform float amt;void main(){gl_FragColor=vec4(vec3(.62,.70,.80)*a*.21*amt,1.);}`});
  const r=new THREE.Mesh(g,m);r.frustumCulled=false;r.layers.set(1);scene.add(r);return{m,off:new THREE.Vector3()}})();
const yerY={v:0};
function particles(n,add,yk=0){const g=new THREE.BufferGeometry(),pos=new Float32Array(n*3),dat=new Float32Array(n*2),col=new Float32Array(n*3);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('dat',new THREE.BufferAttribute(dat,2));g.setAttribute('col',new THREE.BufferAttribute(col,3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{t:{value:softTex},sc:{value:500}},
   vertexShader:`attribute vec2 dat;attribute vec3 col;uniform float sc;varying float a;varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);a=dat.y*smoothstep(${yk?'.02,.10':'.6,3.'},-v.z);c=col;gl_Position=projectionMatrix*v;gl_PointSize=min(dat.x*sc/-v.z,${yk?'760.':'420.'});}`,
   fragmentShader:`uniform sampler2D t;varying float a;varying vec3 c;void main(){float k=texture2D(t,gl_PointCoord).a*a;if(k<.003)discard;gl_FragColor=vec4(c,k);}`});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.layers.set(1);scene.add(pts);
  const L=Array.from({length:n},()=>({l:0}));let h=0;
  return{m,emit(x,y,z,vx,vy,vz,l,s0,s1,a,r,gg,b,gr){const p=L[h];h=(h+1)%n;if(!yk)y+=yerY.v;Object.assign(p,{x,y,z,fl:yk?-1e4:yerY.v+.04,vx,vy,vz,l,L:l,s0,s1,a,gr});const i=L.indexOf(p)*3;col[i]=r;col[i+1]=gg;col[i+2]=b},
   step(dt){L.forEach((p,i)=>{if(p.l<=0){dat[i*2+1]=0;return}p.l-=dt;p.vy-=p.gr*dt;const f=1-(yk?.9:1.6)*dt;p.vx*=f;p.vz*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<p.fl){p.y=p.fl;p.vy*=-.35}
     const t=1-Math.max(p.l,0)/p.L;pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;dat[i*2]=lerp(p.s0,p.s1,t);dat[i*2+1]=p.a*(1-t)*Math.min(1,t*7+.25)});
     for(const k of['position','dat','col'])g.attributes[k].needsUpdate=true}}}
const spray=particles(900,false),sparks=particles(140,true);

/* ---------- Son görüntü işlemleri ---------- */
const comp=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));
comp.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.42,.62,1.0);comp.addPass(bloom);
const lens=new ShaderPass({uniforms:{tDiffuse:{value:null},k:{value:0},time:{value:0},cy:{value:.52},sp:{value:new THREE.Vector4(0,0,0,1.7)},sc:{value:new THREE.Color(1,.8,.5)}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
uniform sampler2D tDiffuse;uniform float k,time,cy;uniform vec4 sp;uniform vec3 sc;varying vec2 u;
float lm(vec2 p){vec3 c=texture2D(tDiffuse,p).rgb;return max(c.r,max(c.g,c.b));}
float hal(vec2 p,vec2 c,float r){return smoothstep(r,r*.55,length((p-c)*vec2(sp.w,1.)));}void main(){vec2 c=vec2(.5,cy),d=u-c;float e=smoothstep(.16,.62,length(d));
 float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 s=vec3(0.);for(int i=0;i<7;i++){float t=(float(i)+j)/7.;s+=texture2D(tDiffuse,u-d*t*k*e).rgb;}s/=7.;
 float ab=.0009*e;s.r=mix(s.r,texture2D(tDiffuse,u+d*ab).r,.35);
 if(sp.z>.01){vec2 q=sp.xy,in1=step(abs(q-.5),vec2(.5));float vs=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;vs+=smoothstep(1.6,3.6,lm(clamp(q+vec2(cos(a),sin(a)*1.7)*.008,.002,.998)));}vs*=in1.x*in1.y/6.;
  vec2 dv=(q-u)/12.;float g=0.;for(int i=0;i<12;i++){vec2 p=u+dv*(float(i)+j);g+=min(max(lm(clamp(p,.001,.999))-1.35,0.),2.5)*(1.-float(i)/16.)*smoothstep(.60,.0,length((p-q)*vec2(sp.w,1.)));}s+=sc*g*.030*sp.z;
  float r=length((u-q)*vec2(sp.w,1.));vec2 o=.5-q;s+=sc*vs*sp.z*(.55*exp(-r*5.5)+.35*exp(-abs(u.y-q.y)*90.)*exp(-abs(u.x-q.x)*3.2)+.030*hal(u,q+o*1.35,.07)*vec3(.5,1.,.8)+.022*hal(u,q+o*1.75,.13)*vec3(.7,.6,1.)+.035*hal(u,q+o*.62,.035));}
 {float y=dot(s,vec3(.21,.72,.07));s=max(mix(vec3(y),s,1.10),0.);}s*=1.-.24*smoothstep(.42,1.0,length(d));s+=(fract(sin(dot(u+fract(time),vec2(12.9,78.2)))*43758.5)-.5)*.010;gl_FragColor=vec4(max(s,0.),1.);}`});
comp.addPass(lens);comp.addPass(new OutputPass());

/* ---------- Kalite: telefon zorlanırsa çözünürlük düşer ---------- */
const TIER=[1.8,1.5,1.25,1.05,.9];const Q={tier:matchMedia('(pointer:coarse)').matches?1:0};
function size(){const w=view.w,h=view.h,ms=Q.tier>2?2:4;for(const t of[comp.renderTarget1,comp.renderTarget2])if(t.samples!==ms){t.samples=ms;t.dispose()}const r=Math.min(devicePixelRatio||1,TIER[Q.tier])*(Q.ss||1);renderer.setPixelRatio(r);renderer.setSize(w,h,false);comp.setPixelRatio(r);comp.setSize(w,h);
  cam.aspect=w/h;mirrorRT.setSize(Math.round(w*r*.5),Math.round(h*r*.5));spray.m.uniforms.sc.value=sparks.m.uniforms.sc.value=h*r*.9}

/* ---------- Yansıma kamerası (y=0 düzlemi) ---------- */
const mc=new THREE.PerspectiveCamera(),v1=new THREE.Vector3(),v2=new THREE.Vector3();
function mirror(){cam.updateMatrixWorld();v1.setFromMatrixPosition(cam.matrixWorld);cam.getWorldDirection(v2);
  mc.position.set(v1.x,-v1.y,v1.z);mc.up.set(0,1,0).applyQuaternion(cam.quaternion);mc.up.y*=-1;mc.lookAt(v1.x+v2.x,-(v1.y+v2.y),v1.z+v2.z);
  mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mc.updateMatrixWorld();
  U.mR.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
  const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(mirrorRT);renderer.clear();renderer.render(scene,mc);renderer.setRenderTarget(null);renderer.toneMapping=tm}

const interiorRnd=rnd;
const nightEnv=scene.environment;
/* Arabanın kaportasına gerçek çevre yansır: her karede küpün bir yüzü yeniden çizilir */
const kupRT=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),kupC=new THREE.CubeCamera(.6,3200,kupRT);kupC.coordinateSystem=renderer.coordinateSystem;kupC.updateCoordinateSystem();kupC.children.forEach(c=>c.layers.set(3));for(const l of[hemi,sunL,...lampL])l.layers.enable(3);U.tKup.value=kupRT.texture;let kupN=0,kupH=0,kupT=0;
function kup(x,y,z,on,yr){if(!on||Q.tier>3){U.kupK.value=0;kupH=0;return}if(kupH>=6&&(Q.tier>1||yr)&&(kupT^=1))return;kupC.position.set(x,y,z);kupC.updateMatrixWorld(true);const tm=renderer.toneMapping,rt=renderer.getRenderTarget();renderer.toneMapping=THREE.NoToneMapping;const k=kupH<6?6:1;for(let i=0;i<k;i++){const f=kupN++%6;if(kupH>=6&&f===3&&Q.tier>1)continue;renderer.setRenderTarget(kupRT,f);renderer.clear();renderer.render(scene,kupC.children[f]);if(kupH<6)kupH++}renderer.setRenderTarget(rt);renderer.toneMapping=tm;U.kupK.value=1}
function gece(){FOG.setRGB(.020,.027,.042);scene.fog.color.copy(FOG);scene.fog.density=FOGD;hemi.color.set(0x8fa6c4);hemi.groundColor.set(0x14161a);hemi.intensity=.55;sunL.color.set(0xaebfdc);sunL.intensity=.30;gol.dir.set(.32,.92,.24).normalize();gol.yar=36;U.shN.value=1;lens.uniforms.sp.value.z=0;scene.environment=nightEnv;scene.environmentIntensity=.95;renderer.toneMappingExposure=1.15}
export {particles,kup,yerY,ground,gece,gol,golge,hemi,sunL,FOG,nightEnv,noiseTex,mirrorRT,interiorRnd as rnd,THREE,mergeGeometries,HW,WALL,LAMP,$,view,clamp,lerp,smooth,renderer,scene,cam,LEN,N,DS,P,T,K,wrap,at,TUN,inTun,canvasTex,softTex,U,lamps,startLights,lampL,city,garage,GAR,rain,spray,sparks,comp,bloom,lens,Q,TIER,size,mirror};


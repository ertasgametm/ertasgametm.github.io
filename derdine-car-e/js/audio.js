// Ses: silindir silindir ateşlenen motor/egzoz, turbo, geri tepme, vites, lastik, yağmur, rüzgâr, çarpma, korna
import {clamp,lerp} from './world.js';
import {ses} from './yukle.js';
let AC=null,E=null,ES=null;const au={};let volE=1,volF=1,lastG=0,wet=true;
export const flame={n:0};                                  // geri tepmede alev çıkarmak için (main.js okur)
const G=v=>{const g=AC.createGain();g.gain.value=v;return g},F=(t,f,q=1)=>{const b=AC.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;return b};
export function setVol(e,f){volE=e;volF=f;if(au.e){au.e.gain.value=e;au.f.gain.value=f}}
let gizli=false;export const suspend=v=>{gizli=v;if(AC)v?AC.suspend():uyan()};
/* Telefon sesi kendi keser (arama, bildirim, kilit, başka uygulama): sayfa açıkken hep geri açılır */
const uyan=()=>{if(AC&&!gizli&&AC.state!=='running')AC.resume().catch(()=>{})};
for(const e of['pointerdown','touchend','click'])addEventListener(e,uyan,true);
/* ses hattı bozulursa (geçersiz sayı bütün sesi susturur) baştan kurulur */
let gz_=0,sus=0;const say_=x=>Number.isFinite(x)?x:0;function yokla(on){const n=performance.now();if(n-gz_<700)return;gz_=n;uyan();if(!au.an||AC.state!=='running')return;au.an.getFloatTimeDomainData(au.ab);let p=0;for(const v of au.ab){if(!Number.isFinite(v)){p=-1;break}p=Math.max(p,Math.abs(v))}sus=p<0?9:on&&E&&volE>0&&p<1e-5?sus+1:0;if(sus>4){sus=0;yeniden()}}
function yeniden(){const A=AC;AC=null;E=null;for(const k in au)delete au[k];for(const k in DN)delete DN[k];for(const k in SD)delete SD[k];for(const k in DG)delete DG[k];hr=null;try{A.close()}catch{}start();radYen?.()}
/* Gerçek motor kayıtları (CC0): her takım devir devir hazırlanmış kesintisiz döngülerden oluşur */
const base=new URL('../m/',import.meta.url).href,SD={};const indir=n=>SD[n]||=ses('ses_'+n+'.bin').then(b=>{const k=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,k))),O=4+k,buf=(o,m)=>{const q=new Int16Array(b,O+o,m),B=AC.createBuffer(1,m,H.sr),d=B.getChannelData(0);for(let i=0;i<m;i++)d[i]=q[i]/32768;return B};return Array.isArray(H.l)?H.l.map(([r,o,m])=>({r,b:buf(o,m)})):Object.fromEntries(Object.entries(H.l).map(([n,[r,o,m]])=>[n,buf(o,m)]))});
/* araba -> [ses takımı, kalınlık (alçak geçiren), hız oranı, turbo] */
const TAKIM={rs5:['v6',.95,1],rs7:['audi',1,1],a8:['v6',.6,.96],g80:['i6',1,1],e92:['e92',1.05,1],e36:['i6',1,1],stw:['i4',1.25,1.02],gtr:['gtr',1.25,1],mus65:['v8',1,1],mustang65:['v8',.85,.97],raptor:['v6',.8,.96],ltd:['v8',.65,.92],bri:['v6',.65,.90],g63:['audi',.95,.98],a45:['sti',.95,1],e190:['i4',1,1],p301:['dizel',.60,1],e50:['v8',.8,1],may:['v8',.5,1],v6:['v6',.0,1],eqc:['v6',.0,1],sl:['i6',.9,.95],gt3:['audi',1.3,1.06],w13:['f1',1.5,.98],cos:['i4',1.2,1],uno:['fiat',.95,1],dogan:['fiat',.85,.98],spi:['fiat',.80,.96],f500:['fiat',.60,.86],sti:['sti',1.1,1],transit:['dizel',.75,1]};
let ist=0;
export function engine(S){ES=S;if(!AC)return;const no=++ist;if(E){const e=E;E=null;for(const s of e.s){s.g.setTargetAtTime(0,AC.currentTime,.05);setTimeout(()=>{try{s.src.stop()}catch{}},400)}}const[t,par,hz]=TAKIM[S.id]||['v8',.9,1];
  indir(t).then(L=>{if(no!==ist)return;const rl=S.rl||6800,mx=L[L.length-1].r;E={rl,par,s:[],hz};for(const q of L){const src=AC.createBufferSource();src.buffer=q.b;src.loop=true;const g=G(0);src.connect(g).connect(au.shape);src.start(0,Math.random()*q.b.duration);E.s.push({src,g:g.gain,r:q.r})}}).catch(()=>{delete SD[t];if(no===ist)setTimeout(()=>no===ist&&engine(S),1500)})}
export function start(){if(AC){uyan();return}try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const m=G(.62),cp=AC.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=5;m.connect(cp).connect(AC.destination);au.an=AC.createAnalyser();au.an.fftSize=256;au.ab=new Float32Array(256);m.connect(au.an);AC.onstatechange=()=>setTimeout(uyan,250);au.e=G(volE);au.f=G(volF);au.e.connect(m);au.f.connect(m);
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;au.nb=nb;
  const ns=(type,f,q,out=au.f)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const fl=F(type,f,q),g=G(0);s.connect(fl).connect(g).connect(out);s.start(0,Math.random());return{f:fl.frequency,g:g.gain}};
  au.rain=ns('highpass',2600,.3);au.wind=ns('bandpass',500,.5);au.road=ns('lowpass',180,.6);au.whoosh=ns('bandpass',420,.7);au.intake=ns('bandpass',700,1.2,au.e);au.turbo=ns('bandpass',3200,7,au.e);
  au.hiss=ns('bandpass',1900,.8);au.kay=null;indir('diger').then(D=>{const mk=(b,out)=>{const s=AC.createBufferSource(),g=G(0);s.buffer=b;s.loop=true;s.connect(g).connect(out);s.start(0,Math.random()*b.duration);return{g:g.gain,p:s.playbackRate}};au.kay=mk(D.kay,au.f);au.kay2=mk(D.kay2,au.f);au.yol=mk(D.yol,au.f)}).catch(()=>{});
  // motor hattı: hafif doygunluk, gövde, gaz/kamera süzgeci, kısa yankı (kabin/yol)
  au.shape=G(.85);const ws=AC.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++)cv[i]=Math.tanh((i/512-1)*1.05);ws.curve=cv;ws.oversample='2x';au.lp=F('lowpass',3000,.5);au.lp2=F('lowpass',3800,.5);au.body=F('lowshelf',150,.7);au.body.gain.value=6;au.orta=F('peaking',2400,.8);au.orta.gain.value=-3.5;au.eg=G(0);au.hp=F('highpass',36,.6);au.shape.connect(ws).connect(au.hp).connect(au.body).connect(au.orta).connect(au.lp).connect(au.lp2).connect(au.eg).connect(au.e);
  const ir=AC.createBuffer(2,AC.sampleRate*.42|0,AC.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);let l=0;for(let i=0;i<x.length;i++){const t=i/AC.sampleRate;l+=((Math.random()*2-1)-l)*.35;x[i]=l*Math.exp(-t*13)*(t<.006?0:1)}}const cvv=AC.createConvolver();cvv.buffer=ir;au.yan=G(.0);au.eg.connect(cvv).connect(au.yan).connect(au.e);
  const a=AC.createOscillator(),b=AC.createOscillator(),vg=G(0);a.type='sine';b.type='triangle';a.connect(vg);b.connect(vg);vg.connect(au.e);a.start();b.start();au.ev=[a.frequency,b.frequency];au.vg=vg.gain;if(ES)engine(ES)}
const burst=(type,f,q,g0,dur,out,rate=1,at=0)=>{if(!AC)return;const s=AC.createBufferSource();s.buffer=au.nb;s.playbackRate.value=rate;const fl=F(type,f,q),g=G(0),t=AC.currentTime+at;g.gain.setValueAtTime(g0,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl).connect(g).connect(out);s.start(t,Math.random());s.stop(t+dur+.03)};
let bmT=0,bmP=0;export function boom(p){if(!AC||!(p>0))return;const z=AC.currentTime;if(z-bmT<.09&&p<bmP*1.6)return;bmT=z;bmP=p;burst('lowpass',380,1,Math.min(1.5,p*.12),.38,au.f);if(p>3){burst('bandpass',1500,1.2,Math.min(.7,p*.045),.22,au.f);burst('bandpass',3400,3,Math.min(.35,p*.022),.45,au.f,1,.05)}}
export function beep(f,l=.18){if(!AC)return;const o=AC.createOscillator(),g=G(.3),t=AC.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(au.f);o.start(t);o.stop(t+l)}
/* sinyal rölesi ve silecek */
export function tik(k=1){if(!AC)return;burst('bandpass',k>.8?2100:1650,5,.11*k,.030,au.f);burst('lowpass',420,1,.05*k,.022,au.f)}
export function silgi(v){if(!AC)return;burst('bandpass',v?760:620,.8,.055,.16,au.f,.7);burst('lowpass',150,1,.10,.10,au.f,1,.12)}
let hr=null;export function horn(on){if(!AC)return;if(on&&!hr){const g=G(.16),f=F('lowpass',2400);hr={g,o:[415,523].map(q=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=q;o.connect(f);o.start();return o})};f.connect(g).connect(au.f)}else if(!on&&hr){const h=hr;hr=null;h.g.gain.setTargetAtTime(0,AC.currentTime,.02);setTimeout(()=>h.o.forEach(o=>o.stop()),120)}}
const bang=(at,k)=>{burst('lowpass',420,.8,.85*k,.13,au.e,.8,at);burst('bandpass',900,.7,.26*k,.07,au.e,1,at)};
export function pop(big){if(!AC||!ES||ES.ev)return;if(big){bang(0,.55+.25*(ES.kw>200));if(ES.kw>160)flame.n=Math.max(flame.n,3)}else burst('bandpass',1100,.8,.07,.12,au.e)}
/* c durum, T değerler, gas gaz, o:{rain,rough,inside,wet,pass} */
export function update(on,c,T,gas,o){if(!AC)return;const n=AC.currentTime,v=Math.abs(c.vx),k=on?1:0,r=clamp(c.rpm,.08,1.06),ev=T.ev,ins=o.inside,P=(p,x,t=.03)=>p.setTargetAtTime(say_(x),n,t);yokla(on);
  if(E){const cut=c.cut>0?.35:1,lim=c.rpm>.995&&gas?(Math.sin(n*90)>0?.45:1):1,R=r*E.rl*E.hz,L=E.s;let k0=0;while(k0<L.length-1&&L[k0+1].r<R)k0++;const k1=Math.min(L.length-1,k0+1),f=k1===k0?0:clamp((Math.log(R)-Math.log(L[k0].r))/(Math.log(L[k1].r)-Math.log(L[k0].r)),0,1),e=f*f*(3-2*f);
   L.forEach((s,i)=>{P(s.src.playbackRate,clamp(R/s.r,.42,2.1),.016);P(s.g,i===k0&&i===k1?1:i===k0?Math.cos(e*1.5708):i===k1?Math.sin(e*1.5708):0,.022)});
   const gz=gas*cut;{const fq=(ins?520+r*520+gz*620:760+r*1300+gz*2100*(.35+.65*r))*(.35+.65*E.par);P(au.lp.frequency,fq,.05);P(au.lp2.frequency,fq*1.35,.05)}P(au.eg.gain,k*(.30+.44*gz+.20*r*(.4+.6*gz))*lim*(ins?.92:1),.03);P(au.yan.gain,ins?.10:.22,.2);
   if(on&&lastG>.65&&gas<.2&&c.rpm>.62){const m=ES.kw/200;if(T.turbo)burst('bandpass',ES.id==='sti'||ES.id==='cos'?1500:1150,.8,(ES.id==='sti'?.16:.08)*Math.min(1,c.boost+.2),.34,au.e);if(ES.kw>200&&!['a8','raptor','ltd'].includes(ES.id)&&Math.random()<.6){let t=.06;for(let i=0,q=1+Math.random()*2|0;i<q;i++){bang(t,.16+Math.random()*.20*Math.min(1.4,m));t+=.07+Math.random()*.14}flame.n=Math.max(flame.n,2+q0(m))}}}
  else P(au.eg.gain,0);
  lastG=on?lerp(lastG,gas,gas>lastG?1:.35):0;
  P(au.intake.g,ev?0:k*gas*r*.022,.05);P(au.intake.f,350+r*1200,.05);P(au.turbo.g,T.turbo?k*c.boost*r*(ins?.010:.018):0,.10);P(au.turbo.f,1500+r*c.boost*2400,.10);
  P(au.ev[0],110+v*17);P(au.ev[1],55+v*8.6);P(au.vg,ev?k*(.012+gas*.055+(v>1?.022:0)):0,.05);
  P(au.rain.g,k*o.rain*(ins?.075:.05),.2);P(au.rain.f,ins?1500:2600,.2);P(au.wind.g,k*v*v*((ins?.00004:.00009)+(o.acik||0)*.00010),.1);P(au.wind.f,300+v*16,.1);P(au.road.g,k*(Math.min(.10,v*.0015)+o.rough*.6),.05);if(au.yol){P(au.yol.g,k*Math.min(1.5,v*v*.00075)*(ins?1.15:.75)*(o.wet?1.4:1),.12);P(au.yol.p,.72+v*.0075,.1)};P(au.whoosh.g,k*(o.pass||0),.06);
  const sk=v>2.5||c.spin>.08?clamp(Math.max(...c.sl.map((s,i)=>c.fz[i]>300?s:0))-.10,0,.5)*2:0,dry=o.wet?0:1;P(au.hiss.g,k*sk*(dry?.03:.26),.04);
  if(au.kay){const z=k*dry*Math.pow(sk,1.15);P(au.kay.g,z*.85,.05);P(au.kay2.g,z*.40,.06);P(au.kay.p,.86+v*.004+sk*.10+.02*Math.sin(n*7),.05);P(au.kay2.p,.92+v*.003+sk*.06,.05)}}
/* Doğa sesleri ve sigara: gerçek kayıtlar (CC0) */
const DG={},dgAl=n=>DG[n]||=ses(n+'.mp3').then(b=>new Promise((r,j)=>AC.decodeAudioData(b,r,j))).catch(()=>{delete DG[n];return null});
/* cam motoru: kısık vınlama; kol çevirmeli eskilerde tıkırtı yok denecek kadar az */
let cmS=null;export function camSes(on){if(!AC)return;if(on&&!cmS){const g=G(0),f=F('lowpass',620,.8),o=AC.createOscillator(),q=AC.createOscillator();o.type='sawtooth';o.frequency.value=92;q.type='triangle';q.frequency.value=187;o.connect(f);q.connect(f);f.connect(g).connect(au.f);g.gain.setTargetAtTime(.035,AC.currentTime,.08);o.start();q.start();cmS={g,o,q}}else if(!on&&cmS){const c=cmS;cmS=null;c.g.gain.setTargetAtTime(0,AC.currentTime,.04);burst('lowpass',260,1,.12,.07,au.f);setTimeout(()=>{c.o.stop();c.q.stop()},220)}}
export function adim(t){if(!AC)return;const k=.8+Math.random()*.4;if(t===2){burst('bandpass',2600*k,.7,.10,.13,au.f);burst('lowpass',500,1,.10,.10,au.f)}else if(t===1){burst('bandpass',900*k,.7,.07,.09,au.f);burst('lowpass',260,1,.10,.07,au.f)}else{burst('lowpass',420*k,1,.13,.045,au.f);burst('bandpass',1900*k,.9,.030,.035,au.f)}}
export function efekt(n){if(!AC)return;dgAl('s_'+n).then(b=>{if(!b)return;const s=AC.createBufferSource(),g=G({zippo:.9,cek:.95,ufle:.8}[n]||.8);s.buffer=b;s.connect(g).connect(au.f);s.start()})}
/* gök gürültüsü: süzülmüş gürültü, uzayıp söner */
export function gok(){if(!AC)return;const n=AC.currentTime,s=AC.createBufferSource(),L=AC.sampleRate*4,b=AC.createBuffer(1,L,AC.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<L;i++){v=v*.985+(Math.random()*2-1)*.12;const t=i/L;d[i]=v*Math.pow(1-t,1.6)*(.55+.45*Math.sin(t*41)*Math.sin(t*17))}s.buffer=b;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(420,n);f.frequency.exponentialRampToValueAtTime(70,n+3.4);const g=G(0);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(1.5,n+.08);g.gain.exponentialRampToValueAtTime(.01,n+3.9);s.connect(f).connect(g).connect(au.f);s.start(n);s.stop(n+4)}
const DN={};export function doga(o){if(!AC)return;for(const n of['kus','cir','gol']){const v=o[n]||0;let e=DN[n];if(!e){if(v<.01)continue;e=DN[n]={};dgAl('s_'+n).then(b=>{if(!b)return;const s=AC.createBufferSource(),g=G(0);s.buffer=b;s.loop=true;s.loopStart=.12;s.loopEnd=s.loopStart+{kus:24,cir:14,gol:16}[n];s.connect(g).connect(au.f);s.start(0,Math.random()*b.duration*.8);e.g=g.gain})}e.g?.setTargetAtTime(v,AC.currentTime,.5)}}
const q0=m=>Math.random()*3*m|0;
/* radyo: çalan dosya oyunun ses hattından geçer, içeride ve dışarıda farklı duyulur */
export function radyoYol(el){start();if(!AC)return null;try{const s=AC.createMediaElementSource(el),f=F('lowpass',16000,.5),b=F('lowshelf',120),g=G(0);b.gain.value=2.5;s.connect(f).connect(b).connect(g).connect(AC.destination);return(v,hz)=>{const t=AC.currentTime;uyan();g.gain.setTargetAtTime(v*.85,t,.12);f.frequency.setTargetAtTime(hz,t,.15)}}catch{return null}}

let radYen=null;export const radyoYenile=f=>{radYen=f};

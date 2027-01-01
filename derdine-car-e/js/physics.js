// Sürüş fiziği: dört tekerlek ayrı ayrı döner; her birinin yükü, kayması ve tutuşu ayrı hesaplanır.
// Motor torku -> debriyaj -> vites -> diferansiyel -> tekerlek -> lastik -> yol.
// Lastik: Pacejka "Magic Formula", kuru/ıslak asfalt için ölçülmüş katsayılar (B, C, D, E).
// Birimler: metre, saniye, kilogram, radyan. Açı ve yan hız SOLA doğru artı. Tekerlek sırası: ön sol, ön sağ, arka sol, arka sağ.
export const G=9.81;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const ROAD={dry:[10,1.9,1,.97],wet:[12,2.3,.82,1]};
const mf=(s,k)=>{const b=k[0]*s;return k[2]*Math.sin(k[1]*Math.atan(b-k[3]*(b-Math.atan(b))))};

/* Arabanın fabrika değerleri + takılan parçalar -> sürüş değerleri */
export function tune(S,c={},wet=true){
  const eng=c.motor||0,br=c.fren||0,ty=c.lastik||0,su=c.susp??1,road=wet?ROAD.wet:ROAD.dry;
  const kw=S.kw*(1+.13*eng),n=S.ev?1:(S.gears||6),top=S.vtop*(1+.028*eng),R=S.r||.34,rl=(S.rl||6800)*.10472;
  const g=S.grip*1.24*[1,1.07,1.14,.97][ty],low=[.94,.97,1,1.10][c.yuk??2],L=S.fa-S.ra;
  const a=Math.abs(S.fa)*(S.mid?1.12:1)*(S.drive==='f'?.86:1),b=L-a,hc=(S.clr>.25?.66:S.van?.80:S.clr<.14?.43:.52)*low;
  const gv=Array.from({length:n},(_,i)=>top*1.02*Math.pow((i+1)/n,S.kw>150?.86:.92));
  return{m:S.kg,kw,P:kw*1000,n,top,gv,ev:!!S.ev,turbo:S.turbo?1:0,R,rl,Tm:kw*1000/(.90*rl),road,wet,
    a,b,L,hc,tw:S.w*1.72,drive:S.drive,fd:S.drive==='f'?1:S.drive==='a'?.40:0,lsd:S.drive==='f'?.18:ty===3?.95:.45,
    mu:road[2]*g,gF:g*(ty===3?1.05:1),gR:g*(ty===3?.92:1.07),lock:ty===3?.82:.68,
    brake:1.05+.16*br,df:(.35+.35*(c.spoyler>=3)+.2*(c.onKit===2))*(S.df||1),cd:.40*(S.cd||1),
    soft:[1.35,1,.62][su]*low*(S.sway||1),stiff:[.85,1,1.35][su],rollF:[.50,.54,.57][su]+(S.drive==='f'?-.05:0),sus:SUS[S.id],sway:S.sway||1,drift:!!S.drift,shiftT:[.24,.19,.15,.11][eng]}}

export const newState=()=>({x:0,z:0,h:0,vx:0,vy:0,r:0,d:0,ax:0,ay:0,gear:1,rpm:.13,cut:0,spin:0,lock:0,beta:0,boost:0,
  w:[0,0,0,0],sl:[0,0,0,0],fz:[0,0,0,0],p:0,pv:0,q:0,qv:0,y:0,yv:0,sf:0,sr:0,shifted:0,dr:0,ds:0,bt:0,bv:0,rt:0,say:0,abs:0,tc:0,surf:1,load:0});

const IDLE=.13;
// tork eğrisi, 1 = azami gücün alındığı devirdeki tork
const curve=(n,turbo,bst)=>{if(n>1.0)return 0;const na=n<.7?lerp(.66,1.07,sm(.08,.7,n)):lerp(1.07,.92,sm(.7,1,n));if(!turbo)return na;
  const t=n<.32?lerp(.70,1.36,sm(.12,.32,n)):n<.62?1.36:lerp(1.36,.88,sm(.62,1,n));return lerp(.72*na,t,bst)};

/* i: steer -1..1 (sağ artı), g gaz, b fren, hb el freni, up/dn elle vites. as: 0 kapalı, 1 spor (kaymaya izin verir), 2 tam yardım */
export function step(c,T,i,dt,as=1,manual=false,rough=0){
  const N=Math.max(4,Math.round(dt*480)),h=dt/N;
  shiftLogic(c,T,i,manual);for(let k=0;k<N;k++)sub(c,T,i,h,as,manual);spring(c,T,dt,rough)}

function shiftLogic(c,T,i,manual){const v=c.vx,av=Math.abs(v),g=i.g,b=i.b;
  if(manual){if(i.dn){if(c.gear>1)shift(c,T,-1);else if(c.gear===1&&v<2)c.gear=0;i.dn=0}if(i.up){if(c.gear===0)c.gear=1;else if(c.gear<T.n)shift(c,T,1);i.up=0}return}
  if(i.rv)c.gear=0;else if(c.gear===0)c.gear=1;      // vites kolu: D ya da R; D'de vitesler kendiliğinden atar
  if(c.gear&&!T.ev&&c.cut<=0){const wr=drv(c,T)*T.R,n=wr/T.gv[c.gear-1],sl=Math.abs(c.beta)>.16||i.hb||c.hava;    // kayarken gereksiz vites atmaz
    if(n>.97&&c.gear<T.n&&(av/T.gv[c.gear-1]>.62||c.gear<2&&n>.975))shift(c,T,1);
    else if(c.gear>1&&!sl&&av/T.gv[c.gear-2]<(b?.80:g>.5?.74:.48))shift(c,T,-1);
    else if(c.gear>1&&sl&&g>.5&&n<.45)shift(c,T,-1)}}
function shift(c,T,d){c.gear+=d;c.cut=d>0?T.shiftT:.10;c.shifted=d}
const g0=i=>i.g>.2;
const drv=(c,T)=>T.fd===1?(c.w[0]+c.w[1])/2:T.fd?(c.w[0]+c.w[1]+c.w[2]+c.w[3])/4:(c.w[2]+c.w[3])/2;

function sub(c,T,i,dt,as,manual){
  const v=c.vx,av=Math.abs(v),R=T.R,w=c.w,mus0=c.surf,TM=T.mu*mus0;
  c.beta=av>1.5?Math.atan2(c.vy,av):0;
  // --- direksiyon. Araba kayarken ön tekerlekler gittiği yöne kendiliğinden döner (gerçekte de öyledir): ters direksiyon
  const trav=v>4?Math.atan2(c.vy+T.a*c.r,v):0,sld=sm(.12,.26,c.sr)*(v>4?1:0)*(as?c.dr:1);
  // istenen dönüş: direksiyon ne kadar kırıldıysa o kadar; hız arttıkça yumuşar (yüksek hızda ani sapma olmaz)
  const st=i.steer,sns=i.sn||1,am=TM*G*lerp(.95,.86,sm(20,60,v)),gm=v*v*Math.tan(T.lock)/T.L,mx=Math.min(am,gm),ast=Math.abs(st),
    // ilk kırışta dönüş hemen başlar ve zeminden bağımsızdır; sona doğru lastiğin sınırına yumuşakça oturur
    gk=ast*T.mu*G*lerp(1.42,2.35,sm(12,42,v))*sns/Math.max(mx,.01),dv=v>.5?mx*(gk/Math.pow(1+gk*gk*gk,1/3)*lerp(1,1.12,ast*ast))/v:0,sg=Math.sign(st);
  // drift. Asfaltta sadece drift arabaları; karda, toprakta ve çimde her araba yan gider.
  // Arka taraf sarkaç gibi savrulur: açı direksiyonla ve gazla açılır, gaz kesilince toparlar, ters kırınca öbür yana akar
  const yum=mus0<.8,DR=(T.drift||yum)&&as>0;if(DR){const mx=T.drift?1:clamp((.90-mus0)*2.4,0,.9),bas=v>6&&(i.hb&&Math.abs(st)>.10||yum&&Math.abs(st)>.60&&i.g>.35);if(bas)c.dr=Math.min(mx,c.dr+dt*(i.hb?4.5:1.8));
    const dev=c.dr>.05&&(g0(i)||i.hb)&&v>5&&(Math.abs(st)>.08||i.hb);c.rt=dev?0:c.rt+dt;if(!bas)c.dr=dev?Math.min(mx,c.dr+dt*1.2):Math.max(0,c.dr-dt*(c.rt>.45?1.3:.18));
    const bh=c.dr>.01?st*(.20+.50*Math.abs(st))*(.74+.36*i.g+(i.hb?.26:0))*sm(4,10,v)*(T.drift?1:.6+.4*mx):0;c.bv+=((bh-c.bt)*13.5-c.bv*4.7)*dt;c.bt+=c.bv*dt}else{c.dr=Math.max(0,c.dr-dt*2.5);c.bt*=Math.exp(-dt*5);c.bv=0}
  const hold=as?1:0;c.say+=(sg*-dv-c.say)*(1-Math.exp(-dt*(mus0<.8?7.5:lerp(11,15,sm(15,40,v)))));                                   // dönüş isteği yumuşatılır
  if(as){const geo=v>1?Math.atan(T.L*c.say/Math.max(v,1.5)):-st*T.lock*.9,und=v>4?clamp(c.say*v/(TM*G),-1,1)*.075:0;let want=lerp(-st*T.lock*.85,geo+und,sm(1,4,v));if(c.dr>.01&&v>4)want=lerp(want,Math.atan2(c.vy+T.a*c.r,v)*1.02,c.dr);
    c.d+=clamp(clamp(want,-T.lock,T.lock)-c.d,-dt*7,dt*7)}
  else{const trav=v>4?Math.atan2(c.vy+T.a*c.r,v):0,sld=sm(.12,.26,c.sr)*(v>4?1:0),dm=clamp(Math.atan(T.L*T.mu*G*1.08/(v*v+1))+.10,.12,T.lock);const want=clamp(-st*lerp(dm,Math.max(dm,.34),sld)+.55*sld*trav,-T.lock,T.lock);c.d+=clamp(want-c.d,-dt*7,dt*7)}
  // --- gaz, fren, geri
  c.cut=Math.max(0,c.cut-dt);const g=i.g,b=i.b;
  // --- yükler: ağırlık aktarımı (gazda arkaya, frende öne, virajda dışa)
  const W=T.m*G,D=T.df*v*v,tl=T.m*c.ax*T.hc/T.L/2,tq=T.m*c.ay*T.hc/T.tw,f0=(W*T.b/T.L+D*.42)/2,r0=(W*T.a/T.L+D*.58)/2,qf=tq*T.rollF,qr=tq*(1-T.rollF);
  const z=c.fz;z[0]=Math.max(0,f0-tl-qf);z[1]=Math.max(0,f0-tl+qf);z[2]=Math.max(0,r0+tl-qr);z[3]=Math.max(0,r0+tl+qr);
  // --- motor
  const rev=c.gear===0,gt=rev?T.gv[0]*.8:T.gv[c.gear-1],ratio=T.ev?1:T.rl*R/gt,wd=drv(c,T);let Tw=0,Ie=0;
  c.tc=Math.max(0,c.tc-dt*5);
  if(T.ev){c.rpm=clamp(Math.abs(wd)*R/T.top,0,1);const F=Math.min(T.P/Math.max(Math.abs(wd)*R,1),T.P/15.5);Tw=(rev?(wd*R>-9?-T.m*3.5*R*g:0):(wd*R<T.top?F*R*g:0));if(!g&&av>.6)Tw-=Math.sign(v)*T.m*1.3*R;c.boost=g}
  else{
    let n=Math.abs(wd)*ratio/T.rl*(rev&&wd>0||!rev&&wd<0?0:1);const slip=n<IDLE+.02+.36*g&&c.gear<3,on=c.cut<=0;
    if(!on)c.rpm+=clamp(clamp(n,IDLE,1)-c.rpm,-dt*4,dt*4);
    else if(slip)c.rpm+=clamp(Math.max(n,IDLE+.36*g)-c.rpm,-dt*2.4,dt*2.8);            // debriyaj kavrama
    else c.rpm+=clamp(clamp(n,IDLE,1.05)-c.rpm,-dt*14,dt*14);
    c.boost+=((g>.4&&on?sm(.18,.42,c.rpm):0)-c.boost)*dt*(g>.4?4.2:9);
    if(on){const lim=c.rpm>1.0?0:1;let Te=T.Tm*curve(c.rpm,T.turbo,c.boost)*g*lim;if(!g&&!slip)Te=-T.Tm*(.08+.20*c.rpm)*(av>1?1:0);
      if(slip&&!g)Te=0;Tw=Te*ratio*.90*(rev?-1:1);if(!slip)Ie=.13*ratio*ratio}}
  // --- çekiş kontrolü
  const ks=as?lerp(.12,.9,c.dr):9,over=Math.max(...[0,1,2,3].filter(k=>k<2?T.fd:T.fd<1).map(k=>(Math.abs(w[k]*R)-av)/Math.max(av,5)));
  if(g&&over>ks){Tw*=clamp(1-(over-ks)*(as?6:2.2),as?.15:.35,1);if(as&&c.dr<.1)c.tc=1}
  const nd=T.fd===1||!T.fd?2:4,tp=[0,0,0,0];
  const axle=(k,tt)=>{const df=w[k]-w[k+1],lk=clamp(df*70,-1,1)*Math.min(Math.abs(df)*70,60+T.lsd*Math.abs(tt));tp[k]=tt/2-lk;tp[k+1]=tt/2+lk};
  if(T.fd)axle(0,Tw*T.fd+(T.fd<1?clamp((w[2]+w[3]-w[0]-w[1])*60,-900,900):0));if(T.fd<1)axle(2,Tw*(1-T.fd)-(T.fd?clamp((w[2]+w[3]-w[0]-w[1])*60,-900,900):0));
  // --- lastikler
  const mus=c.surf,cd=Math.cos(c.d),sd=Math.sin(c.d),half=T.tw/2,Bt=b*T.brake*T.mu*W*R*1.05;let Fx=0,Fy=0,Mz=0,sp=0,sr=0,sf=0;c.lock=0;c.abs=Math.max(0,c.abs-dt*6);
  for(let k=0;k<4;k++){const f=k<2,lx=f?T.a:-T.b,ly=k%2?-half:half;           // tekerleğin yeri (ly sola artı)
    const ux=v-c.r*ly,uy=c.vy+c.r*lx,vl=f?ux*cd+uy*sd:ux,vs=f?uy*cd-ux*sd:uy,wr=w[k]*R,den=Math.max(Math.abs(vl),Math.abs(wr),2.2);
    const sx=wr-vl,sy=-vs,sm0=Math.hypot(sx,sy),s=sm0/den,gz=(f?T.gF:T.gR)*mus,ls=1.10-.10*z[k]/(W/4);   // yük arttıkça lastik verimi azalır
    const fm=gz*ls*z[k]*mf(s,T.road),fx=sm0>1e-4?fm*sx/sm0:0,fy=sm0>1e-4?fm*sy/sm0:0;c.sl[k]=s*Math.min(1,sm0/1.2);
    const Iw=1.15+((f?T.fd>0:T.fd<1)?Ie/nd:0),K=gz*z[k]*T.road[0]*T.road[1]*T.road[2]/den*R*R*(s<.12?1:.12/s);
    let nw=w[k]+dt*(tp[k]-fx*R)/(Iw+dt*K);
    let bt=Bt*(f?.33:.17)/1;if(bt&&av>2.5&&-(wr-vl)/Math.max(av,2.5)>.13){bt*=.22;c.abs=1}      // ABS
    if(i.hb&&!f){bt+=as&&!T.drift?2200:4200;if(!as||T.drift)c.lock=1}if(!g&&!b&&av<.6)bt+=120;
    if(bt){const dq=dt*bt/(Iw+dt*K*.15);nw=Math.abs(nw)<=dq?0:nw-Math.sign(nw)*dq}
    w[k]=nw;Fx+=f?fx*cd-fy*sd:fx;const fyb=f?fx*sd+fy*cd:fy;Fy+=fyb;Mz+=lx*fyb-ly*(f?fx*cd-fy*sd:fx);
    if(g&&(f?T.fd:T.fd<1))sp=Math.max(sp,(Math.abs(wr)-Math.abs(vl))/Math.max(av,4));
    const al=Math.abs(Math.atan2(vs,Math.max(Math.abs(vl),2.2)));if(f)sf+=al/2;else sr+=al/2}
  c.spin+=(clamp(sp,0,1.6)-c.spin)*Math.min(1,dt*12);c.sr+=(sr-c.sr)*Math.min(1,dt*30);c.sf+=(sf-c.sf)*Math.min(1,dt*30);
  const drag=T.cd*v*av+T.m*.12*clamp(v*2,-1,1);let ax=(Fx-drag)/T.m,ay=(Fy-T.cd*2*c.vy*Math.abs(c.vy))/T.m;
  const Iz=T.m*T.a*T.b*1.20;let rd=Mz/Iz;
  // --- yol tutuş: araba direksiyonun dediği yayı çizer, arkası salınmaz
  if(hold&&v>1.5){const k=sm(1.5,5,v)*(1-c.dr),q=1-Math.exp(-dt*13*k),al=clamp(c.say*v/(TM*G),-1.1,1.1)*(mus0<.8?.10:.050);c.r+=(c.say-c.r)*q;c.vy+=(c.say*T.b-al*v-c.vy)*q;rd*=1-.92*k;ay=lerp(ay,c.r*v,.92*k);
    // drift: açı ve çizilen yay ayrı ayrı belirlenir; araba yolu takip eder, dönmez
    if(c.dr>.01){const D=Math.min(1,c.dr*1.15),yd=i.yd??0,yan=Math.sin(clamp(c.bt*2.3,-1.57,1.57)),yol=yd*((i.kr||0)*v*.92+clamp(-(i.re||0)*.6,-.30,.30))-(st*.34+yan*.66)*lerp(.80,T.drift&&mus0>.8?.30:.42,yd)*TM*G/Math.max(v,4),q2=1-Math.exp(-dt*13*D);
      c.r+=(yol-c.bv-c.r)*q2;c.vy+=(Math.tan(clamp(c.bt,-1.1,1.1))*v-c.vy)*q2;rd*=1-D;ay=lerp(ay,c.r*v,D);
      const it=Math.min(T.P*.58*g/Math.max(v,8),T.m*TM*G*.50)/T.m;ax=lerp(ax,it-Math.abs(Math.sin(c.bt))*TM*G*.36-(b?TM*G*.55:0)-(g?0:1.5)-T.cd*v*v/T.m-(i.yk||0),D)}}
  // eğim: yokuşta zorlanır, inişte hızlanır; dururken kaymaz
  if(i.ex||i.ey){const dur=av<.5&&!g&&Math.abs(i.ex)<4.5;if(!dur){ax+=i.ex*(b&&av<.6?0:1);ay+=i.ey*(as?.35:1)}}
  if(i.yk&&av>.3&&c.dr<.5)ax-=Math.sign(v)*i.yk;
  c.vx+=(ax+c.r*c.vy)*dt;c.vy+=(ay-c.r*c.vx)*dt;c.r+=rd*dt;
  if(!g&&!i.hb&&Math.abs(c.vx)<.12&&av<.3){c.vx*=.8}
  // --- çok yavaşken tekerlek izini takip et
  const lo=(1-clamp((av-.8)/2.2,0,1))*(1-clamp(c.spin*2.5,0,1));if(lo>0){const rk=c.vx*Math.tan(c.d)/T.L,q=1-Math.exp(-dt*26*lo);c.r=lerp(c.r,rk,q);c.vy=lerp(c.vy,rk*T.b,q)}
  const q=1-Math.exp(-dt*13);c.ax=lerp(c.ax,ax,q);c.ay=lerp(c.ay,ay,q);c.load=g;
  if(c.dr>.05){const z=c.dr*(.14+Math.abs(c.bt)*.75);c.sl[2]=Math.max(c.sl[2],z);c.sl[3]=Math.max(c.sl[3],z);if(g)c.spin=Math.max(c.spin,z*1.1);const wr=v/R*(1+(g?.30:.02)*c.dr);w[2]=lerp(w[2],wr,.25*c.dr);w[3]=lerp(w[3],wr,.25*c.dr)}
  c.h+=c.r*dt;const s=Math.sin(c.h),k=Math.cos(c.h);c.x+=(s*c.vx+k*c.vy)*dt;c.z+=(k*c.vx-s*c.vy)*dt}

/* Süspansiyon: her arabanın gövdesi kendi yay sıklığı ve amortisörüyle çalışır.
   [yay sıklığı Hz, sönüm oranı, yatma °/g, dalma °/g]. Konforlu binek 1-1,3 Hz ve 0,25-0,35 sönüm; sert spor 1,6-1,9 Hz ve 0,4-0,45; yarış 2,8 Hz üstü ve 0,65-0,70 */
const SUS={rs5:[1.65,.43,2.7,1.2],rs7:[1.45,.40,3.0,1.3],a8:[1.12,.32,4.0,1.7],e92:[1.70,.42,2.7,1.2],g80:[1.80,.44,2.5,1.1],e36:[1.55,.38,3.2,1.5],stw:[2.8,.67,1.4,.6],gtr:[3.0,.68,1.3,.55],mus65:[1.25,.25,5.0,2.2],mustang65:[1.15,.24,5.4,2.4],raptor:[1.15,.33,5.4,2.3],ltd:[1.0,.22,6.4,2.8],
 bri:[1.25,.32,5.2,2.0],g63:[1.35,.35,4.8,1.9],a45:[1.70,.42,2.8,1.3],e190:[1.48,.37,3.2,1.5],e50:[1.28,.34,3.8,1.6],may:[1.08,.31,4.1,1.8],v6:[1.50,.40,2.4,1.0],eqc:[1.30,.34,3.6,1.5],sl:[1.20,.26,4.6,2.0],gt3:[3.2,.69,1.1,.5],w13:[4.6,.70,.45,.25],cos:[1.80,.42,2.8,1.4],uno:[1.45,.30,4.2,2.0],spi:[1.30,.27,4.2,1.9],f500:[1.40,.26,4.8,2.2],p301:[1.30,.30,4.6,1.9],dogan:[1.55,.28,4.0,1.9],sti:[1.75,.42,2.8,1.3],transit:[1.25,.30,5.6,2.3]};
/* asfaltın kendi dalgası: gerçek otoyol gibi uzun dalgalar birkaç milimetre, kısalar onda biri. [dalga boyu m, yükseklik mm] */
const DAL=[[2.3,.22],[3.7,.42],[6.1,.75],[9.7,1.25],[15.7,1.4],[27.1,1.8]];
const yuzey=(s,f)=>{let y=0;for(let i=0;i<6;i++)y+=DAL[i][1]*Math.sin(s*6.2832/DAL[i][0]+f*(i+1)*1.7+i*2.1);return y*.001};
const DR=Math.PI/180,HAF=.66;      // gerçek değerlerin üçte ikisi: hissedilir ama sallamaz
export function spring(c,T,dt,rough=0){
  const [f0,z0,ry,rd]=T.sus||[1.35,.36,3.6,1.5],w0=f0*6.2832*Math.sqrt(T.stiff||1),v=Math.abs(c.vx),L=T.L||2.6,sf=(T.soft||1)/(T.sway||1),n=Math.max(1,Math.ceil(dt/.0045)),h=dt/n,f=1-Math.exp(-dt*11);
  c.axs=lerp(c.axs||0,c.ax,f);c.ays=lerp(c.ays||0,c.ay,f);const gx=clamp(c.axs/G,-1.3,1.3),gy=clamp(c.ays/G,-1.5,1.5);
  const tp=-gx*rd*DR*HAF*sf,tr=gy*ry*DR*HAF*sf/Math.max(.8,T.stiff||1),ka=Math.min(1,v/6)*(1+rough*5.5);
  const wy=w0,wp=w0*1.08,wq=w0*1.22,zy=z0,zp=z0*1.10,zq=Math.min(.75,z0*1.20);
  if(rough){c.yv+=(Math.random()-.5)*rough*.13;c.pv+=(Math.random()-.5)*rough*.030;c.qv+=(Math.random()-.5)*rough*.030}
  let s=c.sy||0;for(let i=0;i<n;i++){s+=v*h;const a=yuzey(s+L,0)*ka,b=yuzey(s,0)*ka,d=(yuzey(s+L*.5,.9)-yuzey(s+L*.5,2.3))*.30*ka,ry_=(a+b)/2,rp=(b-a)/L,rq=d/1.5,k=1/h;
    const vy=c.r0y===undefined?0:(ry_-c.r0y)*k,vp=c.r0p===undefined?0:(rp-c.r0p)*k,vq=c.r0q===undefined?0:(rq-c.r0q)*k;c.r0y=ry_;c.r0p=rp;c.r0q=rq;
    c.yv+=(wy*wy*(ry_-c.y)+2*zy*wy*(vy-c.yv))*h;c.y+=c.yv*h;c.pv+=(wp*wp*(tp+rp-c.p)+2*zp*wp*(vp-c.pv))*h;c.p+=c.pv*h;c.qv+=(wq*wq*(tr+rq-c.q)+2*zq*wq*(vq-c.qv))*h;c.q+=c.qv*h}
  c.sy=s%5e4;c.y=clamp(c.y,-.06,.045);if(Math.abs(c.p)>.055){c.p=Math.sign(c.p)*.055;c.pv*=-.2}if(Math.abs(c.q)>.085){c.q=Math.sign(c.q)*.085;c.qv*=-.2}}

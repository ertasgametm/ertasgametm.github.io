// Oyun akışı: menüler, garaj, kontroller, kamera, yarış
import {THREE,HW,WALL,LAMP,$,view,clamp,lerp,smooth,scene,cam,LEN,N,DS,P,T,K,wrap,at,TUN,inTun,U,lamps,startLights,lampL,city,garage,GAR,rain,spray,sparks,comp,lens,Q,TIER,size,mirror,gol,golge} from './world.js';
import {bloom,gece,ground,yerY,kup} from './world.js';
import * as OW from './open.js';
import * as IC from './interior.js';
import * as ISK from './isik.js';
import {surucuGun,surucu,suYukle} from './surucu.js';
import * as HY from './hayat.js';
import * as KY from './kar.js';
import {garajIsik,garajLamba} from './garaj.js';
import {MZ,SG,yuru,keyif,sigara,kapat,disGoz,duman} from './keyif.js';
import {MODELS,RENK,TABS,secenek,stock,makeCar,EMEK,trafficMesh} from './cars.js';
import {egim,rakimBagla} from './engebe.js';
import {tune,newState,step,spring,G} from './physics.js';
import * as snd from './audio.js';
import {onden} from './yukle.js';
import {ISI,CMA} from './cars.js';
import {PC,kur as pcKur} from './pc.js';
import * as RD from './radyo.js';
import {radyoYaz} from './gosterge.js';
import {HT,DAG,GERI,haritaDegis,haritaNo,HNO} from './harita.js';

/* ---------- Kayıtlı bilgiler ---------- */
const load=(k,d)=>{try{return Object.assign(d,JSON.parse(localStorage.getItem(k)||'{}'))}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const eski=load('yh2-ayar',{kon:0,has:1});
const set=load('dc-ayar',{kon:eski.kon,has:eski.has,yrd:1,vit:0,oto:0,kam:0,sar:1,hiz:1,kal:0,mot:2,efe:2,ick:0,dhas:2,s7:0});set.ick??=0;if(!set.s7)Object.assign(set,{s7:1,yrd:1,vit:0,kam:0,hiz:1,sar:1,dhas:2});
const own=load('dc-garaj2',{cur:0,c:{}}),rs=load('dc-yaris',{yer:0,saat:0,trf:1,mod:0,tur:1,zor:1,rak:3,hava:1,omod:0,mes:1,mev:0,akis:0,bas:1,hv:0,sis:0,ruz:0,sog:1}),rec=load('yh2-rekor',{});
if(!own.pd){own.pd=1;for(const k in own.c){const q=own.c[k];if(q.plaka&&(q.plaka.length<3||q.plaka==='06 EG 101'))delete q.plaka}} // eski sürüm plakanın yalnız ilk harfini saklıyordu
if(GERI){Object.assign(rs,GERI.rs);Object.assign(own,GERI.own)}
const cfg=i=>{const k=MODELS[i].id;return own.c[k]=Object.assign(stock(i),own.c[k]||{},{m:i})};
own.cur=clamp(own.cur|0,0,MODELS.length-1);

/* ---------- Durum ---------- */
const angd=a=>Math.atan2(Math.sin(a),Math.cos(a)),o={};
const me={car:makeCar(),name:'Sen',me:true,...newState()};let TT=null;
const NAMES=['Baran','Deniz','Kerem','Selin','Mert'],ai=NAMES.map((name,i)=>({name,car:makeCar(true),i,off:0,...newState()}));let all=[me];
let geri=0,yS0=120,yol={kr:0,re:0,yh:0,L:0,d:1};                 // vites kolu, yarış başlangıcı, yol bilgisi
const inp={l:0,r:0,g:0,b:0,hb:0,up:0,dn:0,wh:0,steer:0};
let op=false;                                        // açık dünya mı?
let scr='home',mode='menu',paused=false,tm=0,race=0,shake=0,vC=[],aT=null,drift=0,driftT=0,driftCh=0,wet=true,setFrom='home';
const orb={a:.8,h:.0,r:6.2,ta:.8,auto:true};

/* ---------- Ekranlar ---------- */
const S=['home','setup','set','gar','hud','pau','end'];
function show(n){scr=n;for(const i of S)$(i).hidden=i!==n&&!(i==='hud'&&(n==='pau'));if(n==='home'||n==='gar'||n==='setup')toGarage();if(n==='home'){evAraba();orb.auto=true;$('hyimg').src=onzR();[$('hyad').textContent,$('hyal').textContent]=onzY()}
  if(n==='gar'){tab=-1;grp=0;drawGar();orb.auto=true}if(n==='setup')setupRows();if(n==='set')ayarCiz();for(const e of document.querySelectorAll('.sy'))e.scrollTop=0}
const duz=()=>{me.car.gy=me.car.gp=me.car.gq=0;me.gy=me.gp=me.gq=0;me.hava=0;me.surf=1};
function toGarage(){duz();if(MZ.ac)kapat();SG.f=0;bekle=0;bekle0++;$('load').hidden=true;if(mode!=='menu'){mode='menu';paused=false}city.visible=OW.acik.visible=false;garage.visible=true;ground.visible=true;op=false;U.kar.value.set(0,0,0,0);U.kupK.value=0;gece();garajIsik();isikAc(1);me.car.ic(false);IC.kirp(me.car,false);IC.camSifirla(0);camS.inn=undefined;if(IC.inside())IC.inside().visible=false;for(const a of ai)a.car.g.visible=false;Object.assign(me,newState());me.car.apply(cfg(own.cur));TT=tune(MODELS[own.cur],cfg(own.cur));place();U.wetK.value=.25;U.ringK.value=0;rain.m.uniforms.amt.value=0}
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const press=(b,v)=>b.setAttribute('aria-pressed',v);

const OY=()=>rs.yer!==1,YR=()=>OY()?rs.omod===1:rs.mod===0;
/* ---------- Yol seçme: solda seçilenin resmi, sağda resimli kartlar ---------- */
const MEVS=['Yaz','Kış','Sonbahar'],SAATS=['Gündüz','Akşam','Gece'],HAVS=()=>rs.mev===1?['Güneşli','Kapalı','Sisli','Kar yağışlı','Yoğun kar','Tipi']:['Güneşli','Kapalı','Sisli','Yağmurlu','Sağanak','Fırtına'];
const YOLS=[[3,'Dağ yolu','Dar, virajlı; bir yanı kaya, bir yanı vadi'],[0,'Otoyol','Geniş, hızlı; köprü ve göl'],[2,'Digor yolu','D070, gerçek arazi ve rakım'],[1,'Gece pisti','Işıklı yarış pisti']].filter(q=>q[0]!==2||!window.SURUM?.acik);
const onzF=(y=rs.yer,m=rs.mev,sa=rs.saat,h=rs.hv)=>y===1?`m/o_p${rs.hava===0?1:0}.webp`:`m/o_${y}${m}${sa}${[0,1,2,3,3,4][h|0]}.webp`,onzR=()=>onzF();
const onzY=()=>{const y=YOLS.find(q=>q[0]===rs.yer)||YOLS[1];return[y[1],rs.yer===1?(rs.hava===0?'Gece, yağmurlu':'Gece, kuru'):`${MEVS[rs.mev]}, ${SAATS[rs.saat].toLocaleLowerCase('tr')}, ${HAVS()[rs.hv|0].toLocaleLowerCase('tr')}`]};
let sSek=0;const SEK=()=>rs.yer===1?['Yol','Sürüş']:['Yol','Mevsim ve hava','Sürüş'];
function setupRows(){if(!YOLS.some(q=>q[0]===rs.yer))rs.yer=0;const L=SEK();if(sSek>=L.length)sSek=0;const ad=L[sSek],B=$('setupB'),K=[],kay=()=>{save('dc-yaris',rs);setupRows()};
  $('ssek').replaceChildren(...L.map((t,i)=>{const b=el('button',{textContent:t,onclick(){sSek=i;setupRows();B.scrollTop=0}});press(b,i===sSek);return b}));
  {const[a,b]=onzY();$('onzi').src=onzR();$('onzt').replaceChildren(el('b',{textContent:a}),b,el('br'),YR()?'Yarış':'Serbest sürüş')}
  const bas=(t,a)=>K.push(el('div',{className:'bas'},t,...(a?[el('small',{textContent:a})]:[]))),
   krt=(k,V,c='')=>K.push(el('div',{className:'krt '+c},...V.map(([v,t,a,im])=>{const b=el('button',{onclick(){rs[k]=v;kay()}},el('img',{src:im,alt:'',loading:'lazy'}),el('span',{textContent:t},));if(a)b.lastChild.append(el('small',{textContent:a}));press(b,rs[k]===v);return b}))),
   chp=(k,V)=>K.push(el('div',{className:'chp'},...V.map((t,i)=>{const b=el('button',{textContent:t,onclick(){rs[k]=i;kay()}});press(b,rs[k]===i);return b})));
  if(ad==='Yol'){krt('yer',YOLS.map(([v,t,a])=>[v,t,a,onzF(v)]));if(rs.yer===0||rs.yer===2){bas('Nereden başlasın?');chp('bas',rs.yer===2?['Ana yol','Digor’un içi']:['Otoyol','Göl kenarı'])}}
  else if(ad==='Mevsim ve hava'){bas('Mevsim');krt('mev',MEVS.map((t,i)=>[i,t,'',onzF(rs.yer,i)]),'uc');bas('Saat');krt('saat',SAATS.map((t,i)=>[i,t,'',onzF(rs.yer,rs.mev,i)]),'uc');bas('Hava');krt('hv',HAVS().map((t,i)=>[i,t,'',onzF(rs.yer,rs.mev,rs.saat,i)]),'alti');
   bas('Sis');chp('sis',['Havaya göre','Yok','Puslu','Sisli','Çok yoğun']);bas('Rüzgâr');chp('ruz',['Havaya göre','Sakin','Esintili','Sert','Fırtına']);if(rs.mev===1){bas('Soğuk','Soğudukça yol buzlanır');chp('sog',['-2°','-8°','-15°','-25°'])}bas('Zaman','Sen sürerken güneş batsın mı?');chp('akis',['Dursun','Aksın'])}
  else{const o=OY();bas('Nasıl sürmek istersin?');chp(o?'omod':'mod',o?['Serbest sürüş','Yarış']:['Yarış','Serbest sürüş']);if(o){bas('Trafik');chp('trf',['Yok','Az','Normal','Yoğun'])}else{bas('Zemin');chp('hava',['Yağmurlu','Kuru'])}
   if(YR()){bas(o?'Yarış mesafesi':'Tur sayısı');o?chp('mes',['3 km','6 km','9 km']):chp('tur',['1','3','5']);bas('Rakipler');chp('zor',['Kolay','Orta','Zor']);bas('Rakip sayısı');chp('rak',['2','3','4','5'])}}
  B.replaceChildren(...K)}
const evAraba=()=>{const m=MODELS[own.cur];$('hcar').textContent=m.ad;$('htip').textContent=m.tip};
/* ---------- Ayarlar: solda bölümler, sağda o bölümün ayarları ---------- */
const svg=d=>{const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox','0 0 32 32');e.innerHTML=d;return e};
const AYAR=[['kon','Direksiyon','Telefonda nasıl döneceğin. Bilgisayarda yön tuşları her zaman çalışır.',['Ok tuşları','Ekran direksiyonu']],['dhas','Direksiyon hassasiyeti','1 yavaş ve az, 5 çabuk ve çok döner.',['1','2','3','4','5']],['yrd','Sürüş yardımı','Kapalıyken araba kayarsa sen toparlarsın. Tam, şeritte kalmana da yardım eder.',['Kapalı','Normal','Tam']],['vit','Vites','Otomatikte vitesleri araba atar.',['Otomatik','Elle']],['oto','Otomatik gaz','Gaza basmadan gider.',['Kapalı','Açık']],['kam','Kamera','Sürerken Kamera tuşuyla da değişir. İçeride yana kaydırınca yana bakarsın, dışarıda kamera serbest döner.',['Yakın','Uzak','Kaput','İçeriden']],['sar','Kamera sarsıntısı','',['Yok','Normal','Güçlü']],['hiz','Hız bulanıklığı','',['Yok','Normal','Güçlü']],['kal','Görüntü kalitesi','Otomatik: telefon zorlanırsa kendisi düşürür.',['Otomatik','Düşük','Orta','Yüksek']],['mot','Motor sesi','',['Kapalı','Kısık','Normal']],['efe','Diğer sesler','Yağmur, lastik, korna, çarpma.',['Kapalı','Kısık','Normal']],['ic2','İç mekân','Gerçek: attığın modelin kendi içi. Çizim: benim yaptığım.',['Gerçek','Çizim']],['tvn','Tavan lambası','Gece içeriyi aydınlatır.',['Kapalı','Loş','Açık']],['sus','Süsler','Aynadaki boncuk; Tofaş’ta tespih, kilim ve kokular.',['Yok','Var']],['sgk','Sigara içerken kol','Cam açıksa sol kolunu dışarı sarkıtır. Vites atarken ve direksiyonu kırınca elini geri getirir.',['Direksiyonda','Camdan dışarı']]];
const AKAT=[['Sürüş',['pcd','kon','dhas','yrd','vit','oto'],'<path d="M16 4a12 12 0 1 0 .1 0M16 13a3 3 0 1 0 .1 0M4.500 14h8M19.500 14h8M16 19v8.500"/>'],['Kamera',['kam','sar','hiz'],'<path d="M4 10h5l2.500-3.500h9L23 10h5v15H4zM16 12.500a4.500 4.500 0 1 0 .1 0"/>'],['Görüntü',['kal'],'<path d="M4 6h24v16H4zM11 27h10M16 22v5"/>'],['Ses ve radyo',['mot','efe'],'<path d="M5 12h5l7-6v20l-7-6H5zM21.500 11.500c2.500 2.500 2.500 6.500 0 9M25 8c4.500 4.500 4.500 11.500 0 16"/>'],['Araba içi',['ic2','tvn','sus','sgk'],'<path d="M9 5h6l2 12h7l2 10H10zM6 27h22"/>'],['Hakkında',[],'<path d="M16 4a12 12 0 1 0 .1 0M16 14.500v8M16 9.500v.2"/>']];let aKat=0;
function ayarCiz(){$('setK').replaceChildren(...AKAT.map(([t,,d],i)=>{const b=el('button',{onclick(){aKat=i;ayarCiz();$('setB').scrollTop=0}},svg(d),t);press(b,i===aKat);return b}));const[ad,K]=AKAT[aKat],B=$('setB');rows(B,K.map(k=>AYAR.find(q=>q[0]===k)).filter(Boolean),set,'dc-ayar',applySet);const sat=(t,a,...k)=>B.append(el('div',{className:'row'},el('span',{},t,el('small',{textContent:a})),el('div',{className:'seg'},...k)));
  if(ad==='Sürüş'&&PC)sat('Direksiyon seti','Direksiyon ve pedal bağladıysan bir kere tanıt.',el('button',{textContent:'Tanıt',onclick:()=>BP.dset()}),el('button',{textContent:'Tuş listesi',onclick:()=>BP.liste()}));
  if(ad==='Ses ve radyo')sat('Radyo','Sanatçı listeleri ve kendi şarkıların.',el('button',{textContent:'Radyoyu aç',onclick:()=>radAc(1)}));
  if(ad==='Hakkında'){const s=el('span',{textContent:'Emeği geçenler'});s.append(...EMEK.map(([a,y,l,u])=>el('small',{},`${a}: ${y}, `,el('a',{href:u,target:'_blank',rel:'noopener',textContent:'Sketchfab',style:'color:#fff'}),`, ${l}`)),el('small',{textContent:'El modeli: WebXR Input Profiles (MIT). Gökyüzü, zemin ve ağaçlar: Poly Haven (CC0). Motor, lastik ve yol sesleri: Freesound kayıtlarından düzenlendi (CC0).'}),...(window.SURUM?.acik?[]:[el('small',{textContent:'Digor: yollar ve binalar © OpenStreetMap katkıcıları, Overture Maps (ODbL); rakım Mapzen / AWS Terrain Tiles.'})]),el('small',{textContent:window.SURUM?.acik?'Modeller küçültüldü ve parçalara ayrıldı. Oyun ücretsizdir, ticari değildir; araba markalarıyla bir bağı yoktur.':'Modeller küçültüldü ve parçalara ayrıldı. Diğer modellerin yapımcısı dosyada yazmıyor; bu sürüm kişisel kullanım içindir.'}));B.append(el('div',{className:'row'},s))}}
function rows(box,def,obj,key,fn){box.replaceChildren(...def.map(([k,ad,ac,v])=>{const seg=el('div',{className:'seg'});if(typeof v==='function')v=v();v.forEach((t,i)=>{const b=el('button',{textContent:t,onclick(){obj[k]=i;save(key,obj);[...seg.children].forEach((x,j)=>press(x,j===i));fn?.()}});press(b,obj[k]===i);seg.append(b)});const s=el('span',{textContent:ad});if(ac)s.append(el('small',{textContent:ac}));return el('div',{className:'row'},s,seg)}))}
set.sus??=1;set.tvn??=1;set.sgk??=1;function applySet(){IC.setTavan(set.tvn);IC.setAynaMod(OW.aynaMod);IC.setKendi(set.ic2||0);IC.setSus(set.sus);snd.setVol([0,.45,1][set.mot],[0,.45,1][set.efe]);if(set.kal){Q.tier=(PC?[,4,3,1,0]:[,4,2,0,0])[set.kal]}{const y=PC&&set.kal===4?1.25:1;if(set.kal||Q.ss!==y){Q.ss=y;size()}}const w=set.kon===1;$('kl').hidden=$('kr').hidden=w;$('whl').classList.toggle('el',w);const dr=!!me.car.S?.drift;$('hbr').classList.toggle('drf',dr);$('hbr').setAttribute('aria-label',dr?'Drift':'El freni');$('vup').hidden=$('vdn').hidden=!set.vit;if(me.car.cfg)TT=tune(me.car.S,me.car.cfg,wet)}

if(PC){AYAR[0]=['pcd','Direksiyon kontrolü','Oyun kolu bağlıysa kendiliğinden çalışır. Farede sol tuş gaz, sağ tuş fren.',['Klavye','Fare']];const k=AYAR.find(a=>a[0]==='kal');k[2]='Otomatik: bilgisayar zorlanırsa kendisi düşürür. Çok yüksek güçlü ekran kartı ister.';k[3]=['Otomatik','Düşük','Orta','Yüksek','Çok yüksek'];set.pcd??=0}
/* ---------- Garaj menüsü ---------- */
let mrk='';const mrkO=m=>m.ad.includes('Maybach')?'Mercedes':m.ad.split(/[ -]/)[0],MARK=()=>{const S={};for(const m of MODELS)S[mrkO(m)]=(S[mrkO(m)]||0)+1;return['',...Object.keys(S).filter(k=>S[k]>1)]};
let tab=-1,grp=0;
const GIK={Boya:'<path d="M6 5h17v7H6zM23 8h4v7H16v5M14 20h4v8h-4z"/>',Jant:'<path d="M16 4a12 12 0 1 0 .1 0M16 13a3 3 0 1 0 .1 0M16 7v6M16 19v6M7.500 13l5.500 2M19 17l5.500 2M24.500 13 19 15M13 17l-5.500 2"/>',Duruş:'<path d="M16 4v24M10 10l6-6 6 6M10 22l6 6 6-6"/>',Işık:'<path d="M17 8c7 0 11 4 11 8s-4 8-11 8c-3-4-3-12 0-16zM12 10H4M11 16H3M12 22H4"/>',Güç:'<path d="M18 3 7 18h8l-1 11 11-15h-8z"/>',Kabin:'<path d="M16 4a12 12 0 1 0 .1 0M16 13a3 3 0 1 0 .1 0M4.500 14h8M19.500 14h8M16 19v8.500"/>',Plaka:'<path d="M3 10h26v12H3zM8 14v4M13 14v4M18 14h6v4h-6z"/>'};
const FOC={Boya:[.85,6.0,0],Jant:[1.25,4.4,-.12],Duruş:[1.5,5.4,0],Işık:[.55,5.2,0],Güç:[.9,5.6,0],Plaka:[Math.PI,4.6,0]};
const KF={onKit:.45,yanKit:1.45,genis:1.1,kaput:.35,spoyler:2.6,difuzor:2.85,tavan:1.2,egzoz:2.8,yuk:1.5,neon:1.2,far:.4,farYok:.4,ekfar:.4,cam:1.3,no:1.5};
function drawGar(){const c=cfg(own.cur),m=MODELS[own.cur];$('gname').replaceChildren(m.ad,el('small',{textContent:m.tip}));
  const TB=secenek(own.cur);if(tab>=TB.length)tab=0;const gec=(i)=>{tab=i;grp=0;drawGar();const f=i>=0&&FOC[TB[i][0]];if(f){orb.auto=false;orb.ta=f[0];orb.r=f[1]}else{orb.auto=true;orb.r=6.2}};
  $('gmod').replaceChildren(...['Araba seç','Modifiye et'].map((t,i)=>{const b=el('button',{textContent:t,onclick(){gec(i?0:-1)}});press(b,i===(tab<0?0:1));return b}));$('gtab').hidden=tab<0;
  $('gtab').replaceChildren(...TB.map(([t],i)=>{const b=el('button',{onclick(){gec(i)}},svg(GIK[t]||''),t);press(b,i===tab);return b}));
  $('gp').hidden=$('gn').hidden=tab!==-1;
  if(tab<0){$('ggrp').replaceChildren(el('b',{className:'et',textContent:MODELS.length+' araba'}),...MARK().map(k=>{const b=el('button',{textContent:k||'Hepsi',onclick(){mrk=k;drawGar();$('gval').scrollLeft=0}});press(b,mrk===k);return b}));
    $('gval').replaceChildren(...MODELS.map((q,i)=>{if(mrk&&mrkO(q)!==mrk)return null;const b=el('button',{onclick(){pickCar(i)}},q.ad,el('small',{textContent:q.tip+(q.drift?', drift yapar':'')}));press(b,i===own.cur);return b}).filter(Boolean))}
  else{const gs=TB[tab][1];$('ggrp').replaceChildren(...gs.map((g,i)=>{const b=el('button',{textContent:g[1],onclick(){grp=i;drawGar();if(KF[g[0]]!==undefined){orb.auto=false;orb.ta=KF[g[0]]}}});press(b,i===grp);return b}),el('button',{textContent:'Fabrika hâline döndür',style:'margin-left:auto',onclick(){own.c[MODELS[own.cur].id]=stock(own.cur);put()}}));
    const[k,,v]=gs[grp];
    if(v==='renk')$('gval').replaceChildren(...RENK.map((r,i)=>{const b=el('button',{className:'sw',ariaLabel:r[0],onclick(){cfg(own.cur)[k]=i;put()}});b.style.background='#'+new THREE.Color(r[1]).lerp(new THREE.Color(0xffffff),.05).getHexString();press(b,c[k]===i);return b}));
    else if(v==='yazi'){const f=el('input',{id:'plk',value:c.plaka,maxLength:11,ariaLabel:'Plaka yazısı',autocomplete:'off',spellcheck:false,enterKeyHint:'done'});f.setAttribute('autocorrect','off');f.setAttribute('autocapitalize','characters');f.oninput=()=>{cfg(own.cur).plaka=f.value.toLocaleUpperCase('tr').replace(/\s+/g,' ').trim()||stock(own.cur).plaka;put(true)};f.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();f.blur()}};f.onblur=()=>{f.value=cfg(own.cur).plaka;scrollTo(0,0)};$('gval').replaceChildren(f)}
    else $('gval').replaceChildren(...v.map((t,i)=>{const b=el('button',{textContent:t,onclick(){cfg(own.cur)[k]=i;put()}});press(b,c[k]===i);return b}))}
  const q=tune(m,c,true),a=Math.min(q.P*.8/q.m/14,q.mu*G*.9),bars=[['Son hız',(q.top-40)/56],['Hızlanma',(a-2.5)/7],['Yol tutuş',(q.mu-.62)/.44],['Fren',(q.brake*q.mu-.62)/.74]];
  $('gst').replaceChildren(...bars.map(([t,x])=>{const b=el('b');b.style.width=clamp(x,.06,1)*100+'%';return el('div',{},t,el('i',{},b))}),el('p',{textContent:`${Math.round(q.P/735.5)} beygir, ${m.kg} kg, ${{f:'önden çekiş',r:'arkadan itiş',a:'dört çeker'}[m.drive]}${m.drift?'. Drift yapabilir':''}`}));
  const vis=(b,s)=>{const x=b.offsetLeft-12;if(x<s.scrollLeft||x+b.offsetWidth>s.scrollLeft+s.clientWidth)s.scrollLeft=x};for(const s of[$('gval'),$('ggrp')]){const b=s.querySelector('[aria-pressed=true]');if(b)vis(b,s)}}
function put(quiet){save('dc-garaj2',own);me.car.apply(cfg(own.cur));place();if(!quiet){const a=$('gval').scrollLeft,b=$('ggrp').scrollLeft;drawGar();$('gval').scrollLeft=a;$('ggrp').scrollLeft=b}}
let sT=0;function pickCar(i){CAM.v=[0,0];CAM.t=[0,0];CMA.v.value.set(0,0);clearTimeout(sT);sT=setTimeout(sirala,900);own.cur=(i+MODELS.length)%MODELS.length;save('dc-garaj2',own);me.car.apply(cfg(own.cur));snd.engine(MODELS[own.cur]);me.y=.05;me.pv=.5;place();drawGar();if(!me.car.m){const w=me.car,S=w.S,e=el('i',{textContent:'  · Yükleniyor',style:'font-style:normal;color:#fff'});$('gname').querySelector('small')?.append(e);w.hazir.finally(()=>{e.remove()})}}
$('gp').onclick=()=>pickCar(own.cur-1);$('gn').onclick=()=>pickCar(own.cur+1);$('hgp').onclick=()=>{pickCar(own.cur-1);evAraba()};$('hgn').onclick=()=>{pickCar(own.cur+1);evAraba()};

/* ---------- Yarış hazırlığı ---------- */
function prepAI(){const pool=MODELS.map((m,i)=>i).filter(i=>(i!==own.cur||window.SURUM?.acik)&&!MODELS[i].ozel&&!['ltd','raptor'].includes(MODELS[i].id)).sort(()=>Math.random()-.5);
  ai.forEach((a,i)=>{const on=YR()&&i<rs.rak+2;a.on=on;a.car.g.visible=on;if(!on)return;const c=stock(pool[i%pool.length]);c.renk=[3,6,4,10,0,5,12,17][(i*3+Math.floor(Math.random()*3))%8];c.yuk=1;a.car.apply(c)})}
const isikAc=v=>{for(const l of lampL)l.visible=!!v;if(v)IC.cabL.visible=false};
function begin(){MZ.ac=0;SG.f=0;snd.start();if(OY()){if(haritaNo(rs.yer)!==HNO)return haritaDegis({rs,own});return beginOpen()}op=false;isikAc(1);duz();ground.visible=true;OW.acik.visible=false;gece();cam.far=900;all.length&&snd.engine(MODELS[own.cur]);wet=rs.hava===0;U.wetK.value=wet?1:0;U.ringK.value=wet?1:0;garage.visible=false;city.visible=true;me.car.apply(cfg(own.cur));TT=tune(me.car.S,me.car.cfg,wet);applySet();
  if(mode==='menu'||!ai.some(a=>a.on)||rs.mod)prepAI();all=[me,...ai.filter(a=>a.on)];
  // rakipler senin arabana göre ayarlanır: aynı lastik tutuşu, yakın güç
  const mu=TT.mu*G;vC=K.map(k=>{const a=mu*.72;return Math.min(TT.top,Math.sqrt(a/Math.max(Math.abs(k)-TT.df*.5/TT.m,1e-4)))});for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--)vC[i]=Math.min(vC[i],Math.sqrt(vC[(i+1)%N]**2+2*mu*.62*DS));
  aT={...TT,soft:TT.soft*1.1,stiff:1};const n=all.length;
  all.forEach((c,i)=>{const slot=c.me?n-1:i-1,s=-8-slot*8,l=slot%2?2.6:-2.6;at(s,o);const h=Math.atan2(o.tx,o.tz);Object.assign(c,newState(),{s,lat:l,h,x:o.x-o.tz*l,z:o.z+o.tx*l,done:0,spinA:0,spinR:0,brake:0,lv:0,off:(Math.random()-.5)*1.6,skill:[[.80,.86,.93],[.77,.83,.90],[.74,.80,.875],[.71,.77,.85],[.68,.75,.83]][c.i|0][rs.zor]});c.idx=((Math.round(s/DS)%N)+N)%N});
  startLights.forEach(m=>m.color.setRGB(.05,.004,.004));mode=rs.mod?'race':'count';tm=race=0;lit0=-1;lapN=1;lapT=0;paused=false;drift=driftCh=driftT=0;shake=0;for(const k in inp)inp[k]=0;Object.assign(camS,{h:me.h,hv:0,d:0,dv:0,yn:0,yy:0,oa:0,ob:0});$('msg').textContent='';$('drf').textContent='';geri=0;kol();skClear();place();show('hud');if(rs.mod)say('İyi sürüşler')}
let kis=false;const yrs=()=>rs.omod===1;let bekle=0,bekle0=0;
/* parlaklık/renk programları ve resimler ekran kartına önceden gönderilir; yoldayken takılma olmaz */
async function isindir(g){const R=comp.renderer,rt=R.getRenderTarget();try{const T=new Set();g.traverse(m=>{for(const q of[].concat(m.material||[]))for(const k of['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(q[k]?.image)T.add(q[k])});let i=0;for(const t of T){R.initTexture(t);if(++i%2===0)await new Promise(r=>setTimeout(r))}R.setRenderTarget(comp.renderTarget1);const p=R.compileAsync(g,cam,scene);R.setRenderTarget(rt);await p}catch{R.setRenderTarget(rt)}}
ISI.f=isindir;
/* yüklenme çubuğu */
const yukGun=(k,bas)=>{const b=$('yuk');if(!b)return;if(bas)b.style.transition='none';b.style.transform=`scaleX(${clamp(k,.02,1)})`;if(bas){b.offsetWidth;b.style.transition=''}$('yuz').textContent='%'+Math.round(clamp(k,0,1)*100)};
/* yüklenme ekranı açıkken etrafa bir tur bakılır: her yönün resmi ve programı ekran kartına gider, sonra kareler düzene girene kadar beklenir */
let isiY=0;const kareB=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(f);setTimeout(f,120)});
async function isinma(no){if(window.__deneme)return;const k0=set.kam;try{for(const km of k0===3?[0,3]:[3,k0]){set.kam=km;for(let i=0;i<9;i++){if(no!==bekle0)return;isiY=i/8*6.28319;await kareB();yukGun(.60+.30*((km===k0?9:0)+i)/18)}}}finally{set.kam=k0;isiY=0}
  const t0=performance.now();let o=t0,iyi=0;while(iyi<14&&performance.now()-t0<3500){await kareB();if(no!==bekle0)return;const t=performance.now(),d=t-o;o=t;iyi=d<Math.max(30,ft*1.35)?iyi+1:0;yukGun(.90+.10*Math.max(iyi/14,(t-t0)/3500))}yukGun(1)}
/* menüdeyken sıradaki dosyalar arka planda iner */
function sirala(){const id=i=>MODELS[(i+MODELS.length)%MODELS.length],c=id(own.cur),L=[c.f+'.bin','ses_diger.bin','agac3.bin','el2.bin'];for(const i of OW.TRF)L.push(MODELS[i].f+'_lo2.bin');if(!c.kd){L.push('k_'+c.id+'.bin');if(IC.KEN.has(c.id)&&!globalThis.SURUM?.acik)L.push('i_'+c.id+'.bin')}for(const i of OW.TRF)L.push(MODELS[i].f+'_lo.bin');for(let k=1;k<Math.min(MODELS.length,7);k++){const a=id(own.cur+(k%2?k+1>>1:-(k>>1)));L.push(a.f+'.bin')}if(!navigator.connection?.saveData)for(let k=7;k<MODELS.length;k++){const a=id(own.cur+(k%2?k+1>>1:-(k>>1)));L.push(a.f+'.bin')}onden(L)}
const IKK=[0,0,0,0,0,0,0,0],IKB=[1.15,3.4,3,3,2.6,5.2,7.5,2];function arabaIsik(c,gc){const k=c.car.ik;if(!k)return;for(let i=0;i<8;i++)IKK[i]=clamp(k[i]/IKB[i],0,1);if(gc>.5)IKK[7]*=.5;ISK.araba(c.car.S.id,c.car.S.hl,c.car.S.w,c.x,(c.gy||0)+(c.car.lift||0),c.z,c.h,IKK,c.car.fr||[1,1,1],gc,cam.position,1)}
/* seçilen havanın ayarları */
const hv={i:0,yag:0,ruz:0,sis:0,sog:1,mev:0,fl:0,ft:3};
function havaKur(){const i=rs.hv|0,k=rs.mev===1;Object.assign(hv,{i,mev:rs.mev|0,yag:[0,0,0,.42,.80,1][i],ruz:rs.ruz?[0,.03,.30,.65,1][rs.ruz]:[.08,.18,.05,.20,k?.35:.45,1][i],sis:rs.sis|0,sog:k?rs.sog|0:0,fl:0,ft:3})}
function beginOpen(){op=true;havaKur();isikAc(0);const no=++bekle0;bekle=1;$('load').hidden=false;kis=op&&rs.mev===1;wet=hv.yag>0&&!kis;U.wetK.value=wet?1:0;U.ringK.value=wet?1:0;garage.visible=city.visible=ground.visible=false;OW.acik.visible=true;const gk=OW.setTime(rs.saat,wet,kis?1:0,hv);KY.mevsim(kis);OW.karY.visible=kis&&hv.yag>0;OW.yapY.visible=hv.mev===2;OW.yapY.material.uniforms.amt.value=.35+.65*hv.ruz;OW.yapY.geometry.instanceCount=Math.round(90+520*hv.ruz);OW.karY.geometry.instanceCount=Math.round((Q.tier>2?3400:6200)*(.35+.65*hv.yag));HY.kuslar(!(kis||rs.saat===2));OW.karY.material.uniforms.amt.value=kis?.45+.55*hv.yag:0;skSet(kis);IC.camSifirla(kis&&(hv.yag>0||hv.sog>1),hv.yag>.5);U.kar.value.y=kis?(hv.yag>0?.62:.30):0;U.kar.value.w=0;cam.far=11000;me.car.apply(cfg(own.cur));snd.engine(MODELS[own.cur]);TT=tune(me.car.S,me.car.cfg,wet);applySet();const yr=rs.omod===1;if(yr)prepAI();else for(const a of ai){a.on=false;a.car.g.visible=false}all=[me,...ai.filter(a=>a.on)];OW.yarisci.length=0;for(const a of all){const q=a.car.g.userData.sh;if(q)q.position.y=kis&&!a.me?.11:.026}
  Object.assign(me,newState(),!yrs()&&rs.bas===1?OW.GOLB():OW.START,{gy:undefined,hv:0,gp:0,gq:0,hava:0,batik:0,surf:1,s:0,lat:0,done:0,spinA:0,spinR:0,brake:0,hi:undefined,side:0,km:0});yS0=yr?70:120;OW.resetTraffic([0,14,26,40][rs.trf],me);OW.takKoy(yr?yS0:null,yr?yS0+MES():null);
  aT={...TT,soft:TT.soft*1.1,stiff:1};if(kis)Object.assign(aT,{P:TT.P*.62,mu:TT.mu*.55,top:TT.top*.86});if(yr){const n=all.length,sk=[[.74,.80,.87],[.71,.77,.85],[.77,.84,.91],[.68,.74,.82],[.72,.79,.88]];all.forEach((c,i)=>{const sl=c.me?n-1:i-1,ln=OW.LN===1?0:OW.LN>4?1+sl%3:sl%2,s=-9-Math.floor(sl/3)*9-(sl%3)*1.6,l=OW.serit(ln);if(!c.me)Object.assign(c,newState(),{done:0,spinA:0,spinR:0,brake:0,lv:0,v:0,yar:1,S:c.car.S,skill:sk[c.i][rs.zor],lt:Math.random()*.4,ex:0,ez:0,eh:0,dead:0});Object.assign(c,OW.noktaAt(OW.mod(yS0+s),l),{s,lat:l,ln,abs:OW.mod(yS0+s)});if(!c.me)OW.yarisci.push(c)});me.hi=undefined;for(const q of OW.cars){const d=OW.ds(q.s,OW.mod(yS0));if(q.dir>0&&d>-120&&d<170)q.off=true}lit0=-1}
  mode=yr?'count':'race';geri=0;kol();tm=race=0;lapT=0;paused=false;drift=driftCh=driftT=0;mkP=0;mkN=0;mkT=0;shake=0;skClear();for(const k in inp)inp[k]=0;Object.assign(camS,{h:me.h,hv:0,d:0,dv:0,yn:0,yy:0,oa:0,ob:0,f0:0});$('msg').textContent='';$('drf').textContent='';place();show('hud');yukGun(0,1);{let n=0;const L=[gk,OW.trafikYukle(),OW.agac3,...all.map(a=>a.car.hazir),IC.onYukle(me.car.S.id,me.car.cfg).catch(()=>{}),snd.hazir?.()];for(const p of L)Promise.resolve(p).catch(()=>{}).then(()=>{if(no===bekle0)yukGun(.55*++n/L.length)});Promise.race([Promise.all(L).then(()=>isindir(OW.acik)),new Promise(r=>setTimeout(r,25000))]).then(()=>isinma(no)).then(()=>{if(no!==bekle0)return;for(let i=0;i<2;i++)draw(0,0);bekle=0;ft=16;cool=4;$('load').hidden=true;if(PC)BP?.ipucu();if(!yr)say(DAG?'Dağ yolu':HT?(rs.bas===1?'Digor':'Digor yolu'):rs.bas===1?'Seyir tepesi':'Yol senin')})}}
let mkP=0,mkN=0,mkT=0;                                  // makas: puan, üst üste sayısı, süre
function place(){for(const c of all)if(c.me||c.on)c.car.pose(c.x+(mode==='menu'&&c.me?GAR.x:0),c.z,c.h,c.p,c.q,c.y,c.d,c.spinA||0,c.brake,c.spinR||0)}
function locate(c){let bi=c.idx,bd=1e9;for(let k=-14;k<=14;k++){const i=(c.idx+k+N)%N,d=(P[i].x-c.x)**2+(P[i].z-c.z)**2;if(d<bd){bd=d;bi=i}}c.idx=bi;const t=T[bi],dx=c.x-P[bi].x,dz=c.z-P[bi].z;c.lat=-dx*t.z+dz*t.x;c.s+=dS(bi*DS+dx*t.x+dz*t.z-wrap(c.s))}
const dS=d=>((d+LEN*1.5)%LEN)-LEN/2;

/* ---------- Oyuncu ---------- */
let rough=0;const I={};
/* yolun gidişi: drift ve kamera bunu kullanır */
function yolBak(c){let s,h0,h1,L,lim;if(op){const q=OW.hLoc(c.x,c.z,{i:c.hi}),d=Math.sin(c.h)*q.tx+Math.cos(c.h)*q.tz<0?-1:1;c.lat=q.lat;c.s+=OW.ds(q.s,OW.mod(yS0+c.s));h0=Math.atan2(q.tx*d,q.tz*d);OW.hAt(q.s+d*14,o);h1=Math.atan2(o.tx*d,o.tz*d);yol.kr=angd(h1-h0)/14;OW.hAt(q.s+d*(30+Math.abs(c.vx)*.5),o);yol.yh=Math.atan2(o.tx*d,o.tz*d);L=q.lat*d;yol.d=d;yol.kn=DAG?clamp((L-2.7)*.12,0,.42)-clamp((.85-L)*.12,0,.42):clamp((L-15.5)*.075,0,.55)-clamp((7-L)*.075,0,.5)}
  else{at(c.s,o);h0=Math.atan2(o.tx,o.tz);at(c.s+10,o);yol.kr=angd(Math.atan2(o.tx,o.tz)-h0)/10;at(c.s+22+Math.abs(c.vx)*.4,o);yol.yh=Math.atan2(o.tx,o.tz);L=c.lat;yol.d=1;yol.kn=clamp((L-3.6)*.12,0,.5)-clamp((-3.6-L)*.12,0,.5)}
  const mv=c.vx>3?Math.atan2(Math.sin(c.h)*c.vx+Math.cos(c.h)*c.vy,Math.cos(c.h)*c.vx-Math.sin(c.h)*c.vy):c.h;yol.yd=1;yol.on=1;
  if(op&&Math.abs(c.lat)>OW.HRW+2.6){const q=OW.y2yon(c.x,c.z,c.h);yol.kn=0;if(q){yol.yd=.62;h0=q.h0;yol.kr=q.kr;yol.yh=q.yh;L=q.L;yol.kn=clamp((L-2.6)*.12,0,.4)-clamp((-2.6-L)*.12,0,.4)}else{yol.yd=yol.on=0;yol.kr=0;h0=mv;yol.yh=mv}}
  yol.h=h0;yol.L=L;yol.re=angd(mv-h0)}
/* Dört tekerleğin altındaki yer: araba yokuşa göre yatar, tümsekte havalanır, suya girer */
const YR_=[{},{},{},{}];let yerT=0,suT=0;
function zemin(c,dt){const S=c.car.S,s=Math.sin(c.h),k=Math.cos(c.h),H=[0,1,2,3].map(i=>{const lx=(i%2?-1:1)*S.wx,lz=i<2?S.fa:S.ra;const y=OW.yer(c.x+s*lz+k*lx,c.z+k*lz-s*lx,YR_[i]).y;return y+(kis&&!(YR_[i].su>.05)?YR_[i].tur===1?.03:.012:0)}),a=(H[0]+H[1]+H[2]+H[3])/4,tp=-Math.atan(((H[0]+H[1])-(H[2]+H[3]))/2/(S.fa-S.ra)),tq=Math.atan(((H[0]+H[2])-(H[1]+H[3]))/2/(S.wx*2));
  let cim=0,su=0;for(const q of YR_){if(q.tur===1)cim++;su=Math.max(su,q.su)}yerT=cim/4;suT=su;
  if(c.gy===undefined){c.gy=a;c.ga=a;c.hv=0;c.gp=tp;c.gq=tq}
  const va=clamp((a-c.ga)/Math.max(dt,1e-3),-14,14);c.ga=a;if(dt>0){c.hv-=9.81*dt;const y=c.gy+c.hv*dt;if(y<=a){const cr=va-c.hv;if(c.hava&&cr>2.2){c.yv-=Math.min(3,cr*.35);shake=Math.min(1.2,shake+cr*.07);snd.boom(cr*.8)}c.gy=a;c.hv=va;c.hava=0}else{c.gy=y;c.hava=y-a>.07?1:0}}
  const f=1-Math.exp(-dt*(c.hava?1.2:15));c.gp+=(tp-c.gp)*f;c.gq+=(tq-c.gq)*f;
  const kb=[.56,.50,.45,.38][hv.sog],k0=kis?kb+(.93-.04*hv.sog-kb)*([.92,.55,.45,.12][hv.i]||0):1,k1=kis?[.44,.40,.37,.33][hv.sog]:.62;c.surf=c.hava?.05:lerp(k0,k1,yerT);I.ex=c.hava?0:9.81*Math.sin(c.gp);I.ey=c.hava?0:-9.81*Math.sin(c.gq);I.yk=(kis?.35:0)+yerT*(kis?.9:.95)+Math.min(9,su*9);c.car.gy=c.gy;c.car.gp=c.gp;c.car.gq=c.gq;
  {const K=U.kar.value,v=Math.abs(c.vx);if(kis){K.y=Math.min(.95,K.y+dt*.004);K.w=Math.min(.25,K.w+v*yerT*dt*.0003)}else{K.y=0;K.w=clamp(K.w+(yerT>.2?v*yerT*dt*.0011:0)-(wet?dt*.012:0)-(su>.1?dt*.3:0),0,.95)}}
  if(su>.05&&Math.abs(c.vx)>1&&dt>0)for(const[i,q]of YR_.entries())if(q.su>.03&&Math.random()<dt*70){const lx=(i%2?-1:1)*S.wx,lz=i<2?S.fa:S.ra,v=Math.abs(c.vx);spray.emit(c.x+s*lz+k*lx,q.su,c.z+k*lz-s*lx,s*c.vx*.3+k*lx*v*.18,1.2+v*.16*Math.random(),k*c.vx*.3-s*lx*v*.18,.7,.35,1.9,.30,HL_[0]*1.25,HL_[1]*1.25,HL_[2]*1.25,6)}
  if(su>.75){c.batik=(c.batik||0)+dt;if(c.batik>1.3)kurtar('Suya girdin')}else c.batik=0;
  if(c.x<OW.SINIR[0]||c.x>OW.SINIR[1]||c.z<OW.SINIR[2]||c.z>OW.SINIR[3])kurtar('Haritanın sonu')}
const HL_=[1,1,1];                                        // havanın o anki ışığı: toz, kar ve su damlaları buna göre renklenir
function kurtar(t){const c=me;Object.assign(c,newState(),OW.rescuePos(c),{gy:undefined,batik:0});c.hi=undefined;inp.steer=0;geri=0;kol();Object.assign(camS,{h:c.h,hv:0});say(t,1.6)}
const WA=1.65;                                          // ekrandaki direksiyonun tam kırış açısı (95°)
const HZ=[.55,.78,1,1.3,1.7],SN=[.72,.86,1,1.1,1.2];
function stepMe(dt){const c=me;yolBak(c);const ana=inp.ax!=null&&!(inp.l||inp.r);let raw=ana?inp.ax:set.kon===1&&!(inp.l||inp.r)?Math.sign(inp.wh)*Math.pow(Math.abs(inp.wh),1.22):inp.r-inp.l;const key=!ana&&(set.kon!==1||inp.l||inp.r);
  let g=inp.g||(set.oto&&!inp.b&&mode==='race'?1:0),b=inp.b,hb=inp.hb;if(!op)at(c.s+4+Math.abs(c.vx)*.35,o);
  if(mode==='end'&&op){const e=yol.re+clamp((yol.L-9)*.03,-.12,.12)*-1;raw=clamp(e*2.2,-.5,.5);g=c.vx<22?.4:0;b=c.vx>27?.4:0;hb=0}
  else if(mode==='end'){const e=angd(Math.atan2(o.x-c.x,o.z-c.z)-c.h);raw=clamp(-e*3,-1,1);g=c.vx<20?.5:0;b=c.vx>26?.5:0;hb=0}
  // düğmeyle: kısa dokunuş azıcık kırar, basılı tuttukça açılır, bırakınca çabuk toplar
  const q=HZ[set.dhas];if(key){const ayni=raw&&raw*inp.steer>=0,a=Math.abs(inp.steer),hz=!raw?4.6:!ayni?6.5:a<.28?2.3*q:1.45*q;inp.steer+=clamp(raw-inp.steer,-dt*hz,dt*hz)}else inp.steer=lerp(inp.steer,raw,1-Math.exp(-dt*(8+q*6)));
  let st=inp.steer;if(!op&&set.yrd===2&&!raw&&c.vx>10&&mode==='race'&&!hb){const e=angd(Math.atan2(o.x-c.x,o.z-c.z)-c.h);if(Math.abs(e)<.35)st+=clamp(-e*1.1,-.22,.22)}
  if(op&&set.yrd===2&&!raw&&!hb&&c.dr<.05&&c.vx>8&&mode==='race'&&Math.abs(yol.re)<.2)st+=clamp(yol.re*1.6,-.16,.16);
  Object.assign(I,{steer:st,g,b,hb,up:inp.up,dn:inp.dn,rv:geri,sn:SN[set.dhas],kr:yol.kr,re:yol.re-yol.kn,yd:yol.yd});if(op){if(MZ.ac){Object.assign(I,{steer:0,g:0,b:1,hb:0})}zemin(c,dt);const q=yerT>.2||Math.abs(c.lat)>OW.HRW+2.1?yerT*.42:OW.surf(c.x,c.z);if(q>.4&&rough<.1&&Math.abs(c.vx)>2){c.yv+=.35;c.pv+=.5;c.qv+=(Math.random()-.5)*.8;shake=Math.min(1,shake+.12);snd.boom(1.3)}rough=q*Math.min(1,Math.abs(c.vx)/16)}else rough=Math.abs(c.lat)>6.7?Math.min(1,Math.abs(c.vx)/25):0;
  step(c,TT,I,dt,set.yrd,!!set.vit,rough);if(op&&Math.abs(c.vx)>1.2)c.vx-=9.81*.75*egim(c.x,c.z,c.h)*dt;inp.up=inp.dn=0;c.brake=b>0;
  if(c.shifted){snd.pop(c.shifted>0&&g>.5);if(c.shifted>0&&g>.5){camS.dv-=1.3;c.pv+=.22}c.shifted=0}
  if(op){const vur=(f,x,z,nx,nz,q)=>{if(f>.7){shake=Math.min(1.5,shake+f*.10);snd.boom(f*1.2);c.pv+=f*.06*Math.sign(-(Math.sin(c.h)*nx+Math.cos(c.h)*nz)||1)*-1;c.qv+=f*.05*(Math.random()-.5);if(q&&f>3){mkN=0}}
     if(Math.abs(c.vx)>5||f>3)for(let i=0;i<Math.min(14,2+f*1.2);i++)sparks.emit(x+(Math.random()-.5)*.4,.25+Math.random()*.5,z+(Math.random()-.5)*.4,Math.sin(c.h)*c.vx*.5+nx*3*Math.random()+(Math.random()-.5)*4,1+Math.random()*4,Math.cos(c.h)*c.vx*.5+nz*3*Math.random()+(Math.random()-.5)*4,.5,.09,.03,1,7,3.2,.8,9.8)};OW.collide(c,me.car.S,TT.m,vur);if(Math.abs(c.lat)>OW.HRW-.4||Math.abs(c.lat)<5&&!DAG)OW.engel(c,me.car.S,TT.m,vur);if(mode==='race'&&!MZ.ac)rescueO(dt,g);c.km+=Math.abs(c.vx)*dt/1000;makas(dt)}
  else{locate(c);wall(c);if(mode==='race')rescue(dt,g)}
  const wr=TT.R/me.car.S.r;c.spinA+=(c.w[0]+c.w[1])/2*wr*dt;c.spinR+=(c.w[2]+c.w[3])/2*wr*dt;
  // kayma puanı
  const bt=Math.abs(c.beta);if((TT.drift||!set.yrd||me.surf<.8)&&bt>.16&&c.vx>9&&mode==='race'){driftCh+=bt*c.vx*dt*22;driftT=.7}else if(driftT>0&&(driftT-=dt)<=0){drift+=Math.round(driftCh);driftCh=0}}
function rescueO(dt,g){const c=me;stuck=Math.abs(c.vx)<1.2&&(g||inp.b)?stuck+dt:0;if(stuck<4.5)return;stuck=0;kurtar('Yola döndün')}
/* Trafikte araçların dibinden hızlı geçince puan */
let passV=0;function makas(dt){const c=me,s=Math.sin(c.h),k=Math.cos(c.h);passV*=Math.exp(-dt*5);if(mkT>0&&(mkT-=dt)<=0)mkN=0;for(const q of OW.cars){if(q.off)continue;const dx=q.x+q.ex-c.x,dz=q.z+q.ez-c.z,f=dx*s+dz*k,l=dx*k-dz*s;if(Math.abs(f)>16){q.near=0;continue}const rel=Math.abs(c.vx-(q.v*Math.cos(q.h-c.h))),gap=Math.abs(l)-c.car.S.w-q.S.w;if(Math.abs(f)<3&&gap<3)passV=Math.max(passV,clamp(rel*.012,0,.5));if(!q.near&&f<0&&f>-6&&gap<1.15&&gap>.02&&rel>6&&c.vx>16&&!q.dead){q.near=1;mkN++;mkT=5;const p=Math.round((40+rel*2.2+(1.15-gap)*60)*Math.min(5,mkN)/10)*10;mkP+=p;say(`Makas +${p}`,.9)}}}
/* Yerdeki lastik izleri */
const SK=5200,skG=new THREE.BufferGeometry(),skP=new Float32Array(SK*18),skA=new Float32Array(SK*24);skG.setAttribute('position',new THREE.BufferAttribute(skP,3));skG.setAttribute('color',new THREE.BufferAttribute(skA,4));
const skM=new THREE.Mesh(skG,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,side:THREE.DoubleSide,polygonOffsetFactor:-6,polygonOffsetUnits:-60}));skM.material.onBeforeCompile=s=>{s.uniforms.ortu=U.ortu;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 ortu;').replace('#include <opaque_fragment>','#include <opaque_fragment>\nif(ortu.z>.5)gl_FragColor.a*=smoothstep(14.5,18.5,length(vW.xz-ortu.xy));')};skM.frustumCulled=false;skM.layers.set(1);scene.add(skM);let skI=0;const skL=[null,null,null,null],_s0={};
let skK=null;function skSet(k){skK=k}
function skClear(){KY.temizle();skP.fill(0);skA.fill(0);skI=0;skL.fill(null);skG.attributes.position.needsUpdate=skG.attributes.color.needsUpdate=true}
/* karda tekerleklerin ve arabanın altının ezdiği yer */
function karBas(){const bir=(c,n)=>{const S=c.car.S,s=Math.sin(c.h),k=Math.cos(c.h);for(let i=0;i<4;i++){const id=n*5+i;if(c.hava){KY.kaldir(id);continue}const lx=(i%2?-1:1)*(S.wx||S.w-.12),lz=i<2?S.fa:S.ra,d=i<2?c.d||0:0;KY.bas(id,c.x+s*lz+k*lx,c.z+k*lz-s*lx,c.h-d,.145,c.me?(c.sl[i]||0)*.5:0)}const z=S.hl-.25;if(c.hava)KY.kaldir(n*5+4);else KY.bas(n*5+4,c.x+s*z,c.z+k*z,c.h,S.w-.06,0,1)};
 bir(me,0);let n=1;for(const c of all)if(!c.me){if(Math.hypot(c.x-me.x,c.z-me.z)<60)bir(c,n);n++}}
function skids(){const c=me,S2=me.car.S,s=Math.sin(c.h),k=Math.cos(c.h);let ch=null;if(kis)karBas();for(let i=0;i<4;i++){const tp=op?YR_[i].tur:0,a=c.hava?0:skK?(tp===1?.50:.62):tp===1?.34*Math.min(1,Math.abs(c.vx)/3)+clamp((c.sl[i]-.1)*1.6,0,.4):clamp((c.sl[i]-.13)*2.6,0,1)*(c.fz[i]>250?1:0)*(wet?.28:.80);if(a<.03||op&&YR_[i].su>.05||Math.hypot(c.vx,c.vy)<.5&&c.spin<.2){skL[i]=null;continue}const lx=(i%2?-1:1)*(S2.w-.12),lz=i<2?S2.fa:S2.ra,x=c.x+s*lz+k*lx,z=c.z+k*lz-s*lx,L=skL[i];if(!L){skL[i]={x,z,a};continue}const dx=x-L.x,dz=z-L.z,d=Math.hypot(dx,dz);if(d<(skK||tp===1?.42:.22))continue;if(d<4){const gn=skK?.14:.105,nx=-dz/d*gn,nz=dx/d*gn,Y0=op?OW.yer(x,z,_s0).y+(tp===0?.034:.065):.014,Y1=L.y??Y0,p0=L.e||[L.x+nx,L.z+nz,L.x-nx,L.z-nz],p1=[x+nx,z+nz,x-nx,z-nz],q=skI*18,w=skI*24,y=Y1,Y=Y0;[p0[0],y,p0[1],p0[2],y,p0[3],p1[0],Y,p1[1],p1[0],Y,p1[1],p0[2],y,p0[3],p1[2],Y,p1[3]].forEach((v,j)=>skP[q+j]=v);[L.a,L.a,a,a,L.a,a].forEach((v,j)=>{const K=skK?[.15*HL_[0],.16*HL_[1],.20*HL_[2]]:tp===1?[.045*HL_[0],.032*HL_[1],.018*HL_[2]]:[.012,.012,.012];skA[w+j*4]=K[0];skA[w+j*4+1]=K[1];skA[w+j*4+2]=K[2];skA[w+j*4+3]=v});(ch||=[]).push(skI);skI=(skI+1)%SK;skL[i]={x,z,a,e:p1,y:Y0}}else skL[i]={x,z,a}}
  if(ch)for(const[a,n]of[[skG.attributes.position,18],[skG.attributes.color,24]]){for(const i of ch)a.addUpdateRange(i*n,n);a.needsUpdate=true}}
function wall(c){const lim=WALL-me.car.S.w-.08-Math.abs(Math.sin(angd(c.h-Math.atan2(T[c.idx].x,T[c.idx].z))))*1.2;if(Math.abs(c.lat)<=lim)return;
  const sd=Math.sign(c.lat),t=T[c.idx],pen=Math.abs(c.lat)-lim,nx=t.z*sd,nz=-t.x*sd;c.x+=nx*pen;c.z+=nz*pen;c.lat=sd*lim; // n: duvardan içeri
  const s=Math.sin(c.h),k=Math.cos(c.h);let wx=s*c.vx+k*c.vy,wz=k*c.vx-s*c.vy;const vn=wx*nx+wz*nz;
  if(vn<0){const hit=-vn,vt=wx*t.x+wz*t.z,f=Math.max(0,1-hit*.030-dt0*.45);wx=t.x*vt*f+nx*hit*.22;wz=t.z*vt*f+nz*hit*.22;const th=Math.atan2(t.x*Math.sign(vt||1),t.z*Math.sign(vt||1)),e=angd(th-c.h);if(Math.abs(e)<1.3){c.h+=e*Math.min(.5,.06+hit*.03);c.r=c.r*.4+e*Math.min(2.4,hit*.3)}else c.r*=.5;
    const s2=Math.sin(c.h),k2=Math.cos(c.h);c.vx=s2*wx+k2*wz;c.vy=k2*wx-s2*wz;if(hit>1){shake=Math.min(1.2,shake+hit*.09);c.qv+=sd*hit*.10;c.pv+=hit*.05;snd.boom(hit)}}
  if(Math.abs(c.vx)>8)for(let i=0;i<3;i++){const w=me.car.S.w,a=(Math.random()-.5)*4;sparks.emit(c.x-nx*w+t.x*a,.25+Math.random()*.5,c.z-nz*w+t.z*a,t.x*c.vx*.7+nx*3*Math.random()+(Math.random()-.5)*3,1+Math.random()*4,t.z*c.vx*.7+nz*3*Math.random()+(Math.random()-.5)*3,.5,.09,.03,1,7,3.2,.8,9.8)}}
let dt0=.016,stuck=0;
// sıkışınca ya da uzun süre ters gidince araba yola geri konur
function rescue(dt,g){const c=me,t=T[c.idx],th=Math.atan2(t.x,t.z),back=Math.cos(angd(c.h-th))<0;stuck=(Math.abs(c.vx)<1.5&&(g||inp.b)||back&&c.vx>-2)?stuck+dt:0;if(stuck<3.2)return;stuck=0;at(c.s,o);const l=clamp(c.lat,-4,4);Object.assign(c,newState(),{x:o.x-o.tz*l,z:o.z+o.tx*l,h:Math.atan2(o.tx,o.tz)});inp.steer=0;camS.h=c.h;say('Yola döndün',1)}

/* ---------- Rakipler ---------- */
function stepAI(c,dt){const i=Math.floor(wrap(c.s)/DS)%N,gap=me.s-c.s,rb=clamp(1+gap*.0010,.93,1.05);let tv=vC[(i+3)%N]*Math.sqrt(c.skill)*rb;const k=K[(i+Math.round(6+c.vx*.45))%N];
  let tl=clamp(k*230,-3.9,3.9)*-1+c.off;for(const q of all)if(q!==c){const d=q.s-c.s;if(d>-3&&d<17&&Math.abs(q.lat-c.lat)<2.4&&c.vx>q.vx-1.5){tl=q.lat+(q.lat>0?-3.1:3.1);if(d>0&&d<7.5)tv=Math.min(tv,q.vx+.4)}}
  tl=clamp(tl,-5.3,5.3);const pw=aT.P*c.skill*(1+.04*rs.zor)*.74/aT.m,mu=aT.mu*G,am=Math.min(pw/Math.max(c.vx,13),mu*.62)-aT.cd*c.vx*c.vx/aT.m;const a=tv>c.vx?Math.min(am,(tv-c.vx)*3):Math.max(-mu*.88,(tv-c.vx)*4);
  c.brake=a<-3;c.vx=Math.max(0,c.vx+a*dt);const dl=clamp((tl-c.lat)*.8,-1,1)*Math.min(3.2,c.vx*.12);c.lv=lerp(c.lv,dl,Math.min(1,dt*2.6));c.lat+=c.lv*dt;c.s+=c.vx*dt;aiPos(c);
  c.ax=lerp(c.ax,a,Math.min(1,dt*10));c.ay=lerp(c.ay,o.k*c.vx*c.vx,Math.min(1,dt*8));spring(c,aT,dt);c.d=clamp(o.k*2.9+c.lv*.02,-.5,.5);c.spinA+=c.vx/c.car.S.r*dt;c.spinR=c.spinA}
function stepAO(c,dt){const abs=OW.mod(yS0+c.s),W=c.car.S.w,H=c.car.S.hl;OW.hAt(abs,o);if(c.ex||c.ez){c.lat+=-c.ex*o.tz+c.ez*o.tx;c.s+=c.ex*o.tx+c.ez*o.tz;c.ex=c.ez=c.eh=0}
  const h0=Math.atan2(o.tx,o.tz);OW.hAt(abs+20+c.vx*.8,o);const kk=angd(Math.atan2(o.tx,o.tz)-h0)/(20+c.vx*.8),mu=aT.mu*G,gap=me.s-c.s;c.done0=c.done;
  let tv=Math.min(aT.top*c.skill*clamp(1+gap*.0008,.84,1.12),Math.sqrt(mu*.55/Math.max(Math.abs(kk),1e-4)));if(c.done)tv=24;
  const E=[];for(const q of OW.cars){if(q.off)continue;const d=OW.ds(q.s,abs);if(d>-22&&d<190&&q.dir>0)E.push([d,q.lat,q.dead?0:q.v,q.S.hl,q.S.w])}for(const q of all)if(q!==c){const d=q.s-c.s;if(d>-22&&d<150)E.push([d,q.lat,q.vx,q.car.S.hl,q.car.S.w])}
  if((c.lt-=dt)<=0){c.lt=.28+Math.random()*.2;let bs=-1e9,bn=c.ln;for(const n of[c.ln,c.ln-1,c.ln+1]){if(n<0||n>=OW.LN)continue;const L=OW.serit(n);let t=7;for(const[d,l,v,hl,w]of E){if(Math.abs(l-L)>w+W+.5)continue;const f=d-hl-H;if(n!==c.ln&&d<hl+H+3&&d>-(hl+H+5+Math.max(0,v-c.vx)*1.2))t=-60;else if(d>0){const r=c.vx-v;t=Math.min(t,r>.5?f/r:7,f<8?f*.4:7)}}const z=t-(n===c.ln?0:.7)-Math.abs(n-2)*.12;if(z>bs){bs=z;bn=n}}c.ln=bn}
  const tl=OW.serit(c.ln);for(const[d,l,v,hl,w]of E){if(d<=0||Math.abs(l-c.lat)>w+W+.25)continue;const f=d-hl-H,r=c.vx-v;if(r>0&&f<r*r/11+3+c.vx*.08)tv=Math.min(tv,Math.max(0,v-.5));if(f<.3)tv=Math.min(tv,v*.92)}
  const pw=aT.P*.80*(.82+.06*rs.zor)/aT.m,am=Math.min(pw/Math.max(c.vx,13),mu*.55)-aT.cd*c.vx*c.vx/aT.m,a=tv>c.vx?Math.min(am,(tv-c.vx)*3):Math.max(-mu*.85,(tv-c.vx)*3.5);
  c.brake=a<-3;c.vx=Math.max(0,c.vx+a*dt);const dl=clamp((tl-c.lat)*1.1,-1,1)*Math.min(4.2,c.vx*.10);c.lv=lerp(c.lv,dl,Math.min(1,dt*3));c.lat=clamp(c.lat+c.lv*dt,.36+W+.1,OW.HRW-W-.1);c.s+=c.vx*dt;c.abs=OW.mod(yS0+c.s);OW.hAt(c.abs,o);c.x=o.x-o.tz*c.lat;c.z=o.z+o.tx*c.lat;c.h=Math.atan2(o.tx,o.tz)-Math.atan2(c.lv,Math.max(c.vx,7));c.v=c.vx;
  c.ax=lerp(c.ax,a,Math.min(1,dt*8));c.ay=lerp(c.ay,kk*c.vx*c.vx-(dl-c.lv)*3,Math.min(1,dt*5));spring(c,aT,dt);c.d=clamp(kk*2.9-c.lv*.02,-.5,.5);c.spinA+=c.vx/c.car.S.r*dt;c.spinR=c.spinA}
function aiPos(c){at(c.s,o);c.x=o.x-o.tz*c.lat;c.z=o.z+o.tx*c.lat;c.h=Math.atan2(o.tx,o.tz)-Math.atan2(c.lv,Math.max(c.vx,6))+clamp(o.k*c.vx*c.vx*.0016,-.05,.05)}
function bump(){for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j],ds=dS(wrap(b.s)-wrap(a.s)),dl=b.lat-a.lat,ps=a.car.S.hl+b.car.S.hl-.05-Math.abs(ds),pl=a.car.S.w+b.car.S.w-Math.abs(dl);if(ps<=0||pl<=0)continue;
    const t=T[Math.floor(wrap(a.s)/DS)%N],mv=(c,s,l)=>{if(c.me){c.x+=t.x*s-t.z*l;c.z+=t.z*s+t.x*l;locate(c)}else{c.s+=s;c.lat=clamp(c.lat+l,-WALL+1.05,WALL-1.05);aiPos(c)}};
    if(pl<ps*.6){const d=Math.sign(dl||1);mv(a,0,-d*pl/2);mv(b,0,d*pl/2);if(a.me){a.vy+=d*.5;a.r*=.94;a.qv-=d*.12;shake=Math.min(1,shake+.06);if(Math.random()<.2)snd.boom(1.6)}b.qv+=d*.12;b.lv+=d*.4}
    else{const q=Math.sign(ds||1),rel=(a.vx-b.vx)*q;mv(a,-q*ps/2,0);mv(b,q*ps/2,0);if(rel>0){const m=(a.vx+b.vx)/2;a.vx=lerp(a.vx,m-q*rel*.12,.9);b.vx=lerp(b.vx,m+q*rel*.12,.9);a.pv+=q*rel*.05;b.pv-=q*rel*.05;if(a.me&&rel>1){shake=Math.min(1.2,shake+rel*.09);snd.boom(rel*1.3)}}}}}
const rank=()=>[...all].sort((a,b)=>(a.done&&b.done)?a.done-b.done:a.done?-1:b.done?1:b.s-a.s);
const fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`;
let lit0=-1,lapN=1,lapT=0,msgT=0;const say=(t,d=1.3)=>{$('msg').textContent=t;msgT=d};
const laps=()=>[1,3,5][rs.tur],MES=()=>[3000,6000,9000][rs.mes],hedef=()=>op?MES():laps()*LEN;

function sim(dt){dt0=dt;tm+=dt;if(mode==='menu'){me.ax=0;if(TT)spring(me,{...TT,soft:1,stiff:.9},dt);place();return}
  if(mode==='count'&&op){const n=Math.floor((tm-.6)/.9);if(n!==lit0){lit0=n;if(n>=0&&n<3){say(String(3-n),.8);snd.beep(440)}if(n>=3){mode='race';tm=race=0;say('Başla!');snd.beep(880,.5)}}yolBak(me);me.rpm=lerp(me.rpm,inp.g?.72+Math.random()*.05:.14,Math.min(1,dt*5));for(const c of all)spring(c,TT,dt);OW.stepTraffic(dt,me,me.car.S);place();return}
  if(mode==='count'){const n=Math.min(5,Math.floor(tm/.7));if(n!==lit0){lit0=n;startLights.forEach((m,i)=>i<n?m.color.setRGB(4,0,.06):m.color.setRGB(.05,.004,.004));if(n>0)snd.beep(440)}
    me.rpm=lerp(me.rpm,inp.g?.80+Math.random()*.05:.14,Math.min(1,dt*5));me.qv+=inp.g?(Math.random()-.45)*.10:0;for(const c of all)spring(c,TT,dt);
    if(tm>4.3){mode='race';startLights.forEach(m=>m.color.setRGB(.05,.004,.004));say('Bas gaza!');snd.beep(880,.5)}place();return}
  race+=dt;stepMe(dt);if(op){for(const c of all)if(!c.me)stepAO(c,dt);OW.stepTraffic(dt,me,me.car.S)}else{for(const c of all)if(!c.me)stepAI(c,dt);bump()}skids();for(const c of all)if(!c.me&&!c.done&&c.s>=hedef())c.done=race;
  if(op&&rs.omod&&mode==='race'&&me.s>=hedef()){me.done=race;say('Bitti!',1.8);mode='end';tm=0;setTimeout(()=>{if(mode==='end')results()},2600)}
  if(op&&mode==='race'&&rs.omod&&me.vx>8&&OW.wrongWay(me))say('Ters yön',.3);
  if(!op&&mode==='race'){const l=Math.floor(me.s/LEN)+1;if(l>lapN){const t=race-lapT;lapT=race;if(!rec.tur||t<rec.tur){rec.tur=t;save('yh2-rekor',rec)}lapN=l;if(rs.mod)say(fmt(t));else if(l<=laps())say(l===laps()?'Son tur':`${l}. tur`)}
    if(!rs.mod&&me.s>=laps()*LEN){me.done=race;say('Bitti!',1.8);mode='end';setTimeout(()=>{if(mode==='end')results()},1900)}
    if(me.vx>6&&Math.cos(angd(me.h-Math.atan2(T[me.idx].x,T[me.idx].z)))<-.3)say('Ters yön',.3)}
  yerY.v=0;if(op){const P=OW.HV.P;if(P){const q=me;for(let i=0;i<3;i++)HL_[i]=P.am[i]*1.5+P.sc[i]*.45}
   if((yerT>.2||kis)&&!me.hava&&suT<.05){yerY.v=me.gy||0;const c=me,s=Math.sin(c.h),k=Math.cos(c.h),v=Math.hypot(c.vx,c.vy),CS=c.car.S,kay=clamp(Math.abs(c.bt)*2.4+c.spin*1.5,0,1.6),n=dt*(v*1.5+kay*70)*(kis?1:yerT);for(let j=0;j<4;j++)if(Math.random()<n*.5&&v+kay*4>3){const lx=(j%2?-1:1)*CS.w*.85,lz=j<2?CS.fa:CS.ra,ar=j<2?.5:1,b=kis?[.62,.66,.76]:[.62,.45,.29],q=.75+Math.random()*.4;spray.emit(c.x+s*lz+k*lx,.10,c.z+k*lz-s*lx,s*c.vx*.18+k*c.vy*.35+(Math.random()-.5)*2.2,.5+Math.random()*(kis?1.9:1.1)*ar,k*c.vx*.18-s*c.vy*.35+(Math.random()-.5)*2.2,(kis?.8:1.5)+Math.random()*1.1,.35,(kis?2.6:4.6)*(.6+kay*.5),(kis?.075:.13)*ar*(.45+Math.min(1,v/18)*.5+kay*.6),b[0]*HL_[0]*q,b[1]*HL_[1]*q,b[2]*HL_[2]*q,kis?1.4:-.10)}yerY.v=0}}
  for(const c of all){yerY.v=c.me&&op?c.gy||0:0;const near=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);if(near>95)continue;const s=Math.sin(c.h),k=Math.cos(c.h),v=Math.abs(c.vx),q=v/76,CS=c.car.S,tn=!op&&inTun(wrap(c.s));
    const slip=c.me?Math.max(...c.sl.map((x,i)=>i<2&&TT.drive!=='f'&&TT.drive!=='a'?0:clamp((x-.17)*2.2,0,1.2)))*(v>2||c.spin>.15?1:0):0;
    const rt=(wet&&!tn&&v>8?(c.me?.55:.7)*(.35+q):0);if(Math.random()<dt*60*rt){const w=Math.random()<.5?-.8:.8,x=c.x-s*CS.hl*.93+k*w,z=c.z-k*CS.hl*.93-s*w,r=c.brake?.16:.09;spray.emit(x,.22,z,s*v*.42+(Math.random()-.5)*2.2,1.3+Math.random()*1.9*q,k*v*.42+(Math.random()-.5)*2.2,.55+q*.75,.5,2.1+q*2.4,c.me?.12+q*.09:.16+q*.18,.13+r*.6,.145,.165,1.2)}
    if(slip>.10&&!(c.me&&op&&(kis||yerT>.4))){const day=op?.4+2*HL_[1]:1,gr=(wet?.30:.42)*day;for(const w of[-1,1])if(Math.random()<slip*dt*(wet?40:85)){const ra=TT.drive==='f'&&!c.lock?CS.fa:CS.ra,x=c.x+s*ra+k*w*CS.w*.85,z=c.z+k*ra-s*w*CS.w*.85;spray.emit(x,.12,z,s*c.vx*.22+k*c.vy*.3+(Math.random()-.5)*1.6,.5+Math.random()*.9,k*c.vx*.22-s*c.vy*.3+(Math.random()-.5)*1.6,1.1+Math.random()*(wet?.5:1.3),.55,wet?3.2:5.0,(wet?.09:.13)+slip*(wet?.13:.22),gr,gr*1.02,gr*1.06,-.35)}}
    if(c.me&&!TT.ev){const y=.34,ex=n=>[c.x-s*(CS.hl+.05)+k*n*CS.w*.62,c.z-k*(CS.hl+.05)-s*n*CS.w*.62];if(snd.flame.n>0&&Math.random()<dt*34){snd.flame.n--;for(const n of[-1,1]){const[x,z]=ex(n);for(let i=0;i<5;i++)sparks.emit(x,y,z,s*(v-3-i*1.6)+(Math.random()-.5),(Math.random()-.4)*.6,k*(v-3-i*1.6)+(Math.random()-.5),.07+i*.012,.26-i*.03,.10,1,i<2?1.4:5.5,i<2?2.2:2.1,i<2?6:.35,0)}}
      if(v<9+hv.sog*5*(kis&&op?1:0)&&Math.random()<dt*(5+inp.g*16)*(kis&&op?1.4+hv.sog*.5:1)){const[x,z]=ex(Math.random()<.5?-1:1),q=.22*(op?.4+1.6*HL_[1]:1);spray.emit(x,y,z,s*(v*.6-1.1)+(Math.random()-.5)*.3,.22,k*(v*.6-1.1)+(Math.random()-.5)*.3,.9*(kis&&op?1.3+hv.sog*.35:1),.14,.85*(kis&&op?1.4:1),(.07+.05*inp.g)*(kis&&op?1.5+hv.sog*.45:1),q,q,q*1.05,-.25)}}}
  if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';place()}
function results(){show('end');const r=rank(),p=r.indexOf(me)+1,k=op?'o'+rs.mes+'t'+rs.trf+'h'+rs.hava:'t'+laps()+'h'+rs.hava;let e='';if(!rec[k]||me.done<rec[k]){rec[k]=me.done;save('yh2-rekor',rec);e=' Yeni rekorun!'}else e=' Rekorun '+fmt(rec[k])+'.';
  $('eh').textContent=p===1?'Kazandın':`${p}. oldun`;$('ep').textContent=`Süren ${fmt(me.done)}.${e}`;$('el').replaceChildren(...r.map((c,i)=>{const l=el('li',{className:c===me?'me':''},el('span',{textContent:`${i+1}. ${c.name}, ${c.car.S.ad}`}),el('span',{textContent:c.done?fmt(c.done):'yolda'}));return l}))}

const renderer_r=()=>comp._pixelRatio||1;
/* ---------- Kamera ---------- */
if(!globalThis.SURUM?.acik)setTimeout(suYukle,8000);
const _mz=new THREE.Vector3(),_k={},look=new THREE.Vector3(),camS={h:0,d:0,dv:0,l:0,roll:0,f:0,y:0,yn2:0,yt:0,yon:0};
const yanBak=dt=>{if(camS.yt>0&&(camS.yt-=dt)<=0)camS.yon=0;camS.yn2=camS.yon||0};
/* dış kamera: parmakla her yöne döner; bırakınca yolda giderken birkaç saniye sonra yavaşça arkaya döner, dururken olduğu yerde kalır */
const disBak=(dt,v)=>{if(camS.tut){camS.sb=3;return}if(!(camS.oa||camS.ob))return;if(v<1.2){camS.sb=Math.max(camS.sb||0,1.2);return}if((camS.sb=(camS.sb||0)-dt)>0)return;const k=Math.exp(-dt*1.9);camS.oa*=k;camS.ob*=k;if(Math.abs(camS.oa)<.004)camS.oa=0;if(Math.abs(camS.ob)<.004)camS.ob=0};
function camera(dt,t){kamera(dt,t);if(isiY)cam.rotateY(isiY);if(op&&mode!=='menu'){const d=cam.getWorldDirection(_eg);cam.rotateX(Math.atan(egim(cam.position.x,cam.position.z,Math.atan2(d.x,d.z)))*Math.hypot(d.x,d.z))}}
const _eg=new THREE.Vector3();
function kamera(dt,t){const W=view.w,H=view.h;
  const nr=(set.kam===3||MZ.ac)&&mode==='race'?.035:.22;if(cam.near!==nr)cam.near=nr;
  if(mode==='menu'){surucuGun(me.car,0,false,.016);if(orb.auto&&!orb.drag)orb.ta+=dt*.16;orb.a+=(orb.ta-orb.a)*Math.min(1,dt*4);orb.cr=lerp(orb.cr||orb.r,orb.r*(scr==='gar'?1.16:1)*(me.car.S.hl/2.35*.5+.5)*(me.car.S.van?1.12:1),Math.min(1,dt*4));const a=orb.a,r=orb.cr,hh=me.car.S.roof;cam.position.set(GAR.x+Math.sin(a)*r,clamp(1.25+orb.h,.35,3.4),Math.cos(a)*r);look.set(GAR.x,hh*.42,0);cam.lookAt(look);cam.fov=40;
    const dx=scr==='home'?-.15:-.08,dy=scr==='gar'?.085:0;cam.setViewOffset(W,H,dx*W,dy*H,W,H);cam.updateProjectionMatrix();return}
  if(cam.view)cam.clearViewOffset();
  MZ.t+=dt;const c=me,MS=c.car.S,v=Math.abs(c.vx),sp=clamp(v/76,0,1.1),st=[0,1,1.8][set.sar];let fov=52;
  // ivmeyle geri kalan, frende yaklaşan kamera
  const td=clamp(c.ax*.115,-1.05,1.25);camS.dv+=((td-camS.d)*34-camS.dv*7.5)*dt;camS.d+=camS.dv*dt;
  camS.f+=(clamp(c.ax*.35,-3,3)-camS.f)*Math.min(1,dt*4);
  const mv=v>3?Math.atan2(Math.sin(c.h)*c.vx+Math.cos(c.h)*c.vy,Math.cos(c.h)*c.vx-Math.sin(c.h)*c.vy):c.h;
  if(MZ.ac){const f=1-Math.exp(-dt*9);MZ.yaw+=(MZ.ty-MZ.yaw)*f;MZ.pitch+=(MZ.tp-MZ.pitch)*f}
  const inn=(MZ.ac?!MZ.dis:set.kam===3)&&mode!=='end';surucuGun(me.car,me.d||0,!inn&&mode!=='menu'&&!(MZ.ac&&MZ.dis),dt||.016);if(inn!==camS.inn){camS.inn=inn;camS.iy=camS.ip=0;$('hud').classList.toggle('icte',inn&&!MZ.ac);$('spd').style.visibility=inn&&(IC.inside()?.userData.yeni||me.car.S.ic)?'hidden':'';if(IC.inside())IC.inside().visible=inn;if(!inn){me.car.ic(false);IC.kirp(me.car,false)}}
  if(inn&&IC.attach(me.car)){const g=IC.inside();const Y=g.userData.yeni;g.visible=true;if(me.car.inn!==!Y)me.car.ic(!Y);IC.kirp(me.car,Y);$('spd').style.visibility=Y?'hidden':'';const b=me.car.body,e=look.copy(g.userData.eye);camS.hx=lerp(camS.hx||0,clamp(-c.ay*.0030,-.032,.032),Math.min(1,dt*5));camS.hz=lerp(camS.hz||0,clamp(-c.ax*.0050,-.06,.07),Math.min(1,dt*5));camS.lk=lerp(camS.lk||0,clamp(c.d*.42+c.beta*.55*(v>5?1:0),-.55,.55),Math.min(1,dt*4));
    camS.jv=(camS.jv||0)+(-(camS.j||0)*210-(camS.jv||0)*13)*dt+(Math.random()-.5)*Math.sqrt(dt)*Math.min(1,v/12)*(.05+1.5*rough+(kis&&op?.16:0))*st;camS.j=clamp((camS.j||0)+camS.jv*dt,-.022,.022);e.y+=camS.j;e.x+=camS.hx+camS.j*.25;e.z+=camS.hz;e.y-=Math.abs(camS.hx)*.12-c.y*.35;b.updateWorldMatrix(true,false);cam.position.copy(e).applyMatrix4(b.matrixWorld);const mz=MZ.ac?1:0;if(mz){const q=clamp(MZ.yaw,-1.5,1.5);_mz.set(Math.cos(c.h),0,-Math.sin(c.h));cam.position.addScaledVector(_mz,q*.055).y+=.012*Math.sin(MZ.t*1.2)}if(g.userData.eg)g.userData.eg.visible=!mz;yanBak(dt);if(!camS.tut){camS.iy=lerp(camS.iy||0,-camS.yn2*1.12,1-Math.exp(-dt*9));camS.ip=lerp(camS.ip||0,camS.yn2?.03:0,1-Math.exp(-dt*9))}const y=c.h+camS.lk+(mz?MZ.yaw:(g.userData.yaw||0)+(camS.iy||0)),pt=(mz?-.055+MZ.pitch:(g.userData.pt||-.20)+(camS.ip||0)-(g.userData.sur?g.userData.sur.bak*smooth(0,1,g.userData.sur.w):0))+(c.p+(c.gp||0))*-1;cam.up.set(0,1,0);look.set(cam.position.x+Math.sin(y)*10,cam.position.y+Math.tan(pt)*10,cam.position.z+Math.cos(y)*10);cam.lookAt(look);cam.rotateZ((c.q+(c.gq||0))*.8);fov=(mz?58:56)+sp*13+camS.f*.5}
  else if(MZ.ac&&MZ.dis===2){const S=MS,y=c.h+MZ.yaw,p=clamp(MZ.pitch,-.25,1.35),r=MZ.uz||(MZ.uz=S.hl+4.2);MZ.ur=lerp(MZ.ur||r,r,1-Math.exp(-dt*7));const R=MZ.ur,cx=Math.cos(p),gy=op?c.gy||0:0;look.set(c.x,gy+S.roof*.55,c.z);cam.position.set(c.x-Math.sin(y)*R*cx,gy+S.roof*.55+.35+Math.sin(p)*R,c.z-Math.cos(y)*R*cx);{const e=OW.yer(cam.position.x,cam.position.z,_k).y+.35;if(cam.position.y<e)cam.position.y=e}cam.lookAt(look);fov=48}
  else if(MZ.ac){if(MZ.dis&&dt>0){const kx=(inp.r?1:0)-(inp.l?1:0),ky=(inp.g?1:0)-(inp.b?1:0);if(kx||ky){MZ.jx=kx;MZ.jy=ky;MZ.kl=1}else if(MZ.kl){MZ.jx=MZ.jy=0;MZ.kl=0}yuru(dt,c,MS)}disGoz(c,MS,look);cam.position.copy(look);cam.position.y+=.006*Math.sin(MZ.t*1.15);const y=c.h+MZ.yaw;look.set(cam.position.x+Math.sin(y)*10,cam.position.y+Math.tan(-.05+MZ.pitch)*10,cam.position.z+Math.cos(y)*10);cam.lookAt(look);fov=54}
  else if(set.kam===2&&mode!=='end'){const s=Math.sin(c.h),k=Math.cos(c.h),z=MS.van?MS.wsb+.1:MS.wsb-.32,y=MS.cowl+.26+c.car.lift+c.y*2-c.p*z;const gp=op?c.gp||0:0,gy=op?c.gy||0:0;cam.position.set(c.x+s*z,y+gy-Math.sin(gp)*z,c.z+k*z);look.set(c.x+s*24,y+gy-.4-c.p*13-Math.sin(gp)*24,c.z+k*24);cam.lookAt(look);cam.rotateZ(c.q*.9);fov=58+sp*24+camS.f}
  // dış kamera: arabanın burnunu değil gittiği yolu takip eder; virajda ve driftte arabanın yanı görünür
  else{const far=set.kam===1,ger=c.vx<-1,yn=ger?c.h:mv,dr=c.dr*(v>4?1:0),w0=v<3?2.4:lerp(3.4,2.7,sp);let e=angd(yn-camS.h);camS.hv=(camS.hv||0)+(e*w0*w0-(camS.hv||0)*2*w0)*dt;camS.h+=camS.hv*dt;
    camS.yn=lerp(camS.yn||0,dr*clamp(angd(mv-c.h)*.42,-.30,.30),1-Math.exp(-dt*2.6));disBak(dt,v);
    const yy=!ger&&v>4&&Math.abs(angd(yol.yh-c.h))<1?clamp(angd(yol.yh-camS.h),-.5,.5)*.42:0;camS.yy=lerp(camS.yy||0,yy,1-Math.exp(-dt*2.2));
    const a=camS.h+camS.yn+(camS.oa||0)+(mode==='end'?tm*.25:0),ob=camS.ob||0,r0=MS.hl+(far?5.6:3.55)+(MS.kr?2.6:0)+camS.d*.7+sp*.5+dr*.7,r=r0*Math.cos(ob*.85),sr=clamp(Math.abs(camS.oa||0)*1.4+Math.abs(ob)*2,0,1),s=Math.sin(a),k=Math.cos(a),h0=(MS.kr?MS.kr-.25:MS.roof)+(far?1.75:.92)+dr*.15+r0*Math.sin(ob*.85)-sp*.15,la=camS.h+camS.yn*.85+camS.yy+(camS.oa||0),il=lerp(5,11,Math.min(1,v/14))*(1-.96*smooth(0,1,sr));
    const gy=op?c.gy||0:0;camS.gy=camS.gy===undefined||Math.abs(camS.gy-gy)>6?gy:lerp(camS.gy,gy,1-Math.exp(-dt*9));const lx=c.x+Math.sin(la)*il,lz=c.z+Math.cos(la)*il;let ly=camS.gy;if(op&&Math.abs(c.lat)>OW.HRW+1.1){const e=OW.yer(lx,lz,_k).y;camS.ly=lerp(camS.ly??0,clamp((Math.max(e,gy-6)-gy)*.55,-3,3),1-Math.exp(-dt*3));ly+=camS.ly}else camS.ly=(camS.ly||0)*Math.exp(-dt*3),ly+=camS.ly;
    cam.position.set(c.x-s*r,h0+camS.gy+c.y*.4,c.z-k*r);if(op&&Math.abs(c.lat)>OW.HRW-.9){const e=OW.yer(cam.position.x,cam.position.z,_k).y+.7;camS.my=lerp(camS.my??0,Math.max(0,e-cam.position.y),1-Math.exp(-dt*12));cam.position.y+=camS.my}look.set(lx,MS.roof*.62+ly,lz);cam.lookAt(look);fov=(far?46:50)+sp*20+camS.f+dr*3}
  shake*=Math.exp(-dt*5);const q=(shake*.20+sp*sp*.007+rough*.022)*st*(inn?.10:1),j=()=>(Math.random()-.5)*q;cam.position.x+=j();cam.position.y+=j();cam.position.z+=j();cam.rotateZ(j()*.12);cam.position.y=Math.max(cam.position.y,.4+(op?(c.gy||0)-1.5:0));
  camS.f0=lerp(camS.f0||fov,fov,Math.min(1,dt*7));cam.fov=camS.f0;cam.updateProjectionMatrix()}

/* ---------- Göstergeler ---------- */
const mp=$('map').getContext('2d'),bb=P.reduce((b,p)=>[Math.min(b[0],p.x),Math.min(b[1],p.z),Math.max(b[2],p.x),Math.max(b[3],p.z)],[1e9,1e9,-1e9,-1e9]),mk=148/Math.max(bb[2]-bb[0],bb[3]-bb[1]),mx=x=>162-(x-bb[0])*mk-(148-(bb[2]-bb[0])*mk),mz=z=>162-(z-bb[1])*mk,mapP=new Path2D();P.forEach((p,i)=>mapP[i?'lineTo':'moveTo'](mx(p.x),mz(p.z)));mapP.closePath();
const wg=$('whl').getContext('2d');let hudT=0;
function mzHud(){const du=op&&!MZ.ac&&mode==='race'&&!rs.omod&&Math.abs(me.vx)<.7;{const a=$('bmz');a.disabled=!du;a.lastChild.textContent=du?'':rs.omod?'Yarışta yok':'Önce dur'}$('hud').classList.toggle('mz',!!MZ.ac);$('mzb').hidden=!MZ.ac;if(MZ.ac){const y=SG.f;$('msig').lastChild.textContent=y===0?'Sigara yak':'Çek';$('msig').disabled=!(y===0||y===2);$('mat').hidden=!(y>1&&y<8);$('mdis').lastChild.textContent=MZ.dis===1?'Arabaya bin':'Arabadan in';$('mcev').lastChild.textContent=MZ.dis===2?'İçeri dön':'Dışarıdan bak';$('mcev').hidden=MZ.dis===1;$('mdis').hidden=MZ.dis===2;$('mhiz').setAttribute('aria-pressed',!!MZ.hizli);$('mhiz').hidden=OW.HV.t>=3-(kis?1:0)-.01&&!MZ.hizli}}
function mzAc(v){if(v){Object.assign(MZ,{ac:1,dis:0,hizli:0,yaw:0,pitch:0,ty:0,tp:0});for(const k in inp)inp[k]=0}else kapat();$('joy').hidden=true;mzHud()}
$('bmz').onclick=()=>mzAc(1);$('mcik').onclick=()=>mzAc(0);$('msig').onclick=()=>{sigara();mzHud()};$('mat').onclick=()=>{SG.f=8;SG.t=0;mzHud()};$('mcev').onclick=()=>{MZ.dis=MZ.dis===2?0:2;MZ.yaw=MZ.ty=MZ.dis?-2.5:0;MZ.pitch=MZ.tp=MZ.dis?.16:0;MZ.ur=0;mzHud()};$('mdis').onclick=()=>{MZ.dis=MZ.dis?0:1;MZ.pitch=MZ.tp=0;MZ.px=null;MZ.gy=undefined;MZ.jx=MZ.jy=0;$('joy').hidden=!MZ.dis;MZ.yaw=MZ.ty=MZ.dis?Math.min(0,0):0;mzHud()};$('mhiz').onclick=()=>{MZ.hizli=MZ.hizli?0:1;mzHud()};
function hud(){mzHud();if(MZ.ac){$('pos').textContent=$('lap').textContent=$('drf').textContent='';return}if(op&&rs.omod){const n=all.length,r=rank().indexOf(me)+1,k=Math.max(0,hedef()-Math.max(0,me.s));$('pos').replaceChildren(String(r),el('small',{textContent:'/'+n}));$('lap').textContent=`${k<1000?Math.round(k/10)*10+' m':(k/1000).toFixed(1).replace('.',',')+' km'} kaldı   ${fmt(mode==='count'?0:me.done||race)}`;const ch=Math.round(driftCh);if(ch>25)$('drf').replaceChildren('+'+ch,el('small',{textContent:'drift'}));else $('drf').textContent='';OW.mini(mp,me);return}
  if(op){$('pos').textContent='';$('lap').textContent=`${me.km.toFixed(1).replace('.',',')} km\n${mkP?'Makas '+mkP.toLocaleString('tr'):''}`;const ch=Math.round(driftCh);if(ch>25||drift)$('drf').replaceChildren(ch>25?'+'+ch:drift.toLocaleString('tr'),el('small',{textContent:ch>25?'drift':'drift puanı'}));else $('drf').textContent='';OW.mini(mp,me);return}
  const n=all.length,r=rank().indexOf(me)+1;if(rs.mod){$('pos').textContent='';$('lap').textContent=`Tur süresi ${fmt(race-lapT)}\n${rec.tur?'En iyi '+fmt(rec.tur):''}`}else{$('pos').replaceChildren(String(r),el('small',{textContent:'/'+n}));$('lap').textContent=`Tur ${clamp(Math.floor(me.s/LEN)+1,1,laps())}/${laps()}   ${fmt(race)}`}
  const ch=Math.round(driftCh);if(ch>25||drift&&rs.mod)$('drf').replaceChildren(ch>25?'+'+ch:String(drift),el('small',{textContent:ch>25?'drift':'drift puanı'}));else $('drf').textContent='';
  mp.clearRect(0,0,176,176);mp.lineJoin='round';mp.strokeStyle='rgba(0,0,0,.55)';mp.lineWidth=12;mp.stroke(mapP);mp.strokeStyle='#dfe6ec';mp.lineWidth=5;mp.stroke(mapP);
  for(let i=n-1;i>=0;i--){const c=all[i];mp.beginPath();mp.arc(mx(c.x),mz(c.z),i?6:9,0,7);mp.fillStyle=i?'#'+c.car.paint.color.clone().lerp(new THREE.Color(1,1,1),.3).getHexString():'#d9241a';mp.fill();mp.lineWidth=2.5;mp.strokeStyle=i?'#111':'#fff';mp.stroke()}}
let spS='';function gauge(){const v=Math.round(Math.abs(me.vx)*3.6),g=geri?'R':TT.ev?'D':'D'+Math.max(1,me.gear),k=v+g;if(k===spS)return;spS=k;$('spd').replaceChildren(String(v),el('small',{textContent:'km/sa  '+g}))}
/* Ekrandaki direksiyon: bir kez ayrıntılı çizilir, sonra sadece döndürülür */
const whI=(()=>{const c=document.createElement('canvas');c.width=c.height=440;const g=c.getContext('2d'),T=6.28319;g.translate(220,220);
  const lg=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach((k,i)=>q.addColorStop(i/(s.length-1),k));return q},rg=(r0,r1,...s)=>{const q=g.createRadialGradient(0,0,r0,0,0,r1);s.forEach((k,i)=>q.addColorStop(i/(s.length-1),k));return q};
  g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=16;g.shadowOffsetY=6;
  // kollar
  const kol=(p,f)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.quadraticCurveTo(...p[i]);g.closePath();g.fillStyle=f;g.fill()};
  const met=lg(0,-40,0,60,'#50565c','#23272b','#14171a');for(const s of[-1,1])kol([[s*60,-34],[s*120,-40,s*178,-22],[s*182,0,s*176,24],[s*120,22,s*62,46]],met);
  kol([[-34,60],[-30,120,-44,180],[0,190,44,180],[30,120,34,60]],met);g.shadowBlur=0;g.shadowOffsetY=0;
  g.strokeStyle='rgba(210,218,224,.55)';g.lineWidth=2;for(const s of[-1,1]){g.beginPath();g.moveTo(s*64,-32);g.quadraticCurveTo(s*120,-38,s*174,-21);g.stroke();for(const[x,y]of[[106,-14],[106,10],[132,-10],[132,10]]){g.beginPath();g.roundRect(s*x-10,y-8,20,15,4);g.fillStyle='#0d0f11';g.fill();g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.stroke()}g.strokeStyle='rgba(210,218,224,.55)';g.lineWidth=2}
  // simit: deri, ışık, dikiş
  g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;g.lineWidth=38;g.strokeStyle='#15181b';g.beginPath();g.arc(0,0,190,0,T);g.stroke();g.shadowBlur=0;
  g.strokeStyle=rg(171,209,'#060708','#22262a','#4b5258','#262a2e','#0b0c0e');g.lineWidth=36;g.beginPath();g.arc(0,0,190,0,T);g.stroke();
  g.globalAlpha=.5;g.strokeStyle=lg(0,-200,0,120,'#aab4bc','rgba(120,130,140,0)','rgba(0,0,0,0)');g.lineWidth=9;g.beginPath();g.arc(0,0,196,T*.53,T*.97);g.stroke();g.globalAlpha=1;
  for(let i=0;i<2600;i++){const a=Math.random()*T,r=173+Math.random()*34;g.fillStyle=Math.random()<.5?'rgba(0,0,0,.22)':'rgba(255,255,255,.05)';g.fillRect(Math.cos(a)*r,Math.sin(a)*r,1.6,1.6)}
  g.strokeStyle='rgba(198,204,208,.62)';g.lineWidth=2;g.setLineDash([6,5]);g.beginPath();g.arc(0,0,176,0,T);g.stroke();g.setLineDash([]);
  g.strokeStyle='#b3221a';g.lineWidth=37;g.beginPath();g.arc(0,0,190,-Math.PI/2-.045,-Math.PI/2+.045);g.stroke();
  // göbek
  g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=12;g.shadowOffsetY=4;g.beginPath();g.moveTo(-62,-52);g.quadraticCurveTo(0,-74,62,-52);g.quadraticCurveTo(82,0,52,52);g.quadraticCurveTo(0,82,-52,52);g.quadraticCurveTo(-82,0,-62,-52);g.fillStyle=lg(0,-70,0,75,'#3b4147','#1c2024','#0e1012');g.fill();g.shadowBlur=0;g.shadowOffsetY=0;g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=2;g.stroke();
  g.beginPath();g.arc(0,2,27,0,T);g.fillStyle=lg(0,-26,0,30,'#c9d0d5','#7d868d','#d4dade');g.fill();g.beginPath();g.arc(0,2,23,0,T);g.fillStyle='#14171a';g.fill();g.fillStyle='#dfe4e7';g.font='800 25px "Saira Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('EG',0,4);return c})();
let whA=9;function drawWheel(){const a=set.kon===1&&!(inp.l||inp.r)?inp.wh*WA:inp.steer*1.25;if(Math.abs(a-whA)<.004)return;whA=a;const g=wg;g.clearRect(0,0,440,440);g.save();g.translate(220,220);g.rotate(a);g.drawImage(whI,-220,-220);g.restore()}
/* Vites kolu */
const kol=()=>{$('vts').classList.toggle('r',!!geri);$('vts').setAttribute('aria-label',geri?'Vites: R, geri':'Vites: D, ileri')};
function vites(){if(Math.abs(me.vx)>2)return say('Önce dur',.9);geri=geri?0:1;kol();snd.boom(.25)}

/* ---------- Sinyal, far, silecek ---------- */
let sin=0,sinE=0,sinF=0,tikS=0,uzun=0,silM=0;const isk={kisa:0,uzun:0,sol:0,sag:0,geri:0};me.car.isk=isk;
const silAc=()=>silM===1?0:silM>1?1:wet||kis&&hv.yag>.02?1:0;const sinyal=v=>{sin=sin===v?0:v;sinE=0;sinF=0;hkGun()},uzunFar=()=>{uzun=uzun?0:1;snd.tik(.7);hkGun()},silecek=()=>{silM=(silM+1)%4;say(['Silecek: otomatik','Silecek: kapalı','Silecek: yavaş','Silecek: hızlı'][silM],.9);hkGun()};
/* yan camlar: dokununca sürücü camı, basılı tutunca sağ cam da açılır/kapanır */
const CAM={v:[0,0],t:[0,0]};function camBas(i){CAM.t[i]=CAM.t[i]?0:1;hkGun()}
function camAdim(dt){let h=0;for(const i of[0,1]){const d=CAM.t[i]-CAM.v[i];if(d){h=1;CAM.v[i]+=Math.sign(d)*Math.min(Math.abs(d),dt/2.9)}}snd.camSes(h);CMA.v.value.set(CAM.v[0],CAM.v[1])}
function hkGun(){const y=(k,v,t='')=>{const b=$(k);b.classList.toggle('yan',!!v);b.lastChild.textContent=t};y('bcm',CAM.t[0],CAM.t[0]?'Açık':'Kapalı');y('bcm2',CAM.t[1],CAM.t[1]?'Açık':'Kapalı');y('bdort',sin===2);y('bsil',silM>1,['Otomatik','Kapalı','Yavaş','Hızlı'][silM]);y('bfar',uzun);y('bsig',SG.f>0,SG.f===0?'Yak':'Söndür');y('brad',RD.R.cal);$('bsol').classList.toggle('sec',sin===-1);$('bsag').classList.toggle('sec',sin===1);$('bsol').classList.toggle('yan',!!isk.sol);$('bsag').classList.toggle('yan',!!isk.sag)}
function isiklar(dt){const l=op&&OW.HV.P?OW.HV.P.lamp:1,ak=l>.25||op&&(kis||wet||hv.i===2||hv.sis>1)&&mode!=='menu';isk.kisa=ak?1:0;isk.uzun=uzun&&mode!=='menu'?1:0;isk.geri=geri&&mode!=='menu'?1:0;
  if(mode==='menu')sin=0;const st=set.kon===1?inp.wh:inp.steer;if(sin===1||sin===-1){if(st*sin>.12)sinF=1;else if(sinF&&Math.abs(st)<.04){sin=0;sinF=0}}      // direksiyon toplanınca sinyal kendi söner
  sinE=sin?(sinE+dt)%.72:0;const y=sin&&sinE<.40,e=isk.sol+isk.sag;isk.sol=y&&(sin===-1||sin===2)?1:0;isk.sag=y&&(sin===1||sin===2)?1:0;U.sinT.value=sinE*2.6;if((isk.sol+isk.sag>0)!==(e>0)){snd.tik(y?1:.6);hkGun()}
  OW.D.uzK.value+=(isk.uzun-OW.D.uzK.value)*Math.min(1,dt*14);}
const surSig=()=>{if(SG.f===0){if(set.kam!==3)say('Sigara iç kamerada görünür',1.4);sigara()}else if(SG.f>1&&SG.f<8){SG.f=8;SG.t=0}setTimeout(hkGun,60)};
for(const[i,f]of[['bsol',()=>sinyal(-1)],['bsag',()=>sinyal(1)],['bdort',()=>sinyal(2)],['bfar',uzunFar],['bsil',silecek],['bcm',()=>camBas(0)],['bcm2',()=>camBas(1)],['bsig',surSig],['brad',()=>radAc(1)]])$(i).addEventListener('pointerdown',e=>{e.preventDefault();f()});
/* araç paneli: lamba, silecek, cam, sigara, radyo, manzara */
const arac=v=>{$('hk').hidden=!v;$('barac').setAttribute('aria-expanded',!!v);if(v)hkGun()};$('barac').onclick=()=>arac($('hk').hidden);$('hkx').onclick=()=>arac(0);
/* ---------- Radyo ekranı ---------- */
let rSan=0;function radAc(v){$('rad').hidden=!v;if(v){const e=RD.R.L[RD.R.i];if(e)rSan=e.san;radCiz()}}
function radCiz(){const R=RD.R,e=R.L[R.i];$('rsan').replaceChildren(...RD.SAN.map((t,i)=>{const b=el('button',{onclick(){rSan=i;radCiz()}},t,el('small',{textContent:R.L.filter(q=>q.san===i).length||''}));press(b,i===rSan);return b}));
  const L=R.L.filter(q=>q.san===rSan);$('rliste').replaceChildren(...(L.length?L.map(q=>{const d=el('div',{className:'sr'+(q===e?' cal':'')},el('button',{textContent:q.ad,onclick(){RD.cal(R.L.indexOf(q))}}),el('button',{className:'sl',ariaLabel:q.ad+' sil',textContent:'Sil',onclick(){RD.sil(q)}}));return d}):[el('p',{textContent:`${RD.SAN[rSan]} için henüz şarkı yok. “Şarkı ekle”ye bas, telefonundaki ya da bilgisayarındaki ses dosyasını seç. Sanatçının adı dosya adında varsa kendi listesine girer.`})]));
  $('rsim').firstChild.textContent=e?e.ad:'Radyo kapalı';$('rsim').lastChild.textContent=e?RD.SAN[e.san]:'';$('roy').firstChild.innerHTML=R.cal?'<path d="M11 6v20M21 6v20"/>':'<path d="M10 6l16 10-16 10z"/>';press($('rkar'),!!R.kar);$('rses').value=R.ses}
RD.dinle(()=>{const e=RD.simdi();$('rser').hidden=!e;if(e)$('rser').lastChild.textContent=`${e.san}, ${e.ad}`;radyoYaz(e);if(!$('rad').hidden)radCiz();hkGun()});
$('radx').onclick=()=>radAc(0);$('hrad').onclick=()=>{snd.start();radAc(1)};$('rser').onclick=()=>radAc(1);$('roy').onclick=()=>RD.oynat();$('rger').onclick=()=>RD.ileri(-1);$('ril').onclick=()=>RD.ileri(1);$('rkar').onclick=()=>{RD.R.kar=RD.R.kar?0:1;radCiz()};$('rses').oninput=e=>{RD.R.ses=+e.target.value;RD.sesAyar();set.rses=RD.R.ses;save('dc-ayar',set)};RD.R.ses=set.rses??.8;
$('rdos').onchange=async e=>{const F=[...e.target.files];e.target.value='';if(!F.length)return;$('rnot').textContent='Ekleniyor…';const o=await RD.ekle(F,rSan);$('rnot').textContent=o.n?`${o.n} şarkı eklendi.${o.gec?' Bu cihaz dosyayı saklamaya izin vermedi, oyun kapanınca silinir.':''}`:'Bu dosya ses dosyası değil.';if(RD.R.L.length){const y=RD.R.L[RD.R.L.length-1];if(o.n&&!RD.R.L.some(q=>q.san===rSan))rSan=y.san}radCiz()};
/* ---------- Kontroller ---------- */
const loc=e=>window.__ek.d?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
const hold=(id,k,once)=>{const b=$(id),on=v=>{if(!once||v)inp[k]=v;b.classList.toggle('on',!!v)};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}on(1)});for(const x of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(x,()=>on(0));return on};
hold('gas','g');hold('brk','b');hold('hbr','hb');hold('vup','up',1);hold('vdn','dn',1);
{let id=null;const f=e=>{const r=$('kl').offsetLeft+$('kl').offsetWidth+5,L=loc(e)[0]<r;inp.l=L?1:0;inp.r=L?0:1;$('kl').classList.toggle('on',L);$('kr').classList.toggle('on',!L)},u=e=>{if(e.pointerId!==id)return;id=null;inp.l=inp.r=0;$('kl').classList.remove('on');$('kr').classList.remove('on')};
 for(const b of[$('kl'),$('kr')]){b.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{b.setPointerCapture(id)}catch{}f(e)});b.addEventListener('pointermove',e=>{if(e.pointerId===id)f(e)});for(const x of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(x,u)}}
let wId=null,wA=0,wR=0;{const w=$('whl'),an=e=>{const p=loc(e);return Math.atan2(p[1]-(w.offsetTop+w.offsetHeight/2),p[0]-(w.offsetLeft+w.offsetWidth/2))};
 w.addEventListener('pointerdown',e=>{e.preventDefault();wId=e.pointerId;try{w.setPointerCapture(wId)}catch{}wA=an(e);wR=inp.wh*WA});
 w.addEventListener('pointermove',e=>{if(e.pointerId!==wId)return;const a=an(e);wR+=angd(a-wA);wA=a;inp.wh=clamp(wR/WA,-1,1)});for(const x of['pointerup','pointercancel','lostpointercapture'])w.addEventListener(x,e=>{if(e.pointerId===wId)wId=null})}
const KEY={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'g',KeyW:'g',ArrowDown:'b',KeyS:'b',Space:'hb'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=KEY[e.code];if(k&&scr==='hud'){inp[k]=1;e.preventDefault()}if(e.repeat)return;if(scr==='hud'){if(e.code==='KeyC')$('bcam').click();if(e.code==='KeyR')vites();if(e.code==='KeyE')inp.up=1;if(e.code==='KeyZ')sinyal(-1);if(e.code==='KeyX')sinyal(1);if(e.code==='KeyG')sinyal(2);if(e.code==='KeyL')uzunFar();if(e.code==='KeyV')silecek();if(e.code==='KeyN')camBas(e.shiftKey?1:0);if(e.code==='KeyT')arac($('hk').hidden);if(e.code==='KeyO')RD.oynat();if(e.code==='BracketRight')RD.ileri(1);if(e.code==='KeyQ')inp.dn=1}if(e.code==='KeyP'||e.code==='Escape'){if(scr==='hud')pause(true);else if(scr==='pau')pause(false)}});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)inp[k]=0});addEventListener('contextmenu',e=>e.preventDefault());const rel=()=>{for(const k in inp)inp[k]=0};addEventListener('blur',rel);
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')$('hud').classList.add('dok')},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){RD.dur();if(scr==='hud')pause(true);snd.suspend(true)}else snd.suspend(false)});
function pause(v){paused=v;rel();arac(0);radAc(0);if(v)show('pau');else show('hud')}
{const b=$('bhorn');b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');snd.horn(true)});for(const x of['pointerup','pointercancel','pointerleave'])b.addEventListener(x,()=>{b.classList.remove('on');snd.horn(false)})}
addEventListener('keydown',e=>{if(e.code==='KeyH'&&scr==='hud')snd.horn(true)});addEventListener('keyup',e=>{if(e.code==='KeyH')snd.horn(false)});
$('bcam').onclick=()=>{set.kam=(set.kam+1)%4;camS.oa=camS.ob=camS.yon=camS.yt=0;save('dc-ayar',set);say(['Yakın','Uzak','Kaput','İçeriden'][set.kam],.7)};$('vts').addEventListener('pointerdown',e=>{e.preventDefault();vites()});$('bpause').onclick=()=>pause(true);$('pres').onclick=()=>pause(false);$('prst').onclick=$('again').onclick=$('go').onclick=begin;$('phom').onclick=()=>show('home');
$('pset').onclick=()=>{setFrom='pau';show('set')};$('setBack').onclick=()=>show(setFrom);
for(const b of document.querySelectorAll('[data-go]'))b.addEventListener('click',()=>{if(b.dataset.go==='set')setFrom='home';snd.start();show(b.dataset.go)});
// parmakla kaydırılan listeler (döndürülmüş ekranda da doğru yönde çalışsın diye kendimiz yapıyoruz)
let moved=false;for(const s of document.querySelectorAll('.sx,.sy')){const X=s.classList.contains('sx')?0:1,pr=X?'scrollTop':'scrollLeft';let id=null,p0=0,s0=0,v=0,l=0;
  s.addEventListener('pointerdown',e=>{id=e.pointerId;p0=l=loc(e)[X];s0=s[pr];v=0;moved=false});addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const p=loc(e)[X];if(Math.abs(p-p0)>8)moved=true;if(moved)s[pr]=s0+p0-p;v=p-l;l=p});
  for(const x of['pointerup','pointercancel'])addEventListener(x,e=>{if(e.pointerId!==id)return;id=null;const go=()=>{if(Math.abs(v)<.5||id!==null)return;s[pr]-=v;v*=.93;requestAnimationFrame(go)};if(moved)go()});
  s.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);s.addEventListener('wheel',e=>{s[pr]+=e.deltaY||e.deltaX},{passive:true})}
// garajda arabayı parmakla çevirme
{const c=$('c');let id=null,p,p0;c.addEventListener('pointerdown',e=>{if(mode!=='menu')return;id=e.pointerId;p=loc(e);orb.auto=false;orb.drag=true;orb.ta=orb.a});addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const q=loc(e);orb.ta-=(q[0]-p[0])*.008;orb.a=orb.ta;orb.h=clamp(orb.h+(q[1]-p[1])*.008,-.8,2);p=q});for(const x of['pointerup','pointercancel'])addEventListener(x,e=>{if(e.pointerId===id){id=null;orb.drag=false}})}

// arabadan inince yürüme çubuğu
{const j=$('joy'),n=j.firstElementChild;let id=null;const o=e=>{const[x,y]=loc(e),W=j.offsetWidth/2,cx=j.offsetLeft+W,cy=j.offsetTop+W;let a=(x-cx)/(W*.72),b=-(y-cy)/(W*.72);const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}MZ.jx=a;MZ.jy=b;n.style.transform=`translate(${a*W*.55}px,${-b*W*.55}px)`};j.addEventListener('pointerdown',e=>{id=e.pointerId;e.preventDefault();e.stopPropagation();o(e)});addEventListener('pointermove',e=>{if(e.pointerId===id)o(e)});for(const x of['pointerup','pointercancel'])addEventListener(x,e=>{if(e.pointerId===id){id=null;MZ.jx=MZ.jy=0;n.style.transform=''}})}
// sürerken boş yere basıp sürükleyince arabanın etrafına bakılır, bırakınca kamera geri döner
{const c=$('c');let id=null,p,p0;c.addEventListener('pointerdown',e=>{if(mode==='menu'||scr!=='hud')return;id=e.pointerId;p=p0=loc(e);camS.ok=0;if(MZ.ac)camS.tut=1});addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const q=loc(e);if(MZ.ac){MZ.ty-=(q[0]-p[0])*-.0052*-1;if(MZ.dis===2)MZ.tp=clamp(MZ.tp+(q[1]-p[1])*.0042,-.22,1.3);else{MZ.ty=MZ.dis?MZ.ty:clamp(MZ.ty,-2.15,2.15);MZ.tp=clamp(MZ.tp-(q[1]-p[1])*.0042,MZ.dis?-1.1:-.85,1.15)}p=q;return}// sürerken kamera kilitlidir: belirgin bir yana kaydırma o yana 2 saniye baktırır, sonra öne döner
  if(mode==='end'){p=q;return}if(set.kam<2){camS.tut=1;camS.oa=angd((camS.oa||0)-(q[0]-p[0])*.0068);camS.ob=clamp((camS.ob||0)+(q[1]-p[1])*.0052,-.14,1.25);p=q;return}
  /* içeride: her kaydırma bir adım çevirir. Sağa bakarken sola kaydırınca önce öne döner */
  if(set.kam!==3)return;const dx=q[0]-p0[0],dy=q[1]-p0[1];if(!camS.ok&&Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)*1.2){camS.ok=1;const y=dx>0?1:-1,o=camS.yon||0;camS.yon=o===-y?0:y;camS.yt=camS.yon?2.4:0}p=q});for(const x of['pointerup','pointercancel'])addEventListener(x,e=>{if(e.pointerId===id){id=null;camS.tut=0;camS.bk=1.4}})}

/* dışarıdan bakarken iki parmakla ya da fare tekeriyle yaklaşılır */
{const c=$('c'),P=new Map();let d0=0;const ar=()=>{const[a,b]=[...P.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};c.addEventListener('pointerdown',e=>{P.set(e.pointerId,loc(e));if(P.size===2)d0=ar()});addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,loc(e));if(P.size!==2||!(MZ.ac&&MZ.dis===2))return;const d=ar();if(d0>10)MZ.uz=clamp((MZ.uz||6)*d0/d,2.9,16);d0=d});for(const x of['pointerup','pointercancel'])addEventListener(x,e=>P.delete(e.pointerId));c.addEventListener('wheel',e=>{if(MZ.ac&&MZ.dis===2)MZ.uz=clamp((MZ.uz||6)*Math.exp(e.deltaY*.0012),2.9,16)},{passive:true})}
const _sr={};function sigSr(){const d=IC.inside()?.userData;if(!d||!d.elU||!me.car.S)return null;_sr.body=me.car.body;_sr.S=me.car.S;_sr.eye=d.eye;_sr.acik=me.car.S.acik||ACIK.has(me.car.S.id)?1:CAM.v[0];_sr.kol=set.sgk!==0;_sr.sur=d.sur;_sr.don=d.sm;_sr.U=d.elU;return _sr}
const ACIK=new Set(['spi','mustang65']);
/* ---------- Çizim döngüsü ---------- */
const cp0=new THREE.Vector3(),cv=new THREE.Vector3(),WC=new THREE.Color(0xfff0d8),TC=new THREE.Color(0xffb884),GC=new THREE.Color(0xf2f5ff);
function draw(t,dt){if(HT&&op)rakimBagla();camera(dt,t);const menu=mode==='menu';
  cv.copy(cam.position).sub(cp0);if(cv.length()>8)cv.set(0,0,0);cp0.copy(cam.position);const ru=rain.m.uniforms;if(dt>0)ru.vel.value.lerp(cv.multiplyScalar(1/dt),.25);
  U.time.value=t%600;if(op&&!menu)keyif(paused?0:dt,cam,(MZ.ac?!MZ.dis:set.kam===3)&&mode!=='end',sigSr());rain.off.x+=dt*1.2;rain.off.y-=dt*19;rain.off.z+=dt*.5;ru.off.value.copy(rain.off);
  if(op&&!menu&&!paused&&dt>0){const d=OW.D;d.ruK.value=hv.ruz;
   // fırtınada rüzgâr arabayı yana iter, arada sağanak gibi yüklenir
   if(hv.ruz>.25&&mode==='race'&&!MZ.ac){const q=t,es=hv.ruz*hv.ruz*(.45+.55*Math.max(0,Math.sin(q*.61)*Math.sin(q*1.37+1)+.35*Math.sin(q*3.1))),v=clamp(Math.abs(me.vx)/18,0,1),a=Math.cos(me.h)*.94-Math.sin(me.h)*.34;me.x+=.94*es*v*dt*.55;me.z+=.34*es*v*dt*.55;me.qv+=a*es*v*dt*1.1;shake=Math.max(shake,es*v*.06)}
   // şimşek: kısa çakma, biraz sonra gök gürültüsü
   if(hv.i===5&&!kis){if((hv.ft-=dt)<0){hv.ft=5+Math.random()*9;hv.fl=1;hv.gr=.5+Math.random()*2.2}hv.fl*=Math.exp(-dt*(Math.random()<.25?2:9));if(hv.fl>.25&&Math.random()<dt*9)hv.fl=1;if(hv.gr>0&&(hv.gr-=dt)<=0)snd.gok?.();comp.renderer.toneMappingExposure=(OW.HV.P?.ex||1)*(1+hv.fl*(OW.HV.saat===2?5:1.6))}}
  OW.huzme.visible=!menu&&op;const gx=menu?GAR.x:0;U.hp.value.set(me.x+gx+Math.sin(me.h)*2.2,0,me.z+Math.cos(me.h)*2.2);U.hd.value.set(Math.sin(me.h),Math.cos(me.h));scene.userData.sky.position.set(cam.position.x,0,cam.position.z);
  if(menu){[[-4.5,-3],[4.5,-3],[-4.5,3.5],[4.5,3.5]].forEach((p,i)=>{garajLamba(i,lampL[i])});ru.amt.value=0}
  else if(op){ru.amt.value=wet?(OW.HV.saat===0?.75:1)*(.55+1.1*hv.yag):0;if((lnT-=dt)<=0){lnT=.12;ln=OW.lampsO.map((p,i)=>[i,(p.x-me.x)**2+(p.z-me.z)**2]).filter(q=>q[1]<2500).sort((a,b)=>a[1]-b[1]).slice(0,4).map(q=>q[0])}const used=new Set();for(let i=0;i<4;i++){const L=lampL[i];if(!ln.includes(L.userData.id))L.userData.id=-1;else used.add(L.userData.id)}const fr=ln.filter(i=>!used.has(i));for(let i=0;i<4;i++){const L=lampL[i];if(L.userData.id<0||L.userData.id===undefined)L.userData.id=fr.length?fr.shift():-1;const p=OW.lampsO[L.userData.id];if(!p){L.intensity=0;continue}L.position.copy(p);L.color.copy(TC);const al=p.y-(me.gy||0)<10;L.intensity=(al?46:kis?78:200)*(OW.HV.P?OW.HV.P.lamp:0)*smooth(48,14,Math.hypot(p.x-me.x,p.z-me.z));OW.D.lmp.value[i].set(p.x,p.y,p.z,al?L.intensity*.42:0)}
    {const k=Math.atan2(look.x-cam.position.x,look.z-cam.position.z);OW.drawTraffic(cam.position,k,set.kam===3||MZ.ac)};OW.skyO.position.copy(cam.position);OW.kamU.value.copy(cam.position);OW.agacGuncelle();OW.kareler(cam.position);for(const c of all)if(!c.me){const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);c.car.g.visible=d>2.7&&d<520}me.car.g.visible=true}
  else{const s=wrap(me.s),k=Math.floor(s/(LAMP/2)),tn=smooth(TUN[0]-6,TUN[0]+6,s)*smooth(TUN[1]+6,TUN[1]-6,s);ru.amt.value=wet?1-tn:0;for(let i=0;i<4;i++){const id=((k-1+i)%lamps.length+lamps.length)%lamps.length,L=lampL[id%4];L.position.copy(lamps[id]);const d=Math.hypot(L.position.x-me.x,L.position.z-me.z),tl=lamps[id].y<6;L.color.copy(tl?TC:WC);L.intensity=(tl?70:150)*smooth(30,8,d)}
    for(const c of all)if(!c.me)c.car.g.visible=Math.hypot(c.x-cam.position.x,c.z-cam.position.z)>2.7;me.car.g.visible=true}
  if(!menu)ortam(dt);U.yag.value=!menu&&op&&wet?1:0;if(dt>0||menu)isiklar(dt||.016);if(dt>0&&!menu){camAdim(dt);IC.karCam(dt,op&&kis?hv.yag:0,silAc(),Math.abs(me.vx),CAM.v)}bloom.strength=menu?.20:.42;spray.step(dt);sparks.step(dt);const sp=clamp(Math.abs(me.vx)/76,0,1);duman.m.uniforms.sc.value=view.h*renderer_r()*.95;lens.uniforms.k.value=menu||MZ.ac?0:[0,.07,.17][set.hiz]*Math.pow(sp,1.7);lens.uniforms.time.value=t%10;const inn=!menu&&(MZ.ac?!MZ.dis:set.kam===3)&&mode!=='end';if(me.car.aynC)me.car.aynC.visible=!inn||!IC.inside()?.userData.yeni;if(me.car.dsil){me.car.dsil.visible=!inn;if(!inn)me.car.dsil.userData.gun(Math.min(dt,.05),!menu&&op&&silAc())}if(inn){lens.uniforms.k.value*=.30;const nt=1,h=op?[13,19,23][OW.HV.saat|0]:22,m0=op?[20,42,8][OW.HV.saat|0]:30,mm=m0+Math.floor(race/60);IC.update(me,TT,dt,{rough,cam:CAM.v,gz:mode==='race'||mode==='end'?I.g||0:inp.g||0,fr:mode==='race'||mode==='end'?I.b||0:1,elle:!!set.vit,night:op?(OW.HV.P&&OW.HV.P.lamp>.4?1:0):nt,day:op?[1,.4,.08][OW.HV.saat|0]:.08,rain:Math.min(1,ru.amt.value),kar:kis?hv.yag:0,soguk:hv.sog,ort:iO,isk:iI,sil:silM,sol:isk.sol,sag:isk.sag,far:isk.kisa,uzun:isk.uzun,ses:v=>snd.silgi(v),as:set.yrd,saat:`${String((h+Math.floor(mm/60))%24).padStart(2,'0')}:${String(mm%60).padStart(2,'0')}`,der:(kis?[-2,-8,-15,-25][hv.sog]-(OW.HV.saat===2?3:0):(hv.mev===2?12:24)-(wet?6:hv.i?4:0)-(OW.HV.saat===2?6:0))+'°C',map:$('map'),yer:op?OW.yerAdi(me):'Gece pisti'});if(Q.tier<4&&dt>0)IC.mirrorView(cam,Q.tier>1?3:2)}else IC.cabL.intensity=0;
  if(op&&!menu){OW.oyuncuGolge(me,me.car.S);const P=OW.HV.P,gc=P?clamp(P.lamp*1.1+(hv.i===5?.35:0),0,1):0;ISK.bas();if(!inn||MZ.ac&&MZ.dis)arabaIsik(me,gc);for(const c of all)if(!c.me&&Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<420)arabaIsik(c,gc);if(Q.tier<5)OW.trafikIsik(cam.position,gc);ISK.bit(view.h*renderer_r()*(1/Math.tan(cam.fov*.00873))*.5,P?P.d:0);OW.huzme.kur()}if(op)bloom.strength=OW.HV.P?lerp(.16,.42,OW.HV.P.lamp):.2;golge(me.x,me.z,me.h,!menu&&set.golge!==0&&Q.tier<5,op&&!menu?me.gy||0:0);{const s=Math.sin(me.h),k=Math.cos(me.h),e=Math.sin((me.gp||0)+me.p)+.035,CS=me.car.S;U.hp3.value.set(me.x+s*(CS.hl-.1),(op?me.gy||0:0)+.66,me.z+k*(CS.hl-.1));U.hd3.value.set(s,-e,k).normalize();if(!op||menu)U.farK.value=0}if(op&&!menu){OW.karY.material.uniforms.off.value.set(0,0,0);OW.karY.material.uniforms.vel.value.copy(ru.vel.value);OW.karY.material.uniforms.sc.value=view.h*renderer_r()*1.0;if((rs.akis||MZ.ac&&MZ.hizli)&&!paused&&!bekle&&dt>0)OW.akit(dt/(MZ.ac&&MZ.hizli?26:170))}
  {const s=lens.uniforms.sp.value;s.z=0;if(op&&!menu&&gol.sun){cv.copy(cam.position).addScaledVector(gol.dir,800).project(cam);if(cv.z<1&&Math.abs(cv.x)<1.25&&Math.abs(cv.y)<1.25)s.set(cv.x*.5+.5,cv.y*.5+.5,gol.sun,cam.aspect)}}if(!op||menu||wet)mirror();if(op)KY.karKare(me.x,me.z,me.h,me.car.S,!menu&&Q.tier<4,cam.position);comp.render(dt);kup(me.x,(me.gy||0)+1.0,me.z,op&&!menu&&(!inn||wet||kis),inn)}
let ln=[],lnT=0,dgT=0;
/* camdaki kar, damla ve arabanın içi için o anki ortam ışığı ve geçilen yol lambasının ışığı */
const iO=new THREE.Color(.3,.3,.3),iI=new THREE.Color(0,0,0);let lsT=0;
function ortam(dt){if(!op){iO.setRGB(.05,.055,.07);iI.setRGB(.16,.10,.05);return}const D=OW.D,a=D.amb.value,s=D.sunC.value;iO.setRGB(a.r*1.9+s.r*.42+.004,a.g*1.9+s.g*.42+.005,a.b*1.9+s.b*.42+.007);
  let q=0;if(Math.abs(me.lat||0)<30)for(const i of ln){const p=OW.lampsO[i];if(!p)continue;const d=(p.x-cam.position.x)**2+(p.z-cam.position.z)**2;q+=Math.exp(-d/190)}q*=(OW.HV.P?OW.HV.P.lamp:0)*.34;iI.setRGB(q,q*.62,q*.30);OW.karY.material.uniforms.isk.value.copy(iI);if((lsT-=dt)<=0){lsT=.08;const k=Math.atan2(look.x-cam.position.x,look.z-cam.position.z);OW.lambaSec(cam.position,k)}}
let BP=null;let last=0,ft=16,cool=4,kDen=0,kSon=0,dU=16.7,dF=0;let yuks=0,yukN=0,isin=6;const kalY=()=>{try{localStorage.setItem('dc-kal3',Q.tier)}catch{}};try{const k=+localStorage.getItem('dc-kal3');if(!set.kal&&k>Q.tier&&k<TIER.length)Q.tier=Math.max(1,k-1)}catch{}
function frame(ms){requestAnimationFrame(frame);const raw=ms-last;last=ms;if(raw<=0||raw>1500)return;let dt=Math.min(raw/1000,.05);
  /* tek tük takılan kareler (yükleme, ilk çizim) ölçüye girmez; yoksa görüntü boşuna bozulurdu */
  if(bekle||paused||document.hidden)isin=5;else isin-=raw/1000;if(raw<70)ft=lerp(ft,raw,.04);cool-=raw/1000;if(!set.kal&&cool<0&&isin<0){
    if(ft<17.6&&Q.tier>1&&yukN<2){if((yuks+=raw/1000)>14){yuks=0;yukN++;kDen=0;Q.tier--;size();cool=5;kalY();return}}else if(ft>18.5)yuks=0;
    if(kDen&&ft>kDen*.94&&kDen>24){kSon=Q.tier=Math.max(0,Q.tier-1);kDen=0;size();cool=1e9;kalY()}                          // düşürmek fark etmediyse (telefon 30 karede sabitse) geri al
    else if(ft>21.5&&Q.tier<TIER.length-1){kDen=ft;Q.tier++;size();cool=3.4;yuks=0;kalY()}else kDen=0}
  // ekrana geliş süresi dalgalansa da araba eşit adımla ilerler
  dU+=(raw-dU)*.12;dF+=raw-dU;const dE=Math.max(-4,Math.min(4,dF*.12));dF-=dE;dt=Math.min(Math.max(1,Math.abs(raw-dU)>40?raw:dU+dE)/1000,.05);
  if(set.kon===1&&wId===null)inp.wh=Math.abs(inp.wh)<.01?0:inp.wh*Math.exp(-dt*9);
  BP?.kare(dt,raw);
  if(paused||bekle)dt=0;else{const n=Math.ceil(dt/.017);for(let i=0;i<n;i++)sim(dt/n)}
  if(TT)snd.update(!paused&&!bekle&&mode!=='menu',me,TT,mode==='end'?.2:inp.g||set.oto&&mode==='race'&&!inp.b?1:0,{rain:wet&&!(!op&&inTun(wrap(me.s||0)))?1:0,rough,inside:(MZ.ac?!MZ.dis:set.kam===3)&&CAM.v[0]<.45,acik:(set.kam===3?Math.max(CAM.v[0],CAM.v[1]*.6):0),wet,pass:op?passV:0});
  RD.sesAyar((MZ.ac?!MZ.dis:set.kam===3)||mode==='menu'?1:0,(MZ.ac?!MZ.dis:set.kam===3)?0:Math.max(CAM.v[0],CAM.v[1]),paused?1:0);if((dgT-=raw)<0){dgT=400;const a=op&&!paused&&!bekle&&mode!=='menu',P=OW.HV.P,ge=P?P.lamp:0,ds=MZ.ac?(MZ.dis?1:.55):.35*smooth(14,2,Math.abs(me.vx)),dg=Math.hypot(me.x-OW.GC[0],me.z-OW.GC[1]);snd.doga(a&&!kis&&!wet?{kus:ds*(1-ge)*.55,cir:ds*ge*.40,gol:ds*smooth(520,300,dg)*.5}:{})}
  draw(ms/1000,dt);if(mode!=='menu'){gauge();drawWheel();if((hudT-=raw)<0){hudT=90;hud()}}}

function fit(){view.w=window.__ek.W;view.h=window.__ek.H;size()}
addEventListener('resize',()=>{window.yerlestir();fit()});
fit();applySet();await new Promise(r=>setTimeout(r,30));show('home');if(!GERI)await Promise.race([me.car.hazir,new Promise(r=>setTimeout(r,25000))]).catch(()=>{});sim(.016);draw(0,.016);$('load').hidden=true;window.__ok=true;if(GERI)setTimeout(begin,60);setTimeout(sirala,1200);
window.oyun={trafficMesh,camAc(v){CAM.t[0]=v;hkGun()},isikDene(){const P=OW.HV.P,gc=P?clamp(P.lamp*1.1,0,1):0;ISK.bas();arabaIsik(me,gc);OW.trafikIsik(cam.position,gc);ISK.bit(view.h*renderer_r()*(1/Math.tan(cam.fov*.00873))*.5,P?P.d:0)},hv,surucu,MODELS,orb,show,OW,KY,adim(dt){camera(dt,0);spray.step(dt);sparks.step(dt);keyif(dt,cam,MZ.ac?!MZ.dis:set.kam===3,sigSr())},MZ,SG,mzAc,sigara,U,Q,IC,camera,get op(){return op},get mk(){return mkP},me,ai,inp,sim,yol,vites,isk,sinyal,uzunFar,silecek,get geri(){return geri},get all(){return all},draw,show,begin,set,rs,own,cfg,pickCar,orb,hud,gauge,drawWheel,cam,comp,mirror,vC:()=>vC,track:{P,T,K,LEN,DS},put,get TT(){return TT},get mode(){return mode},camS,pause,say,vites,get scr(){return scr},get paused(){return paused},get rough(){return rough},get shake(){return shake},korna:v=>snd.horn(v),mzSinir:()=>MZ.dis?9:1.5};
BP=pcKur(window.oyun);window.oyun.BP=BP;
requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame)});

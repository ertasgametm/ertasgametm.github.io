// Bilgisayar: klavye kısayolları, fareyle direksiyon, oyun kolu, direksiyon seti, tam ekran, menülerde yön tuşları.
export const PC=!!window.SURUM?.pc||matchMedia('(hover:hover) and (pointer:fine)').matches;
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),egri=(x,b,e)=>Math.abs(x)<b?0:Math.sign(x)*Math.pow((Math.abs(x)-b)/(1-b),e);
const TUS=[['W  ya da  ↑','Gaz'],['S  ya da  ↓','Fren'],['A D  ya da  ← →','Direksiyon'],['Boşluk','El freni / drift'],['R','D ve R vitesi (dururken)'],['C','Kamera'],['B','Arkaya bak (basılı tut)'],['H','Korna'],['M','Manzarayı izle (dururken)'],['E  Q','Elle viteste büyüt / küçült'],['Z  X  G','Sol sinyal, sağ sinyal, dörtlü'],['L','Uzun far'],['V','Silecek'],['F','Tam ekran'],['Esc','Durdur / geri'],['F1','Bu liste']];
const KOL=[['Sol çubuk','Direksiyon'],['RT / R2','Gaz'],['LT / L2','Fren'],['A / çarpı','El freni / drift'],['B / daire','Arkaya bak'],['X / kare','D ve R vitesi (dururken)'],['Y / üçgen','Kamera'],['RB  LB','Elle viteste büyüt / küçült'],['Sol çubuğa bas','Korna'],['Yön yukarı','Manzarayı izle (dururken)'],['Yön sol / sağ','Sinyal'],['Yön aşağı','Uzun far'],['Start','Durdur']];
const css=`.pc #map{width:140px;height:140px;top:78px}.pc #spd{left:168px;top:136px;font-size:46px}.pc #spd small{font-size:18px}.pc #hud #ht button{cursor:pointer}
#tusl{position:absolute;inset:0;background:rgba(6,8,11,.975);z-index:9;display:flex;flex-direction:column;padding:22px 34px}#tusl h2{font-size:34px;margin-bottom:12px}#tusl .ik{display:grid;grid-template-columns:1fr 1fr;gap:0 48px;flex:1;min-height:0}#tusl .ik div{display:flex;justify-content:space-between;gap:20px;padding:2px 0;border-bottom:1px solid var(--line);font-size:17px}#tusl b{font-weight:700;white-space:nowrap}#tusl span{color:var(--dim);text-align:right}#tusl h3{margin:0 0 4px;font-size:20px}#tusl .btn{align-self:flex-start;margin-top:14px;min-width:170px;height:48px}
#ipuc{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:19px;font-weight:700;transition:opacity .6s;pointer-events:none}
#dset{position:absolute;inset:0;background:rgba(6,8,11,.92);z-index:10;display:grid;place-content:center;justify-items:center;text-align:center;gap:14px}#dset h2{font-size:38px}#dset p{margin:0;font-size:21px;color:var(--dim);max-width:640px}`;

export function kur(o){
  const E=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e},app=$('app'),inp=o.inp;document.head.append(E('style',{textContent:css}));
  if(PC)document.body.classList.add('pc');
  const olcek=()=>{if(PC){const z=clamp(window.__ek.H/800,.85,2.6);for(const s of document.querySelectorAll('.scr'))s.style.zoom=z}};olcek();addEventListener('resize',olcek);

  /* ---------- tuş listesi ---------- */
  let L=null;function liste(){if(L){L.remove();L=null;return}if(o.scr==='hud')o.pause(true);const s=(h,T)=>E('section',{},E('h3',{textContent:h}),...T.map(([a,b])=>E('div',{},E('b',{textContent:a}),E('span',{textContent:b}))));L=E('div',{id:'tusl'},E('h2',{textContent:'Tuşlar'}),E('div',{className:'ik'},s('Klavye',TUS),s('Oyun kolu',KOL)),E('button',{className:'btn red',textContent:'Kapat',onclick:liste}));if(PC)L.style.zoom=clamp(window.__ek.H/800,.85,2.6);app.append(L);L.lastChild.focus()}
  if(PC){const b=E('button',{className:'btn',textContent:'Tuşlar',onclick:liste});$('pau').insertBefore(b,$('phom'))}
  let ip=null;function ipucu(){ip?.remove();const k=pad()&&son==='kol';ip=E('div',{id:'ipuc',textContent:k?'RT gaz · LT fren · A el freni · Y kamera · F1 bütün tuşlar':'W gaz · S fren · A D direksiyon · Boşluk el freni · C kamera · F1 bütün tuşlar'});$('hud').append(ip);const q=ip;setTimeout(()=>q.style.opacity=0,7000);setTimeout(()=>q.remove(),7800)}
  const tam=()=>{const d=document;if(d.fullscreenElement)d.exitFullscreen?.();else d.documentElement.requestFullscreen?.().catch(()=>o.say('Tam ekran için F11 tuşuna bas',1.6))};
  if(PC){const b=E('button',{textContent:'Tam ekran',onclick:tam});document.querySelector('#home nav').append(b)}
  if(PC&&window.SURUM?.acik&&location.protocol==='https:')document.querySelector('#home nav').append(E('button',{textContent:'Windows için indir',onclick(){location.href='indir/Derdine-car-e-Windows.exe'}}));

  /* ---------- menülerde gezinme ---------- */
  const ekran=()=>L||D||$(o.scr==='hud'&&!$('mzb').hidden?'mzb':o.scr),dug=()=>[...ekran().querySelectorAll('button,input')].filter(b=>!b.disabled&&b.offsetParent!==null&&b.getClientRects().length);
  function gez(x,y){const B=dug();if(!B.length)return;const a=document.activeElement;if(!B.includes(a)){B[0].focus({focusVisible:true});return}const r=a.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;let en=1e9,s=null;for(const b of B){if(b===a)continue;const q=b.getBoundingClientRect(),dx=(q.left+q.right)/2-cx,dy=(q.top+q.bottom)/2-cy,f=dx*x+dy*y,l=Math.abs(dx*y)+Math.abs(dy*x);if(f<6)continue;const u=f+l*2.4;if(u<en){en=u;s=b}}if(s){s.focus({focusVisible:true});s.scrollIntoView?.({block:'nearest',inline:'nearest'})}}
  function geri(){if(D)return dKapat();if(L)return liste();const s=o.scr;if(s==='pau')o.pause(false);else if(s==='hud'){if(o.MZ.ac)o.mzAc(0);else o.pause(true)}else if(s==='set')$('setBack').click();else if(s!=='home')$(s).querySelector('[data-go=home]')?.click()}

  /* ---------- klavye ---------- */
  let bak=0;const arka=v=>{bak=v;o.camS.tut=v?1:0;o.camS.oa=v?Math.PI:0;if(v)o.camS.bk=0};
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;son='klavye';const s=o.scr,c=e.code;if(D){if(c==='Enter'||c==='Space'){e.preventDefault();dIleri()}else if(c==='Escape')dKapat();e.stopImmediatePropagation();return}
    if(c==='F1'){e.preventDefault();if(!e.repeat)liste();return}
    if(c==='KeyF'&&!e.repeat){tam();return}
    if(c==='Escape'&&(L||s!=='hud'&&s!=='pau'||o.MZ.ac)){e.stopImmediatePropagation();if(!e.repeat)geri();return}
    if(L){e.stopImmediatePropagation();if(c==='Enter'||c==='Space')return;}
    if(s==='hud'&&!o.MZ.ac&&!L){if(c==='KeyB'&&!e.repeat)arka(1);if(c==='KeyM'&&!e.repeat&&!$('bmz').hidden)$('bmz').click();return}
    const y={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[c];if(y){e.preventDefault();e.stopImmediatePropagation();gez(...y)}},true);
  addEventListener('keyup',e=>{if(e.code==='KeyB'&&bak)arka(0)});

  /* ---------- fareyle direksiyon: sol tuş gaz, sağ tuş fren ---------- */
  let fx=null;const fare=()=>PC&&o.set.pcd===1&&o.scr==='hud'&&!o.MZ.ac;
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse')fx=(e.clientX/innerWidth-.5)/.36});
  $('c').addEventListener('pointerdown',e=>{if(!fare()||e.pointerType!=='mouse')return;e.stopImmediatePropagation();inp[e.button===2?'b':'g']=1},true);
  addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&PC&&o.set.pcd===1){if(e.button===2)inp.b=0;else if(e.button===0)inp.g=0}},true);
  addEventListener('mousedown',e=>{if(fare()&&e.target===$('c')&&e.button===2)inp.b=1});addEventListener('mouseup',e=>{if(e.button===2&&o.set.pcd===1)inp.b=0});

  /* ---------- oyun kolu ve direksiyon seti ---------- */
  let son='klavye',on={},gz=0,fr=0,ger=0,tkr=0,tit=0,dk=null;try{dk=JSON.parse(localStorage.getItem('dc-dset'))}catch{}
  const hep=()=>[...(navigator.getGamepads?.()||[])].filter(Boolean),pad=()=>{const P=hep();return P.find(p=>dk&&p.id===dk.id)||P.find(p=>p.mapping==='standard')||P[0]};
  let D=null,dA=0,dB=null,dR={};const ADM=[['Direksiyonu ortala','Ayağını pedallardan çek. Hazır olunca Enter’a bas.'],['Direksiyonu sağa çevir','Sürerken en çok çevireceğin yere kadar sağa çevir, öyle tutarken Enter’a bas.'],['Gaza sonuna kadar bas','Basılı tutarken Enter’a bas.'],['Frene sonuna kadar bas','Basılı tutarken Enter’a bas.']];
  function dYaz(){D.replaceChildren(E('h2',{textContent:ADM[dA][0]}),E('p',{textContent:ADM[dA][1]}),E('p',{textContent:`${dA+1} / 4 · Vazgeçmek için Esc`}))}
  function dBasla(){const p=pad();if(!p){o.say?.('Bağlı direksiyon bulunamadı',1.6);return false}D=E('div',{id:'dset'});app.append(D);document.activeElement?.blur();dA=0;dR={id:p.id};dYaz();return true}
  function dKapat(){D?.remove();D=null}
  function dIleri(){const p=pad();if(!p)return dKapat();const A=[...p.axes,...p.buttons.map(b=>b.value)];if(dA===0)dB=A;else{let k=-1,m=.35;A.forEach((v,i)=>{if(dA>1&&i===dR.st?.[0]||dA===3&&i===dR.g[0]&&Math.abs(v-dR.g[2])>.1&&A.some((w,j)=>j!==i&&j!==dR.st[0]&&Math.abs(w-dB[j])>.35))return;const f=Math.abs(v-dB[i]);if(f>m){m=f;k=i}});if(k<0){D.children[1].textContent='Hareket algılanmadı. Tekrar dene, tutarken Enter’a bas.';return}dR[['','st','g','b'][dA]]=[k,dB[k],A[k]]}
    if(++dA>3){dk=dR;try{localStorage.setItem('dc-dset',JSON.stringify(dk))}catch{}dKapat();return}dYaz()}
  const ok=(p,[i,a,b],iki)=>{const v=i<p.axes.length?p.axes[i]:p.buttons[i-p.axes.length]?.value||0;return clamp((v-a)/(b-a),iki?-1:0,1)};
  const K={liste,ipucu,dset:dBasla,PC,
    kare(dt,ms){                                     // her karede bir kez
      inp.ax=null;if(fare()&&fx!==null)inp.ax=egri(clamp(fx,-1,1),.03,1.25);const p=pad();if(!p)return;const st=p.mapping==='standard',set=dk&&p.id===dk.id,B=i=>!!p.buttons[i]?.pressed,bir=(i,f)=>{if(B(i)&&!on[i]){son='kol';f()}on[i]=B(i)};
      const ax=set?ok(p,dk.st,1):egri(p.axes[0]||0,st?.11:.02,st?1.5:1.05),g=set?ok(p,dk.g):st?p.buttons[7]?.value||0:0,b=set?ok(p,dk.b):st?p.buttons[6]?.value||0:0;
      if(Math.abs(ax)>.05||g>.05)son='kol';
      if(o.scr==='hud'&&!o.paused&&!o.MZ.ac){
        if(Math.abs(ax)>.002||son==='kol'&&!fare())inp.ax=ax;
        if(g>.04){inp.g=g;gz=1}else if(gz){inp.g=0;gz=0}if(b>.04){inp.b=b;fr=1}else if(fr){inp.b=0;fr=0}
        if(st){if(B(0)){inp.hb=1;ger=1}else if(ger){inp.hb=0;ger=0}if(B(1)!==!!on.b1){arka(B(1)?1:0)}on.b1=B(1);on[0]=B(0);on[1]=B(1);bir(2,()=>o.vites());bir(3,()=>$('bcam').click());bir(5,()=>inp.up=1);bir(4,()=>inp.dn=1);bir(9,()=>o.pause(true));bir(12,()=>{if(!$('bmz').hidden)$('bmz').click()});bir(14,()=>o.sinyal(-1));bir(15,()=>o.sinyal(1));bir(13,()=>o.uzunFar());if(B(10)!==!!on.kr){o.korna(B(10))}on.kr=B(10);
          if((tit-=ms)<0){tit=90;const m=o.me,q=clamp((m.abs>.5?.35:0)+Math.max(0,m.spin-.25)*.6+(o.rough||0)*.35+(o.shake||0)*.5,0,1);if(q>.04&&p.vibrationActuator?.playEffect)p.vibrationActuator.playEffect('dual-rumble',{duration:110,strongMagnitude:q*.6,weakMagnitude:q}).catch(()=>{})}}
        else if(!set&&!on.uy){on.uy=1;o.say('Ayarlar’dan direksiyon setini tanıt',2.4)}
      }else if(st){if(gz||fr){inp.g=inp.b=0;gz=fr=0}if(o.MZ.ac&&o.scr==='hud'){o.MZ.ty=clamp(o.MZ.ty-egri(p.axes[2]||0,.12,1.4)*dt*1.8-egri(p.axes[0]||0,.2,1.4)*0,-o.mzSinir(),o.mzSinir());o.MZ.tp=clamp(o.MZ.tp-egri(p.axes[3]||0,.12,1.4)*dt*1.1,-.5,.6)}
        const x=B(14)||p.axes[0]<-.55?-1:B(15)||p.axes[0]>.55?1:0,y=B(12)||p.axes[1]<-.55?-1:B(13)||p.axes[1]>.55?1:0;if(x||y){son='kol';if((tkr-=ms)<=0){tkr=on.yn?130:340;on.yn=1;y?gez(0,y):gez(x,0)}}else{tkr=0;on.yn=0}
        bir(0,()=>{const a=document.activeElement;if(dug().includes(a))a.click();else gez(0,1)});bir(1,geri);bir(9,()=>o.scr==='pau'?o.pause(false):o.scr==='setup'?$('go').click():0);if(o.scr==='gar'){bir(4,()=>$('gp').click());bir(5,()=>$('gn').click())}for(const i of[2,3,10,12,13,14,15])on[i]=B(i)}
      else{on[9]=B(9)}}};
  return K}

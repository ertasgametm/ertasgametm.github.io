// Arabanın radyosu: sanatçı sanatçı liste. Şarkıları kullanıcı kendi telefonundan ya da bilgisayarından ekler; dosyalar cihazda kalır.
import {radyoYol,radyoYenile} from './audio.js';
export const SAN=['Uygar Doğanay','Engin Nurşani','Azer Bülbül','Ahmet Kaya','Diğer'];
const sade=s=>s.toLocaleLowerCase('tr').replace(/[ığüşöçâî]/g,c=>({'ı':'i','ğ':'g','ü':'u','ş':'s','ö':'o','ç':'c','â':'a','î':'i'})[c]).replace(/[^a-z0-9]+/g,' ').trim();
export const R={L:[],i:-1,cal:0,ses:.8,kar:0,hazir:0};let fn=()=>{},db=null;export const dinle=f=>{fn=f};
const ac=()=>new Promise(r=>{try{const q=indexedDB.open('dc-radyo',1);q.onupgradeneeded=()=>q.result.createObjectStore('s',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>r(null)}catch{r(null)}});
const is=(m,f)=>new Promise(r=>{if(!db)return r(null);try{const t=db.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>r(q?.result??1);t.onerror=t.onabort=()=>r(null)}catch{r(null)}});
const diz=()=>R.L.sort((a,b)=>a.san-b.san||a.sira-b.sira);
export const hazir=(async()=>{db=await ac();const L=await is('readonly',s=>s.getAll());if(Array.isArray(L))R.L=L;diz();R.hazir=1;fn()})();
/* dosya adından sanatçı ve şarkı adı çıkarılır */
const coz=(ad,san)=>{let t=ad.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/_/g,' ').replace(/\s*[\[(](official|video|audio|lyric|hd|4k|mp3|320|128)[^\])]*[\])]/gi,'').replace(/^\s*\d{1,2}[\s.\-]+/,'').trim();const k=sade(t);SAN.forEach((s,i)=>{if(i<4&&(k.includes(sade(s))||k.replace(/ /g,'').includes(sade(s).replace(/ /g,''))))san=i});if(san<4){const s=sade(SAN[san]),p=t.split(/\s+[-–—|]\s+/);if(p.length>1)t=p.filter(x=>!sade(x).includes(s)).join(' - ')||t}return[t.slice(0,70)||'Adsız',san]};
export async function ekle(F,san){let n=0,hata=0;for(const f of F){if(!/^audio|^video\/mp4/.test(f.type)&&!/\.(mp3|m4a|aac|wav|ogg|opus|flac|mp4)$/i.test(f.name)){hata++;continue}const[ad,s]=coz(f.name,san),e={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),san:s,ad,sira:Date.now()+n,b:f};
  if(db){const o=await f.arrayBuffer().catch(()=>null);if(o)e.b=new Blob([o],{type:f.type||'audio/mpeg'});if(!await is('readwrite',q=>q.put(e)))e.gec=1}else e.gec=1;const c=R.L[R.i];R.L.push(e);diz();if(c)R.i=R.L.indexOf(c);n++}fn();return{n,hata,gec:R.L.some(e=>e.gec)}}
export async function sil(e){const c=R.L[R.i];if(c===e)dur();R.L=R.L.filter(q=>q!==e);R.i=c&&c!==e?R.L.indexOf(c):-1;await is('readwrite',q=>q.delete(e.id));fn()}
let A=null,url=null,yol=null;
function kur(){if(A)return;A=new Audio();A.preload='auto';A.playsInline=true;A.onended=()=>ileri(1);A.onplay=()=>{R.cal=1;fn()};A.onpause=()=>{R.cal=0;fn()};A.onerror=()=>{if(R.L.length>1&&R.cal)ileri(1)};yol=radyoYol(A)}
export function cal(i){if(!R.L.length)return;kur();R.i=((i%R.L.length)+R.L.length)%R.L.length;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(R.L[R.i].b);A.src=url;sesAyar();A.play().catch(()=>{R.cal=0;fn()});R.cal=1;fn()}
export function oynat(){if(R.i<0||!A?.src)return cal(Math.max(0,R.i));A.paused?A.play().catch(()=>{}):A.pause()}
export function dur(){if(A&&!A.paused)A.pause()}
export function ileri(d){if(!R.L.length)return;const c=R.L[R.i];if(R.kar&&R.L.length>2){let k;do k=Math.random()*R.L.length|0;while(k===R.i);return cal(k)}/* önce aynı sanatçının şarkıları döner */const G=R.L.filter(e=>!c||e.san===c.san),k=c?G.indexOf(c)+d:0;if(k>=0&&k<G.length)return cal(R.L.indexOf(G[k]));cal(R.i+d)}
/* içeride dolgun, dışarıda boğuk ve kısık; dururken (menü, duraklatma) susar */
let son='';export function sesAyar(ic=R.ic??1,acik=R.ac??0,sus=R.sus??0){R.ic=ic;R.ac=acik;R.sus=sus;const k=[ic,Math.round(acik*4),sus,R.ses].join();if(k===son&&A)return;son=k;if(!A)return;const v=sus?0:R.ses*(ic?1:.20+.30*acik);if(yol)yol(v,ic?16000:700+3200*acik);else A.volume=Math.min(1,v)}
export const simdi=()=>{const e=R.L[R.i];return e&&R.cal?{san:SAN[e.san],ad:e.ad}:null};
export const sure=()=>A&&A.duration?[A.currentTime,A.duration]:null;

/* ses hattı baştan kurulursa radyo kaldığı yerden sürer */
radyoYenile(()=>{if(!A)return;const t=A.currentTime,c=R.cal,i=R.i;A.onpause=A.onended=null;A.pause();A=null;son='';if(c){cal(i);A.addEventListener('loadedmetadata',()=>{A.currentTime=t},{once:true})}});

// Hangi harita? 0: otoyol, 1: Digor yolu (D070), 2: dağ yolu. Harita değişince sayfa yeniden açılır; seçimler buradan taşınır.
import {al} from './yukle.js';
let b=null,h=0;const sec=y=>y===2?0:y===3?2:0;
try{const n=window.name||'';if(n.startsWith('dc|')){b=JSON.parse(n.slice(3));window.name=''}}catch{}
try{h=sec(JSON.parse(localStorage.getItem('dc-yaris')||'{}').yer)}catch{}
if(b)h=sec(b.rs?.yer);
/* Digor: gerçek rakım (Mapzen/AWS Terrain Tiles), yol ve binalar (Overture Maps, OpenStreetMap katkıcıları, ODbL) */
let V=null;if(h===1)try{const{b:B,O,H}=await al('digor.bin'),oku=([n,st,o])=>{const q=new Int16Array(B.slice(O+o,O+o+n*n*2));for(let i=1;i<q.length;i++)q[i]+=q[i-1];const a=new Float32Array(q.length);for(let i=0;i<q.length;i++)a[i]=q[i]/20;return{n,st,a}};V={...H,E:oku(H.e),U:oku(H.u),Y:oku(H.y)}}catch(e){console.warn('digor',e);h=0}
export const HT=h===1?1:0,DAG=h===2?1:0,HNO=h,DIG=V,GERI=b;
export const haritaNo=y=>sec(y);
export function haritaDegis(v){try{window.name='dc|'+JSON.stringify(v)}catch{}location.reload()}
/* Izgaradan yumuşak okuma (kübik B-spline): komşu 16 değer */
export function oku(G,x,z){const{n,st,a}=G;let u=x/st+(n-1)/2,v=z/st+(n-1)/2;u=Math.min(n-2.001,Math.max(1,u));v=Math.min(n-2.001,Math.max(1,v));const i=u|0,j=v|0,f=u-i,g=v-j,w=t=>[(1-t)**3/6,(3*t*t*t-6*t*t+4)/6,(-3*t*t*t+3*t*t+3*t+1)/6,t*t*t/6],X=w(f),Y=w(g);let s=0;for(let q=0;q<4;q++){const r=(j+q-1)*n+i-1;s+=Y[q]*(X[0]*a[r]+X[1]*a[r+1]+X[2]*a[r+2]+X[3]*a[r+3])}return s}

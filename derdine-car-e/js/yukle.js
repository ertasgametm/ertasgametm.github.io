// Dosya yükleyici: sıkıştırılmış modelleri açar, bir kez ineni telefonda saklar, sırayla ön yükleme yapar
const base=new URL('../m/',import.meta.url).href,DEPO='dc-25';let depo=null,bozuk=false;
const ac=async()=>{if(bozuk||typeof caches==='undefined')return null;try{return depo||=await caches.open(DEPO)}catch{bozuk=true;return null}};
try{caches.keys().then(L=>L.forEach(k=>{if(k.startsWith('dc-')&&k!==DEPO)caches.delete(k)})).catch(()=>{})}catch{}
async function ham(f){const u=base+f,d=await ac();if(d)try{const r=await d.match(u);if(r)return await r.arrayBuffer()}catch{}
 for(let k=0;;k++)try{const r=await fetch(u);if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(d)d.put(u,new Response(b.slice(0))).catch(()=>{bozuk=true});return b}catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,400*(k+1)))}}
async function gz(b){const u=new Uint8Array(b);if(u[0]!==31||u[1]!==139)return b;if(typeof DecompressionStream!=='undefined')return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const m=await import('three/addons/libs/fflate.module.js'),r=m.gunzipSync(u);return r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength)}
/* sıradaki farklar toplanarak asıl değerler geri elde edilir */
function topla(b){const n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),O=4+n;if(H.flt)for(const[o,k,s,e]of H.flt){const a=new({1:Uint8Array,2:Uint16Array,4:Uint32Array}[e])(b,O+o,k);for(let i=s;i<k;i++)a[i]+=a[i-s]}return{b,O,H}}
const IS={};export const al=f=>IS[f]||=ham(f).then(gz).then(topla).finally(()=>setTimeout(()=>delete IS[f],3e4)).catch(e=>{delete IS[f];throw e});
export const ses=f=>ham(f);
/* arka planda sessizce indir (sadece indirir, açmaz) */
const Q=[];let is=0;export function onden(L){for(const f of L)if(!Q.includes(f))Q.push(f);yur()}
async function yur(){if(is>=2||!Q.length)return;is++;const f=Q.shift();try{const d=await ac();if(d&&!(await d.match(base+f)))await ham(f)}catch{}is--;yur()}

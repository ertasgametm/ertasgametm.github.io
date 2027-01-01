// Hangi harita? 0: otoyol, 1: Digor yolu (D070). Harita değişince sayfa yeniden açılır; seçimler buradan taşınır.
let b=null,h=0;
try{const n=window.name||'';if(n.startsWith('dc|')){b=JSON.parse(n.slice(3));window.name=''}}catch{}
try{h=+(JSON.parse(localStorage.getItem('dc-yaris')||'{}').yer===2)}catch{}
if(b)h=+(b.rs?.yer===2);
export const HT=0,GERI=b;
export function haritaDegis(v){try{window.name='dc|'+JSON.stringify(v)}catch{}location.reload()}
/* Haritadaki 1 nokta 1 metre: uydu resmindeki yol çizgisinden. Doğu +px, güney +py */
const X=3000,Z=1500;export const P=(x,y)=>[X-x,Z-y];

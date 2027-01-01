// Camdaki gerçek su: her damla ayrı hesaplanır. Küçük damlalar camda birikir, büyüyen damla kayar, yolundaki damlaları toplar,
// arkasında ince su damarı bırakır. Hız arttıkça yan camda geriye, ön camda yukarı ve yanlara akar. Silecek geçtiği yeri siler.
import {THREE,renderer,clamp,lerp} from './world.js';
const tel=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;
const KOSE=new THREE.InstancedBufferGeometry();KOSE.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));KOSE.setIndex([0,1,2,0,2,3]);
const VS=`attribute vec4 a,b;uniform vec2 sz;varying vec2 p;varying vec4 k;void main(){p=position.xy;k=b;float c=cos(b.x),s=sin(b.x);vec2 q=p*a.zw;q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)+a.xy;gl_Position=vec4(q/sz*2.-1.,0.,1.);}`;
/* k: x açı, y tohum, z tür (0 damla, 1 silme, 2 damar, 3 kayan damla başı, 4 silecek), w güç. Renk: eğim x,y ve kalınlık; saydamlıkla çarpılmış */
const FS=`varying vec2 p;varying vec4 k;float h(float x){return fract(sin(x*91.7)*4375.5);}
void main(){vec2 n=vec2(0.);float al=0.,y=.5,t=k.z;float ca=cos(k.x),sa=sin(k.x);
 if(t<.5){float an=atan(p.y,p.x),r=length(p);float s=k.y*40.;r*=1.06+.15*sin(an*2.+s)+.10*sin(an*3.+s*1.7)+.06*sin(an*5.+s*2.9);vec2 o=(vec2(h(k.y),h(k.y+3.1))-.5)*1.25;float r2=length(p-o)/(.34+.30*h(k.y+1.7));float e=clamp(.5+.5*(r2-r)/.55,0.,1.);float d=mix(r2,r,e)-.55*e*(1.-e)*step(.35,h(k.y+9.));if(d>1.)discard;al=smoothstep(1.,.72,d);n=mix((p-o)/.62,p,e)*(.35+.65*d);y=sqrt(max(0.,1.-d*d));}
 else if(t<1.5){float d=length(vec2(max(abs(p.x)-.55,0.)/.45,p.y));al=smoothstep(1.,.70,d)*k.w;gl_FragColor=vec4(0.,0.,0.,al);return;}
 else if(t<2.5){float w=.55+.25*sin(p.x*3.+k.y*60.)+.20*sin(p.x*7.3+k.y*23.);float d=abs(p.y)/max(w,.12);if(d>1.)discard;al=smoothstep(1.,.55,d)*k.w*smoothstep(1.,.86,abs(p.x)*.9);n=vec2(0.,p.y/max(w,.12));y=.35*(1.-d*d);}
 else if(t<3.5){float q=p.x>0.?1.:1.+.0*p.x;vec2 e=vec2(p.x>0.?p.x:p.x*.92,p.y*(p.x>0.?1.:1.+.55*-p.x));e.y+=.10*sin(p.x*4.+k.y*30.)*step(p.x,0.);float d=length(e)*(1.+.05*sin(atan(p.y,p.x)*3.+k.y*20.));if(d>1.)discard;al=smoothstep(1.,.80,d);n=e*(.35+.65*d);y=sqrt(max(0.,1.-d*d));}
 else{al=smoothstep(1.,.80,abs(p.y))*smoothstep(1.,.96,abs(p.x))*k.w;gl_FragColor=vec4(0.,0.,0.,al);return;}
 n=vec2(n.x*ca-n.y*sa,n.x*sa+n.y*ca);gl_FragColor=vec4((n*.5+.5)*al,al,al);}`;
const kamera=new THREE.Camera();
class Liste{constructor(m,sz){this.m=m;this.n=0;const G=KOSE.clone();this.A=new Float32Array(m*4);this.B=new Float32Array(m*4);G.setAttribute('a',this.ga=new THREE.InstancedBufferAttribute(this.A,4));G.setAttribute('b',this.gb=new THREE.InstancedBufferAttribute(this.B,4));this.ga.setUsage(THREE.DynamicDrawUsage);this.gb.setUsage(THREE.DynamicDrawUsage);this.G=G;
  this.M=new THREE.Mesh(G,new THREE.ShaderMaterial({uniforms:{sz:{value:new THREE.Vector2(...sz)}},vertexShader:VS,fragmentShader:FS,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor}));this.M.frustumCulled=false;this.S=new THREE.Scene();this.S.add(this.M)}
 ek(x,y,rx,ry,aci,t,tip,w=1){if(this.n>=this.m)return;const i=this.n++*4;this.A[i]=x;this.A[i+1]=y;this.A[i+2]=rx;this.A[i+3]=ry;this.B[i]=aci;this.B[i+1]=t;this.B[i+2]=tip;this.B[i+3]=w}
 ciz(R,rt,sil){const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);if(sil)R.clear(true,false,false);if(this.n){this.G.instanceCount=this.n;this.ga.clearUpdateRanges();this.ga.addUpdateRange(0,this.n*4);this.gb.clearUpdateRanges();this.gb.addUpdateRange(0,this.n*4);this.ga.needsUpdate=this.gb.needsUpdate=true;R.render(this.S,kamera);this.n=0}R.autoClear=ac}}
const R_=Math.random;
export class Su{
 constructor(w,h,px,yan){this.w=w;this.h=h;this.yan=yan;const W=tel?px*.75|0:px,H=Math.round(W*h/w),o={type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};this.A=new THREE.WebGLRenderTarget(W,H,o);this.B=new THREE.WebGLRenderTarget(W,H,o);if(yan){this.A.texture.wrapS=this.B.texture.wrapS=THREE.RepeatWrapping}
  this.la=new Liste(5200,[w,h]);this.lb=new Liste(400,[w,h]);this.D=[];this.mx=tel?70:120;this.bos=true;this.t=0;this.ys=0;this.dolu=0}
 damla(k=1){const r=(.0007+.0030*R_()**3.2)*k;this.la.ek(R_()*this.w,R_()*this.h,r*(1+.35*R_()),r*(1+.25*R_()),R_()*6.28,R_(),0)}
 temizle(){const R=renderer,t=R.getRenderTarget(),c=new THREE.Color(),a=R.getClearAlpha();R.getClearColor(c);R.setClearColor(0,0);for(const q of[this.A,this.B]){R.setRenderTarget(q);R.clear(true,false,false)}R.setRenderTarget(t);R.setClearColor(c,a);this.D.length=0;this.bos=false;this.dolu=0}
 /* yg yağış 0..1, v araba hızı (m/sn), ac silecek: [[px,py,açı0,açı1,r0,r1]..] (u,v birimiyle), asp */
 adim(dt,yg,v,kol,asp){if(this.bos)this.temizle();dt=Math.min(dt,.05);if(dt<=0)return;this.t+=dt;const{w,h,la,lb,D}=this,al=w*h;
  if(!this.dolu&&yg>.02){this.dolu=1;const n=Math.min(3600,Math.round(al*2600*(.35+.65*yg)));for(let i=0;i<n;i++)this.damla(1)}
  let n=al*(160+620*yg)*yg*dt*(1+v*.018);n=Math.floor(n)+(R_()<n%1?1:0);for(let i=0;i<n;i++)this.damla(1+.25*yg);
  if((this.ys+=dt)>.5){this.ys=0;la.ek(w/2,h/2,w,h,0,0,4,.022)}
  // yeni kayan damlalar
  const mx=this.mx*(.25+.75*yg);if(D.length<mx&&R_()<dt*(8+46*yg))D.push({x:this.yan?R_()*w:R_()*w,y:this.yan?h*(.25+.75*R_()):h*(.05+.95*R_()),r:.0016+.0016*R_(),vx:0,vy:0,f:R_()*99,s:R_(),a:0,bk:0,dm:R_()<(this.yan?.85:.45)*(.5+.5*yg)});
  const V=v*v;for(let i=D.length-1;i>=0;i--){const d=D[i];d.r=Math.min(.0046,d.r+dt*(.00035+.0016*yg)*(.4+.6*R_()));let gx,gy;
   if(this.yan){gx=-V/150;gy=-1/(1+V/420)}else{const u=d.x/w*2-1;gy=-1+V/300;gx=u*V/520}
   const q=Math.hypot(gx,gy),m=q*(d.r/.0026)**2,hz=m<.62?0:Math.min(.95,(m-.62)*(.10+.05*q));d.f+=dt*(1.2+hz*26);const yv=.5+.5*Math.sin(d.f*1.9+d.s*40)*Math.sin(d.f*.73+d.s*17);d.a+=((Math.sin(d.f*2.3+d.s*9)*.55+Math.sin(d.f*5.1+d.s*31)*.30)*(1/(1+q*.14))-d.a)*Math.min(1,dt*9);
   const k=Math.atan2(gy,gx)+d.a,s=hz*(.15+1.1*yv);d.vx+=(Math.cos(k)*s-d.vx)*Math.min(1,dt*10);d.vy+=(Math.sin(k)*s-d.vy)*Math.min(1,dt*10);const ox=d.x,oy=d.y;d.x+=d.vx*dt;d.y+=d.vy*dt;const l=Math.hypot(d.x-ox,d.y-oy);
   if(l>1e-5){const c=Math.atan2(d.y-oy,d.x-ox),mxx=(d.x+ox)/2,myy=(d.y+oy)/2;const tk=(x)=>{la.ek(x,myy,l/2+d.r*1.3,d.r*1.15,c,0,1,1);if(d.dm)la.ek(x-Math.cos(c)*d.r*.9,myy-Math.sin(c)*d.r*.9,l/2+.0016,d.r*.62,c,d.s+Math.floor(d.f*3)*.13,2,.92)};tk(mxx);if(this.yan){if(mxx<.06)tk(mxx+w);if(mxx>w-.06)tk(mxx-w)}
    d.bk-=l;if(!d.dm&&d.bk<0){d.bk=.004+.022*R_();const r=d.r*(.18+.30*R_()**2);la.ek(ox-Math.cos(c)*d.r*1.6+(R_()-.5)*d.r,oy-Math.sin(c)*d.r*1.6+(R_()-.5)*d.r*.8,r*1.2,r,c,R_(),0)}d.r-=l*(d.dm?.0060:.0030);d.c=c}
   if(this.yan){if(d.x<0)d.x+=w;if(d.x>w)d.x-=w}
   const dis=d.y<-.01||d.y>h+.01||!this.yan&&(d.x<-.01||d.x>w+.01);let sl=false;if(kol)for(const o of kol){const X=(d.x/w-o[0])*asp,Y=d.y/h-o[1],r=Math.hypot(X,Y);if(r<o[4]||r>o[5])continue;const k=Math.atan2(Y,X),a=Math.min(o[2],o[3])-.03,b=Math.max(o[2],o[3])+.03;if(k>a&&k<b)sl=true}
   if(dis||sl||d.r<.0011){if(!dis&&!sl)la.ek(d.x,d.y,d.r,d.r,d.c||0,d.s,0);D.splice(i,1);continue}
   const e=1+Math.min(1.5,Math.hypot(d.vx,d.vy)*5);const cz=x=>lb.ek(x,d.y,d.r*e,d.r*(1.05-.12*(e-1)),d.c??-1.57,d.s,3);cz(d.x);if(this.yan){if(d.x<.01)cz(d.x+w);if(d.x>w-.01)cz(d.x-w)}}
  for(let i=0;i<D.length;i++)for(let j=D.length-1;j>i;j--){const a=D[i],b=D[j];if(Math.abs(a.x-b.x)<a.r+b.r&&Math.abs(a.y-b.y)<a.r+b.r){a.r=Math.min(.0055,Math.cbrt(a.r**3+b.r**3));a.dm=a.dm||b.dm;D.splice(j,1)}}
  // silecek: iki konum arasını siler
  if(kol)for(const o of kol){const[px,py,k0,k1,r0,r1]=o,N=12,da=Math.abs(k1-k0);if(da<1e-4)continue;const S=Math.max(1,Math.ceil(da/.05));for(let j=0;j<S;j++){const k=lerp(k0,k1,(j+.5)/S);for(let i=0;i<N;i++){const a=lerp(r0,r1,i/N),b=lerp(r0,r1,(i+1)/N),x0=(px+Math.cos(k)*a/asp)*w,y0=(py+Math.sin(k)*a)*h,x1=(px+Math.cos(k)*b/asp)*w,y1=(py+Math.sin(k)*b)*h,L=Math.hypot(x1-x0,y1-y0);la.ek((x0+x1)/2,(y0+y1)/2,L/2+.004,(a+b)/2*h*da/S*.62+.006,Math.atan2(y1-y0,x1-x0),0,4,1)}}}
  const R=renderer,t=R.getRenderTarget(),c=new THREE.Color(),a=R.getClearAlpha();R.getClearColor(c);R.setClearColor(0,0);la.ciz(R,this.A,false);lb.ciz(R,this.B,true);R.setRenderTarget(t);R.setClearColor(c,a)}
}

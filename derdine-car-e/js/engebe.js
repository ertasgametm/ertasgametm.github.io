// Yolun iniş çıkışı: bütün dünya (yol, arazi, ağaç, araba) aynı yumuşak dalgayla yükselip alçalır.
// Oyunun hesabı düz zeminde kalır; kayma yalnızca çizerken, kameranın bulunduğu yere göre eklenir.
import {HT,DAG,DIG,oku} from './harita.js';
/* Gerçek rakım haritası: aynı ızgara hem burada hem ekran kartında aynı yumuşak eğriyle okunur */
const IZ=DIG&&DIG.E;
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const E=DAG?(x,z)=>10*Math.sin(x/205+z/270)+6.5*Math.sin(z/225-x/340+1.7)+2*Math.sin((x+z)/110):IZ?(x,z)=>oku(IZ,x,z):HT?(x,z)=>{const r=sm(2450,1550,Math.hypot(x-1620,z-870));return r?r*(6.2*Math.sin(x/215+z/330)+5*Math.sin(z/255-x/400+1.7)+2*Math.sin((x+z)/122))+14*Math.exp(-((x-2540)**2+(z-1230)**2)/120000)-11*Math.exp(-((x-1690)**2+(z-960)**2)/150000):0}
 :(x,z)=>{const r=sm(2040,2420,x);return r?r*(8.5*Math.sin(z/255+x/800+.6)+2.6*Math.sin(z/118+1)):0};
export const EGL=DAG?'float EG(vec2 p){return 10.*sin(p.x/205.+p.y/270.)+6.5*sin(p.y/225.-p.x/340.+1.7)+2.*sin((p.x+p.y)/110.);}':IZ?`uniform highp sampler2D hTk;float EGo(vec2 u){vec2 t=texture2D(hTk,u).rg;return t.x*8.+t.y;}
float EG(vec2 p){const float n=${IZ.n}.;vec2 g=clamp(p/${IZ.st.toFixed(1)}+${((IZ.n-1)/2).toFixed(1)},vec2(1.),vec2(n-2.001)),i=floor(g),f=g-i;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w3=f*f*f/6.,w1=(3.*f*f*f-6.*f*f+4.)/6.,w2=1.-w0-w1-w3;vec2 a=w0+w1,b=w2+w3,ua=(i-.5+w1/a)/n,ub=(i+1.5+w3/b)/n;return a.y*(a.x*EGo(vec2(ua.x,ua.y))+b.x*EGo(vec2(ub.x,ua.y)))+b.y*(a.x*EGo(vec2(ua.x,ub.y))+b.x*EGo(vec2(ub.x,ub.y)));}`:HT?'float EG(vec2 p){return smoothstep(2450.,1550.,length(p-vec2(1620.,870.)))*(6.2*sin(p.x/215.+p.y/330.)+5.*sin(p.y/255.-p.x/400.+1.7)+2.*sin((p.x+p.y)/122.))+14.*exp(-dot(p-vec2(2540.,1230.),p-vec2(2540.,1230.))/120000.)-11.*exp(-dot(p-vec2(1690.,960.),p-vec2(1690.,960.))/150000.);}'
 :'float EG(vec2 p){return smoothstep(2040.,2420.,p.x)*(8.5*sin(p.y/255.+p.x/800.+.6)+2.6*sin(p.y/118.+1.));}';
const EVL='vec4 EV(vec3 w){return projectionMatrix*viewMatrix*vec4(w+vec3(0.,(EG(w.xz)-EG(cameraPosition.xz))*step(0.,viewMatrix[1][1]),0.),1.);}';
let hT_=null,tazele=()=>{};export const rakimBagla=()=>tazele();
/* h yönünde eğim (1 m'de kaç m) */
export const egim=(x,z,h)=>{const s=Math.sin(h)*5,c=Math.cos(h)*5;return(E(x+s,z+c)-E(x-s,z-c))/10};
export function kur(THREE,renderer,cam){
 const C=THREE.ShaderChunk,a='gl_Position = projectionMatrix * mvPosition;',duz=C.project_vertex;
 THREE.ShaderLib.depth.vertexShader=THREE.ShaderLib.depth.vertexShader.replace('#include <project_vertex>',duz);   // gölge haritası düz zeminde kalır
 C.project_vertex=duz.replace(a,`{vec4 eW=vec4(transformed,1.);
#ifdef USE_INSTANCING
eW=instanceMatrix*eW;
#endif
eW=modelMatrix*eW;mvPosition.xyz+=viewMatrix[1].xyz*((EG(eW.xz)-EG(cameraPosition.xz))*step(0.,viewMatrix[1][1]));}
`+a);
 const gl=renderer.getContext(),ss=gl.shaderSource.bind(gl);if(IZ){const n=IZ.n,k=Math.min(63,gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)-1),d=new Float32Array(n*n*2);for(let i=0;i<n*n;i++){const v=IZ.a[i],h=Math.floor(v/8);d[i*2]=h;d[i*2+1]=v-h*8}
  const bag=()=>{const u=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+k);const t=hT_=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const p of[gl.UNPACK_FLIP_Y_WEBGL,gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL])gl.pixelStorei(p,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,n,n,0,gl.RG,gl.FLOAT,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(u)};bag();tazele=()=>{const u=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,hT_);gl.activeTexture(u)};
  let gor=new WeakSet();const up=gl.useProgram.bind(gl);gl.useProgram=p=>{up(p);if(p&&!gor.has(p)){gor.add(p);const l=gl.getUniformLocation(p,'hTk');if(l)gl.uniform1i(l,k)}};renderer.domElement.addEventListener('webglcontextrestored',()=>{gor=new WeakSet();bag()})}
 gl.shaderSource=(s,t)=>ss(s,/\bE[VG]\(/.test(t)?t.replace('void main(',EGL+'\n'+(t.includes('EV(')?EVL:'')+'\nvoid main('):t);
 // görüş alanı elemesi: cisim kaydığı yerde de sınanır
 const p=THREE.Frustum.prototype,is=p.intersectsSphere,q=new THREE.Sphere();p.intersectsSphere=function(s){if(is.call(this,s))return true;const d=E(s.center.x,s.center.z)-E(cam.position.x,cam.position.z);if(Math.abs(d)<.05)return false;q.center.copy(s.center);q.center.y+=d;q.radius=s.radius*(IZ?1.22:1)+Math.min(3,s.radius*.06);return is.call(this,q)};
}

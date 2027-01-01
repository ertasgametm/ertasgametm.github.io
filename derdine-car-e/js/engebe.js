// Yolun iniş çıkışı: bütün dünya (yol, arazi, ağaç, araba) aynı yumuşak dalgayla yükselip alçalır.
// Oyunun hesabı düz zeminde kalır; kayma yalnızca çizerken, kameranın bulunduğu yere göre eklenir.
import {HT} from './harita.js';
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const E=HT?(x,z)=>{const r=sm(2450,1550,Math.hypot(x-1620,z-870));return r?r*(6.2*Math.sin(x/215+z/330)+5*Math.sin(z/255-x/400+1.7)+2*Math.sin((x+z)/122))+14*Math.exp(-((x-2540)**2+(z-1230)**2)/120000)-11*Math.exp(-((x-1690)**2+(z-960)**2)/150000):0}
 :(x,z)=>{const r=sm(2040,2420,x);return r?r*(8.5*Math.sin(z/255+x/800+.6)+2.6*Math.sin(z/118+1)):0};
export const EGL=HT?'float EG(vec2 p){return smoothstep(2450.,1550.,length(p-vec2(1620.,870.)))*(6.2*sin(p.x/215.+p.y/330.)+5.*sin(p.y/255.-p.x/400.+1.7)+2.*sin((p.x+p.y)/122.))+14.*exp(-dot(p-vec2(2540.,1230.),p-vec2(2540.,1230.))/120000.)-11.*exp(-dot(p-vec2(1690.,960.),p-vec2(1690.,960.))/150000.);}'
 :'float EG(vec2 p){return smoothstep(2040.,2420.,p.x)*(8.5*sin(p.y/255.+p.x/800.+.6)+2.6*sin(p.y/118.+1.));}';
const EVL='vec4 EV(vec3 w){return projectionMatrix*viewMatrix*vec4(w+vec3(0.,(EG(w.xz)-EG(cameraPosition.xz))*step(0.,viewMatrix[1][1]),0.),1.);}';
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
 const gl=renderer.getContext(),ss=gl.shaderSource.bind(gl);gl.shaderSource=(s,t)=>ss(s,/\bE[VG]\(/.test(t)?t.replace('void main(',EGL+'\n'+(t.includes('EV(')?EVL:'')+'\nvoid main('):t);
 // görüş alanı elemesi: cisim kaydığı yerde de sınanır
 const p=THREE.Frustum.prototype,is=p.intersectsSphere,q=new THREE.Sphere();p.intersectsSphere=function(s){if(is.call(this,s))return true;const d=E(s.center.x,s.center.z)-E(cam.position.x,cam.position.z);if(Math.abs(d)<.05)return false;q.center.copy(s.center);q.center.y+=d;q.radius=s.radius+Math.min(3,s.radius*.06);return is.call(this,q)};
}

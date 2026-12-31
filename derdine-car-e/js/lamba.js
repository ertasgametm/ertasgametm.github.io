// Lambalar: her arabanın ölçüsüne göre park, stop, sinyal, geri vites, kısa/uzun far ve gündüz farı ayrı ayrı yanar.
import {THREE,U as UU} from './world.js';
/* tür: 0 park 1 stop 2 sinyal 3 geri 4 kısa 5 uzun 6 gündüz 7 kırmızı sinyal. biçim: 0 dikdörtgen 1 yuvarlak 2 halka. [tür, x, y, yarı en, yarı boy, biçim, güç] (x: ortadan uzaklık, metre) */
const R={
rs5:{a:[[0,.54,.866,.225,.017,0],[0,.738,.825,.028,.045,0],[1,.60,.802,.13,.020,0],[1,.54,.866,.225,.017,0],[2,.66,.803,.10,.016,0],[3,.455,.846,.07,.012,0]],o:[[4,.615,.655,.046,.029,0],[5,.73,.677,.046,.029,0],[6,.53,.655,.022,.026,0],[6,.66,.622,.15,.006,0],[2,.807,.700,.014,.040,0]]},
rs7:{a:[[0,.38,.816,.40,.008,0,1.5],[0,.55,.846,.27,.020,0,.8],[1,.38,.816,.40,.008,0],[1,.64,.846,.14,.020,0],[1,.70,.785,.10,.018,0,.5],[2,.64,.783,.13,.017,0],[3,.44,.786,.07,.012,0]],o:[[6,.66,.700,.19,.030,0,1.2],[4,.72,.655,.10,.020,0],[5,.60,.655,.05,.018,0],[2,.70,.725,.12,.018,0]]},
a8:{a:[[0,.39,.941,.42,.006,0,1.4],[0,.80,.895,.014,.040,0],[0,.62,.873,.17,.012,0,.7],[1,.62,.875,.17,.018,0],[1,.0,1.33,.13,.05,0],[1,.80,.895,.014,.040,0],[2,.66,.838,.14,.013,0],[3,.52,.838,.05,.013,0]],o:[[6,.73,.688,.14,.016,0,1.2],[6,.838,.735,.020,.030,0],[4,.74,.658,.080,.013,0,1.2],[5,.755,.727,.040,.022,0],[2,.73,.688,.14,.020,0]]},
e92:{a:[[0,.565,.838,.185,.009,0,1.5],[0,.565,.806,.185,.009,0,1.5],[0,.565,.774,.185,.009,0,1.5],[1,.645,.805,.095,.045,0],[1,.43,.805,.06,.040,0,.6],[2,.685,.728,.065,.014,0],[3,.570,.728,.045,.014,0]],o:[[6,.520,.575,.044,.044,2],[6,.637,.580,.054,.054,2],[4,.637,.580,.032,.032,1],[5,.520,.575,.027,.027,1],[2,.755,.600,.060,.030,0]]},
g80:{a:[[0,.55,.832,.225,.018,0,1.2],[0,.757,.872,.026,.055,0],[1,.55,.832,.225,.018,0],[1,.60,.886,.15,.022,0,.8],[1,.757,.872,.026,.055,0],[2,.60,.886,.12,.018,0],[3,.40,.880,.06,.016,0]],o:[[4,.585,.657,.040,.018,0],[5,.725,.668,.040,.018,0],[6,.585,.690,.052,.011,0,1.3],[6,.725,.705,.052,.011,0,1.3],[2,.80,.700,.025,.040,0]]},
e36:{a:[[0,.585,.704,.150,.044,0,.8],[1,.585,.704,.150,.044,0],[2,.625,.780,.080,.024,0],[3,.492,.782,.050,.024,0]],o:[[4,.570,.583,.052,.052,1],[5,.425,.583,.052,.052,1],[6,.570,.583,.052,.052,1,.35],[2,.717,.583,.046,.060,0]]},
stw:{a:[[0,.565,.700,.135,.032,0,.6],[1,.565,.700,.135,.032,0,.8],[2,.62,.790,.07,.022,0,.8],[3,.49,.790,.045,.020,0,.7]],o:[[4,.555,.505,.050,.045,1,.8],[5,.405,.505,.045,.042,1,.8],[6,.555,.505,.050,.045,1,.3],[2,.70,.505,.05,.045,0,.7]]},
gtr:{a:[[0,.605,.688,.088,.048,1,.9],[1,.605,.688,.088,.048,1],[2,.615,.766,.080,.028,0],[3,.430,.675,.045,.048,0]],o:[[4,.560,.565,.050,.050,1],[5,.420,.565,.046,.046,1],[6,.560,.565,.054,.054,2],[6,.420,.565,.050,.050,2],[2,.685,.555,.050,.045,0]]},
mus65:{a:[[0,.672,.671,.032,.060,0,.9],[0,.565,.671,.032,.060,0,.9],[0,.458,.671,.032,.060,0,.9],[1,.672,.671,.032,.060,0],[1,.565,.671,.032,.060,0],[1,.458,.671,.032,.060,0],[7,.672,.671,.032,.060,0],[7,.565,.671,.032,.060,0],[7,.458,.671,.032,.060,0]],o:[[4,.712,.650,.074,.074,1],[5,.412,.660,.052,.052,1],[6,.712,.650,.074,.074,1,.3],[2,.710,.355,.034,.034,1]]},
mustang65:{a:[[0,.655,.670,.018,.054,0,.9],[0,.598,.670,.018,.054,0,.9],[0,.542,.670,.018,.054,0,.9],[1,.655,.670,.018,.054,0],[1,.598,.670,.018,.054,0],[1,.542,.670,.018,.054,0],[7,.655,.670,.018,.054,0],[7,.598,.670,.018,.054,0],[7,.542,.670,.018,.054,0],[3,.581,.420,.026,.026,1]],o:[[4,.671,.585,.068,.068,1],[5,.671,.585,.068,.068,1,1.4],[6,.671,.585,.068,.068,1,.3],[2,.671,.325,.026,.026,1]]},
raptor:{a:[[0,.910,1.155,.046,.075,0,.8],[0,.910,1.050,.046,.016,0],[1,.910,1.155,.046,.075,0],[2,.910,.955,.046,.026,0],[3,.935,1.010,.030,.030,0]],o:[[4,.768,1.150,.046,.026,0],[5,.768,.962,.046,.024,0],[6,.872,1.040,.016,.13,0,1.2],[6,.760,.918,.10,.010,0],[2,.810,1.060,.055,.035,0]]},
ltd:{a:[[0,.82,.900,.060,.150,0,.8],[1,.82,.900,.060,.150,0],[7,.82,.900,.060,.150,0],[3,.850,.690,.050,.045,0]],o:[[4,.656,.684,.066,.066,1],[5,.455,.684,.066,.066,1],[6,.656,.684,.066,.066,1,.3],[2,.840,.700,.055,.10,0]]}};
/* adı lamba olmayan ama lamba camı olan parçalar */
export const EK={e92:/TAILLIGHTS|HEADLIGHTS_(BLINKER|CIRCLES|LENS)|BLINKER_REFLECT|LIGHTS_EMISSIVE/,mus65:/^detail0[12]$|^textured$|^textur01$/,ltd:/real light white|turn signal/,raptor:/deng/};
const NK=11;
export const bosK=()=>({value:new Float32Array(8)});           // [park, stop, sol sinyal, sağ sinyal, geri, kısa, uzun, gündüz]
const kay=(id,y)=>{const A=(R[id]||R.e36)[y],p=[],s=[];for(let i=0;i<NK;i++){const q=A[i];p.push(new THREE.Vector4(...(q?[q[1],q[2],q[3],q[4]]:[9,9,.01,.01])));s.push(new THREE.Vector3(...(q?[q[0],q[5],q[6]??1]:[0,0,0])))}return[p,s]};
const PB=`
uniform vec4 lA[${NK}],lO[${NK}];uniform vec3 lAs[${NK}],lOs[${NK}];uniform float lK[8];uniform float lT;
/* cam içindeki prizma dokusu: 0..1 */
float prz(vec2 p,float ince){vec2 q=fract(p/ince)-.5;float d=max(abs(q.x),abs(q.y));return .55+.45*smoothstep(.5,.08,length(q))-.30*smoothstep(.40,.5,d);}
vec3 lamba(vec3 o,float lum){bool on=o.z>0.;vec2 p=vec2(abs(o.x),o.y);vec3 c=vec3(0.);
 for(int i=0;i<${NK};i++){vec4 a=on?lO[i]:lA[i];vec3 s=on?lOs[i]:lAs[i];if(s.z<.01)break;vec2 d=(p-a.xy)/a.zw;if(max(abs(d.x),abs(d.y))>1.3)continue;
  float r=length(d),m,cek;if(s.y<.5){vec2 e=abs(d);vec2 k=vec2(.004)/a.zw+.10;m=smoothstep(1.,1.-k.x,e.x)*smoothstep(1.,1.-k.y,e.y);cek=exp(-dot(d*vec2(.9,1.2),d*vec2(.9,1.2))*1.6);}else if(s.y<1.5){m=smoothstep(1.02,.90,r);cek=exp(-r*r*3.4);}else{m=smoothstep(.16,.05,abs(r-.88));cek=.9;}
  float t=s.x,g=0.;vec3 k=vec3(1.,.012,.010),ck=vec3(1.,.16,.09);
  if(t<.5)g=lK[0];else if(t<1.5)g=lK[1];else if(t<2.5||t>6.5){g=o.x>0.?lK[2]:lK[3];if(t<2.5){k=vec3(1.,.30,.012);ck=vec3(1.,.52,.10);
    if(a.z>.09)g*=smoothstep(0.,.12,lT*1.5-(a.x+a.z-p.x<0.?0.:1.-(a.x+a.z-p.x)/(2.*a.z)));}}
  else if(t<3.5){g=lK[4];k=vec3(.95,.96,1.);ck=vec3(1.);}else if(t<4.5){g=lK[5];k=vec3(1.,.95,.86);ck=vec3(1.,.98,.92);}else if(t<5.5){g=lK[6];k=vec3(1.,.96,.88);ck=vec3(1.);}else{g=lK[7];if((o.x>0.?lK[2]+lK[3]*0.:lK[3])>.01)g*=.12;k=vec3(.90,.95,1.);ck=vec3(1.);}
  if(g<.002)continue;float dt=mix(.42,1.25,lum);c+=m*g*s.z*dt*(k*(.40+.60*cek)+ck*cek*cek*cek*1.9);}
 return c;}`;
/* düz renkli camlara cam görünümü, dokulu olanlara kendi resmi */
export function lambaMat(q,K,id,tip){const duz=!q.map,kir=q.e?.c?q.e.c[0]>(q.e.c[2]||0)*3:tip==='tail',tur=duz&&q.e?.c&&q.e.c[0]>.5&&q.e.c[1]>.15&&q.e.c[1]<.5&&q.e.c[2]<.1;
  const m=new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,roughness:duz&&!kir?.16:.30,metalness:duz&&!kir?.55:0,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.1,map:q.map||null});
  if(duz)m.color.setRGB(...(tur?[.42,.13,.01]:kir||tip==='tail'?[.20,.006,.007]:[.42,.43,.45]));if(q.n)m.normalMap=q.n;
  const[a,as]=kay(id,'a'),[o,os]=kay(id,'o'),un={lA:{value:a},lAs:{value:as},lO:{value:o},lOs:{value:os},lK:K,lT:UU.sinT},yuv=/^(ltd|mustang65|mus65|e36)$/.test(id);
  m.userData.ck='lm'+(duz?1:0)+(yuv?1:0);m.customProgramCacheKey=()=>m.userData.ck;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,un);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 oP;\n'+PB).replace('#include <color_fragment>',`#include <color_fragment>\nfloat lm_=clamp(dot(diffuseColor.rgb,vec3(.4,.4,.2))*2.2,0.,1.);${duz?`{float z=prz(oP.xy+vec2(oP.z*.35,0.),${yuv?'.0125':'.0085'});${yuv&&!kir?'z*=.70+.30*sin(oP.x*420.);':''}diffuseColor.rgb*=.45+.75*z;lm_=z;}`:'diffuseColor.rgb*=.80;'}`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lamba(oP,lm_);')};return m}

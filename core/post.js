// 후처리: 밝은 곳 번짐, 구석의 접촉 그늘(SSAO), 색 보정, 옅은 비네트. 여유가 있는 기기에서만 켜집니다.
// 장면은 화면에 바로 그릴 때와 똑같은 셰이더로 그림판(HalfFloat)에 그립니다(톤매핑과 sRGB 까지 셰이더 안에서 끝냄). 그래서
//  1) 켜고 끌 때 셰이더를 다시 만들지 않고, 2) 빛무리를 겹치는 셈이 화면에 바로 그릴 때와 같아 업무 23개의 밝기가 변하지 않으며, 3) 세기 k 를 0 으로 줄이면 원래 화면과 완전히 같아 눈에 띄지 않게 오르내립니다.
// 1 을 넘는 밝기(등, 켜진 창)는 톤매핑 뒤에 남겨 둔 몫(HDR)으로 그림판에 살아 있고, 번짐은 주로 그것을 먹습니다.
import {THREE} from './kit.js';
// 톤매핑: ACES 그대로 + 아주 밝은 것만 1 위로 남깁니다(화면에 바로 그리면 1 에서 잘려 예전과 같음)
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 color ) { float m_=max(color.r,max(color.g,color.b))*toneMappingExposure;vec3 a_=ACESFilmicToneMapping(color);return a_+a_*min(3.,max(0.,m_-1.7)*.55); }');
export const TONE=THREE.CustomToneMapping;
// 최고 화질의 부드러운 그림자: 5×5 칸을 고르게 섞습니다(기본은 3×3). 재질을 만들기 전에 한 번만 부릅니다
let soft=false;export function softShadow(){if(soft)return;soft=true;const C=THREE.ShaderChunk,s=C.shadowmap_pars_fragment,a=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');if(a<0||b<a)return;
  C.shadowmap_pars_fragment=s.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
vec2 ts_=1./shadowMapSize,u_=shadowCoord.xy*shadowMapSize-.5,f_=fract(u_);u_=(u_-f_+.5)*ts_;shadow=0.;for(int j=-2;j<=3;j++){float wy_=j==-2?1.-f_.y:j==3?f_.y:1.;for(int i=-2;i<=3;i++)shadow+=step(shadowCoord.z,unpackRGBAToDepth(textureLod(shadowMap,u_+vec2(float(i),float(j))*ts_,0.)))*wy_*(i==-2?1.-f_.x:i==3?f_.x:1.);}shadow/=25.;
`+s.slice(b);}
// 장면마다 다르게: scene.userData.post={bloom:번짐 세기, thr:번지기 시작하는 밝기, ao:접촉 그늘, r:그늘 반지름(m), vig:비네트, sat, con}
export const DEF={bloom:1,thr:.94,ao:1,r:.42,vig:1,sat:1.05,con:1};
const VS='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const BRIGHT=`uniform sampler2D t;uniform vec4 p;varying vec2 v;vec3 f(vec2 o){vec3 c=max(texture2D(t,v+o*p.xy).rgb,0.);float m=max(c.r,max(c.g,c.b));vec3 q=min(c,1.);
c=q*q*(smoothstep(p.z,1.02,m)*p.w)+c*min(2.,max(0.,m-1.08))*1.1;return c;}
void main(){vec3 a=f(vec2(-1.,-1.)),b=f(vec2(1.,-1.)),c=f(vec2(-1.,1.)),d=f(vec2(1.,1.));vec4 w=1./(1.+vec4(dot(a,vec3(.33)),dot(b,vec3(.33)),dot(c,vec3(.33)),dot(d,vec3(.33))));gl_FragColor=vec4((a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.)),1.);}`;
const DOWN=`uniform sampler2D t;uniform vec4 p;varying vec2 v;void main(){vec2 h=p.xy;gl_FragColor=vec4((texture2D(t,v).rgb*4.+texture2D(t,v+h).rgb+texture2D(t,v-h).rgb+texture2D(t,v+vec2(h.x,-h.y)).rgb+texture2D(t,v-vec2(h.x,-h.y)).rgb)*.125,1.);}`;
const UP=`uniform sampler2D t;uniform vec4 p;varying vec2 v;void main(){vec2 h=p.xy;vec3 c=texture2D(t,v+vec2(-h.x*2.,0.)).rgb+texture2D(t,v+vec2(h.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,h.y*2.)).rgb+texture2D(t,v+vec2(0.,-h.y*2.)).rgb+(texture2D(t,v+h).rgb+texture2D(t,v-h).rgb+texture2D(t,v+vec2(h.x,-h.y)).rgb+texture2D(t,v+vec2(-h.x,h.y)).rgb)*2.;gl_FragColor=vec4(c/12.*p.z,1.);}`;
// 접촉 그늘: 깊이에서 자리와 면 방향을 되살려 둘레 14 점을 봅니다. G 에는 거리를 적어 흐리기가 물건 가장자리를 넘지 않게 합니다
const AO=`uniform sampler2D d;uniform vec4 z,M,p;varying vec2 v;
vec3 P(vec2 u){u=(floor(u/p.xy)+.5)*p.xy;/* 깊이 칸의 한가운데로 맞춥니다(안 맞추면 물결무늬) */float q=textureLod(d,u,0.).x,e=z.x*z.y/(z.y-q*(z.y-z.x));return vec3((u*2.-1.+M.zw)*e/M.xy,-e);}
void main(){vec2 o=(floor(v/p.xy+.25)+.5)*p.xy;vec3 c=P(o);float e=-c.z;if(e>p.w){gl_FragColor=vec4(1.,min(e,200.),0.,1.);return;}
vec2 x=vec2(p.x,0.),y=vec2(0.,p.y);vec3 r=P(o+x)-c,l=c-P(o-x),u=P(o+y)-c,b=c-P(o-y),n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
float R=min(p.z,e*.16),h=min(.22,R*M.y*.5/e),R2=R*R,s=0.,f0=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
for(int i=0;i<16;i++){float a=(float(i)+.5)/16.,g=a*6.2831853*5.+f0;vec3 w=P(o+vec2(cos(g)*M.x/M.y,sin(g))*h*a)-c;float q=dot(w,w),k=max(0.,R2-q);s+=k*k*k*max(0.,(dot(w,n)-.006*e-.003)/(q+.002*R2+1e-7));}
gl_FragColor=vec4(max(.42,1.-s*2.5/(R2*R2*R*16.)),e,0.,1.);}`;
const BLUR=`uniform sampler2D t;uniform vec4 p;varying vec2 v;void main(){vec2 c=texture2D(t,v).rg;float s=c.r,w=1.;for(int i=1;i<5;i++){float g=exp(-float(i*i)*.09);for(int j=0;j<2;j++){vec2 q=textureLod(t,v+p.xy*float(i)*(j==0?1.:-1.),0.).rg;float k=g*max(0.,1.-abs(q.g-c.g)/(c.g*.035+.02));s+=q.r*k;w+=k;}}gl_FragColor=vec4(s/w,c.g,0.,1.);}`;
const MIX=`uniform sampler2D t,b,a;uniform vec4 p,g,s;varying vec2 v;
void main(){vec3 o=texture2D(t,v).rgb,c=o;float l=max(c.r,max(c.g,c.b));
if(p.y>0.){vec2 q=texture2D(a,v).rg;float k=mix(1.,q.r,p.y*(1.-smoothstep(.8,1.1,l)));k=mix(k,1.,smoothstep(p.w*.45,p.w,q.g));c*=mix(vec3(k),vec3(1.),vec3(.0,.03,.1)*(1.-k));}
c=min(c,1.);vec3 h=max(texture2D(b,v).rgb,0.)*p.x;h=h/(1.+h*.55);c+=h*(1.-c*c);
/* 색 보정: 어두운 곳은 조금 더 깊고 푸르게, 밝은 곳은 조금 따뜻하게. 가운데 밝기는 그대로 둡니다 */
float y=dot(c,vec3(.27,.6,.13));c=mix(vec3(y),c,g.x);vec3 e=c*c*(3.-2.*c);c=mix(c,e,g.y*(1.-smoothstep(.5,.9,y)));c+=vec3(-.006,.0,.012)*(1.-smoothstep(0.,.35,y))*s.y+vec3(.006,.0,-.012)*smoothstep(.45,.95,y)*s.y;
vec2 r=(v-.5)*vec2(s.x,1.);float d=dot(r,r)*4./(s.x*s.x+1.);c*=1.-p.z*d*d*.9;
c=mix(min(o,1.),c,g.z);gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;
const HF=THREE.HalfFloatType,UB=THREE.UnsignedByteType;
export class Post{
  constructor(app){this.app=app;const r=this.r=app.r;this.lv=0;this.to=0;this.k=0;this.K=1;this.ak=1;this.bad=false;this.raw=r.render.bind(r);this.in=false;
    // 어디서 그리든(업무, 회상, 엔딩, 기념사진) 화면에 바로 그리는 그림은 모두 여기를 지납니다
    // 그림자를 거르는 장면에서는 three 가 뼈와 여러 벌 찍기의 새 자리를 한 장 늦게 올립니다(몸이 머리카락보다 한 장 뒤처져 떨림). 장 번호를 먼저 넘겨 늘 새 자리로 그리게 합니다
    r.render=(s,c)=>{const sm=r.shadowMap;if(sm.enabled&&!sm.autoUpdate&&!sm.needsUpdate)r.info.render.frame++;if(!this.lv||this.bad||this.in||r.getRenderTarget()!==null||!c?.isCamera)return this.raw(s,c);try{this.draw(s,c);}catch(e){this.fail(e);this.raw(s,c);}};}
  fail(e){if(!this.bad)console.info('후처리 끔',e?.message||e);this.bad=true;this.lv=this.to=0;this.in=false;try{const r=this.r;r.autoClear=true;r.setRenderTarget(null);}catch(_){}this.free();}
  // 재질과 삼각형 하나
  make(){if(this.sc)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const U=n=>Object.fromEntries(n.map(k=>[k,{value:null}])),M=(f,u,o={})=>{const m=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,fog:false,...o});for(const k of['p','g','s','z','M'])if(u[k])u[k].value=new THREE.Vector4();return m;};
    this.m={bright:M(BRIGHT,U(['t','p'])),down:M(DOWN,U(['t','p'])),up:M(UP,U(['t','p']),{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true}),ao:M(AO,U(['d','z','M','p'])),blur:M(BLUR,U(['t','p'])),mix:M(MIX,U(['t','b','a','p','g','s']))};
    const d=new Uint8Array([255,255,0,255]);this.one=new THREE.DataTexture(d,1,1);this.one.needsUpdate=true;this.q=new THREE.Mesh(g,this.m.mix);this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);this.sc.matrixWorldAutoUpdate=false;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);}
  // 그릴 수 있는 형식인지 직접 만들어 봅니다(아이폰 사파리는 기기마다 다릅니다)
  can(type){this.ok??={};if(type in this.ok)return this.ok[type];const r=this.r,g=r.getContext(),t=new THREE.WebGLRenderTarget(4,4,{type,depthBuffer:false}),was=r.getRenderTarget();let ok=false;try{while(g.getError()&&!g.isContextLost());r.setRenderTarget(t);ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE&&!g.getError();}catch(_){}r.setRenderTarget(was);t.dispose();return this.ok[type]=ok;}
  // 0 없음, 1 휴대폰(번짐·색 보정, 8비트), 2 PC(번짐·색 보정), 3 PC(+접촉 그늘). now=false 이면 서서히 바뀝니다
  set(l,now=true){if(this.bad)l=0;if(l&&!this.sc)try{this.make();if(!this.test())throw Error('시험 그림이 다름');}catch(e){this.fail(e);return;}
    if(l>this.lv||now&&l!==this.lv){const up=!this.lv;this.lv=l;if(l)this.size();else this.free();if(up)this.k=now?1:0;}this.to=l;if(now){this.k=l?1:0;this.ak=l>2?1:0;}}
  get w0(){return this.r.domElement.width;}get h0(){return this.r.domElement.height;}
  rt(w,h,o={}){const t=new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:this.hdr?HF:UB,depthBuffer:false,generateMipmaps:false,...o});return t;}
  free(){for(const t of[this.main,...(this.B||[]),this.A1,this.A2])if(t){t.depthTexture?.dispose();t.dispose();}this.main=this.A1=this.A2=null;this.B=null;this.sz='';}
  size(){const w=this.w0,h=this.h0,l=this.lv,id=w+'x'+h+'/'+l;if(!l||id===this.sz)return;this.free();this.sz=id;this.hdr=this.can(HF);const hd=l>1&&this.hdr,ao=l>2&&this.hdr;const m=this.main=new THREE.WebGLRenderTarget(w,h,{type:hd?HF:UB,internalFormat:hd?'RGBA16F':'RGBA8',generateMipmaps:false,samples:4,resolveDepthBuffer:ao,colorSpace:THREE.SRGBColorSpace});m.isXRRenderTarget=true;/* 화면에 바로 그릴 때와 같은 셰이더를 쓰게 합니다 */
    if(ao){const d=m.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);d.minFilter=d.magFilter=THREE.NearestFilter;this.A1=this.rt(w/2,h/2);this.A2=this.rt(w/2,h/2);}
    const s0=l>1?2:4,n=l>1?5:4;this.B=Array.from({length:n},(_,i)=>this.rt(w/s0/2**i,h/s0/2**i));}
  pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.raw(this.sc,this.cam);}
  // 세기를 서서히 옮깁니다. 다 내려가면 그림판을 비웁니다
  tick(dt){if(!this.lv)return;const on=this.to>=this.lv||this.to>0;this.k=Math.max(0,Math.min(1,this.k+(on?dt:-dt)*1.1));this.ak=Math.max(0,Math.min(1,this.ak+(this.to>2?dt:-dt)*1.1));if(this.to<this.lv&&(this.to>0&&this.ak<=0||this.to<=0&&this.k<=0)){this.lv=this.to;if(this.lv)this.size();else this.free();}}
  draw(s,c){const r=this.r,M=this.m;if(r.xr?.isPresenting)return this.raw(s,c);this.size();const m=this.main,B=this.B,E=s.userData.post,o=k=>E?.[k]??DEF[k];this.in=true;const ac=r.autoClear,ar=r.info.autoReset;r.info.autoReset=false;if(ar)r.info.reset();
    r.setRenderTarget(m);if(!ac)r.clear();this.raw(s,c);r.autoClear=false;const sm=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;const T=x=>x.texture,sz=x=>[1/x.width,1/x.height];
    // 번짐
    {const u=M.bright.uniforms,k=this.lv>1?1:2;u.t.value=T(m);u.p.value.set(k/m.width,k/m.height,o('thr'),this.lv>1&&this.hdr?.1:.24);this.pass(M.bright,B[0]);for(let i=1;i<B.length;i++){const v=M.down.uniforms,[x,y]=sz(B[i-1]);v.t.value=T(B[i-1]);v.p.value.set(x,y,0,0);this.pass(M.down,B[i]);}for(let i=B.length-1;i>0;i--){const v=M.up.uniforms,[x,y]=sz(B[i]);v.t.value=T(B[i]);v.p.value.set(x*.5,y*.5,.86,0);this.pass(M.up,B[i-1]);}}
    const ao=this.lv>2&&this.A1&&c.isPerspectiveCamera&&o('ao')>0,far=E?.aoFar??90;if(ao){const u=M.ao.uniforms,e=c.projectionMatrix.elements,A=this.A1,C=this.A2;u.d.value=m.depthTexture;u.z.value.set(c.near,c.far,0,0);u.M.value.set(e[0],e[5],e[8],e[9]);u.p.value.set(1/m.width,1/m.height,o('r'),far);this.pass(M.ao,A);const v=M.blur.uniforms;v.t.value=T(A);v.p.value.set(1/A.width,0,0,0);this.pass(M.blur,C);v.t.value=T(C);v.p.value.set(0,1/A.height,0,0);this.pass(M.blur,A);}
    {const u=M.mix.uniforms;u.t.value=T(m);u.b.value=T(B[0]);u.a.value=ao?T(this.A1):this.one;u.p.value.set(o('bloom')*(this.lv>1?.62:.56),ao?o('ao')*.9*this.ak:0,o('vig')*.3,far);u.g.value.set(o('sat'),.11*o('con'),this.k*this.K,0);u.s.value.set(m.width/m.height,o('con'),0,0);this.pass(M.mix,null);}
    r.autoClear=ac;r.shadowMap.autoUpdate=sm;r.info.autoReset=ar;this.in=false;}
  // 켜기 전에 작은 그림을 한 번 지나게 해 보고, 나온 색이 맞는지 읽어 봅니다. 안 맞으면 조용히 예전 방식으로 갑니다
  test(){const r=this.r,g=r.getContext(),W=this.app,sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,2),q=new THREE.Mesh(this.q.geometry,new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(.5,.25,.75,THREE.SRGBColorSpace),toneMapped:false}));q.frustumCulled=false;q.position.z=-1;sc.add(q);while(g.getError()&&!g.isContextLost());
    this.hdr=this.can(HF);const T=[HF,UB].filter(t=>t===UB||this.hdr),a=r.getRenderTarget(),b=new Uint8Array(4),out=new THREE.WebGLRenderTarget(4,4,{type:UB,depthBuffer:false}),ac=r.autoClear;let ok=true;for(const t of T){const m=new THREE.WebGLRenderTarget(8,8,{type:t,internalFormat:t===HF?'RGBA16F':'RGBA8',samples:4,colorSpace:THREE.SRGBColorSpace});m.isXRRenderTarget=true;r.setRenderTarget(m);r.clear();this.raw(sc,cam);const u=this.m.mix.uniforms;u.t.value=m.texture;u.b.value=u.a.value=this.one;u.p.value.set(0,0,0,1);u.g.value.set(1,0,0,0);u.s.value.set(1,0,0,0);this.pass(this.m.mix,out);r.readRenderTargetPixels(out,1,1,1,1,b);const good=Math.abs(b[0]-128)<6&&Math.abs(b[1]-64)<6&&Math.abs(b[2]-191)<6;if(!good){if(t===HF){this.ok[HF]=this.hdr=false;}else ok=false;}m.dispose();}
    r.setRenderTarget(a);r.autoClear=ac;out.dispose();q.material.dispose();return ok&&!g.isContextLost();}
}

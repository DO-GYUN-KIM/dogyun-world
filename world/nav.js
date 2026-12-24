// 야외 길찾기: data/place.json의 1 m 격자에서 A*. 자동 주행과 바닥 안내선이 함께 씁니다.
import {Path} from '../core/kit.js';
export class Nav{constructor(g){this.g=g;this.c=g.c||1;this.y=g.y||null;this.f=g.f||new Uint8Array(g.w*g.h);let p=0,v=0;for(const n of g.rle||[]){if(v)this.f.fill(1,p,p+n);p+=n;v^=1;}
    this.dist();}
  // 나중에 세운 나무·가로등이 놓인 칸을 지웁니다
  carve(S,floor,r=.35){const g=this.g,H=g.h;let n=0;for(let k=0;k<this.f.length;k++)if(this.f[k]){const x=Math.floor(k/H)*this.c+g.x0,z=k%H*this.c+g.z0,q={x,z};if(S.push(q,r,floor(x,z))){this.f[k]=0;n++;}}if(n)this.dist();return n;}
  // 벽에서 먼 정도(0~4): 통로 가운데로 다니게 합니다
  dist(){const g=this.g,W=g.w,H=g.h,d=this.d=new Uint8Array(W*H);for(let i=0;i<W*H;i++)d[i]=this.f[i]?9:0;for(let k=1;k<5;k++)for(let i=1;i<W-1;i++)for(let j=1;j<H-1;j++){const q=i*H+j;if(d[q]===9&&(d[q-1]===k-1||d[q+1]===k-1||d[q-H]===k-1||d[q+H]===k-1))d[q]=k;}}
  free(x,z){const g=this.g,i=Math.round((x-g.x0)/this.c),j=Math.round((z-g.z0)/this.c);return i>=0&&j>=0&&i<g.w&&j<g.h&&!!this.f[i*g.h+j];}
  snap(x,z){const g=this.g,i0=Math.round((x-g.x0)/this.c),j0=Math.round((z-g.z0)/this.c);for(let r=0;r<18;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const i=i0+a,j=j0+b;if(i>=0&&j>=0&&i<g.w&&j<g.h&&this.f[i*g.h+j])return i*g.h+j;}return -1;}
  // 한 자리에서 걸어서 닿는 칸. near(x,z,r): 그 둘레에 닿는 칸이 있는가
  flood(x,z){const g=this.g,H=g.h,s=this.snap(x,z),R=new Uint8Array(this.f.length),Q=[s];if(s<0)return()=>false;R[s]=1;while(Q.length){const c=Q.pop();for(const o of[1,-1,H,-H,H+1,H-1,1-H,-H-1]){const n=c+o;if(n<0||n>=R.length||R[n]||!this.f[n]||this.y&&Math.abs(this.y[n]-this.y[c])>.5)continue;R[n]=1;Q.push(n);}}
    return(a,b,r=.6)=>{const k=Math.ceil(r/this.c),i0=Math.round((a-g.x0)/this.c),j0=Math.round((b-g.z0)/this.c);for(let i=i0-k;i<=i0+k;i++)for(let j=j0-k;j<=j0+k;j++)if(i>=0&&j>=0&&i<g.w&&j<g.h&&R[i*H+j]&&Math.hypot(i-i0,j-j0)*this.c<=r)return true;return false;};}
  find(x0,z0,x1,z1){const g=this.g,H=g.h,s=this.snap(x0,z0),e=this.snap(x1,z1);if(s<0||e<0)return null;const N=this.f.length,G=new Float32Array(N).fill(1e9),P=new Int32Array(N).fill(-1),done=new Uint8Array(N);const ei=Math.floor(e/H),ej=e%H,hq=[],hp=[];
    const push=(q,p)=>{let i=hq.length;hq.push(q);hp.push(p);while(i){const k=i-1>>1;if(hp[k]<=p)break;hq[i]=hq[k];hp[i]=hp[k];i=k;}hq[i]=q;hp[i]=p;},pop=()=>{const r=hq[0],q=hq.pop(),p=hp.pop(),n=hq.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hp[c+1]<hp[c])c++;if(hp[c]>=p)break;hq[i]=hq[c];hp[i]=hp[c];i=c;}hq[i]=q;hp[i]=p;}return r;};
    G[s]=0;push(s,0);const D=[[1,1],[-1,1],[H,1],[-H,1],[H+1,1.414],[H-1,1.414],[-H+1,1.414],[-H-1,1.414]];while(hq.length){const c=pop();if(c===e)break;if(done[c])continue;done[c]=1;for(const[o,w]of D){const n=c+o;if(n<0||n>=N||!this.f[n]||this.y&&Math.abs(this.y[n]-this.y[c])>.5)continue;const v=G[c]+w*(1+[0,2.4,.9,.3,.1][Math.min(4,this.d[n])]);if(v<G[n]){G[n]=v;P[n]=c;push(n,v+Math.hypot(Math.floor(n/H)-ei,n%H-ej));}}}
    if(P[e]<0&&s!==e)return null;let o=[];for(let c=e;c>=0;c=P[c])o.push([Math.floor(c/H)*this.c+g.x0,c%H*this.c+g.z0]);o.reverse();
    for(let k=0;k<3;k++)o=o.map((p,i)=>i&&i<o.length-1?[(o[i-1][0]+p[0]*2+o[i+1][0])/4,(o[i-1][1]+p[1]*2+o[i+1][1])/4]:p);o[0]=[x0,z0];o.push([x1,z1]);const q=o.filter((_,i)=>i%2===0||i===o.length-1);return q.length>1?new Path(q):null;}
}
// 실내 길찾기: 벽과 가구에서 30 cm 격자를 만들어 씁니다(층마다 처음 한 번).
export function indoorNav(A,c=.3,r=.3){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;const pts=[...A.spots.map(s=>[s.x,s.z]),...(A.recs||[]),...Object.values(A.spawn).map(s=>[s.x,s.z])];for(const[x,z]of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}x0-=4;z0-=4;x1+=4;z1+=4;
  const w=Math.ceil((x1-x0)/c)+1,h=Math.ceil((z1-z0)/c)+1,f=new Uint8Array(w*h),y=new Float32Array(w*h),q={x:0,z:0};for(let i=0;i<w;i++)for(let j=0;j<h;j++){const k=i*h+j,x=x0+i*c,z=z0+j*c;y[k]=A.floor(x,z);q.x=x;q.z=z;f[k]=A.solids.push(q,r,y[k])?0:1;}
  return new Nav({x0,z0,w,h,c,f,y});}

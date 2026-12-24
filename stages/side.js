// 잔업: ctx.side(없으면 app.sideId)로 고른 소형 게임 하나를 실행합니다.
import {SIDE} from './side/defs.js';
export default class Side{
  constructor(ctx){this.c=ctx;this.id=ctx.side??ctx.app.sideId??'merge';}
  async init(){const d=SIDE[this.id];if(!d)throw Error('잔업 없음: '+this.id);const m=await import(`./side/${this.id}.js`);this.m=new m.default(this.c,d);await this.m.init();}
  start(){this.m.start();}
  step(dt,i){this.m.step(dt,i);}
  bot(dt){return this.m.bot(dt);}
  frame(dt,t){this.m.frame(dt,t);}
  resize(w,h){this.m.resize?.(w,h);}
  dispose(){this.m?.dispose?.();}
}

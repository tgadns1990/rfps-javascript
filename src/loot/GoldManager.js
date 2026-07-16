import { GoldDrop } from './GoldDrop.js'

export const GOLD_DROP_SETTINGS=Object.freeze({normal:[4,11],pickupRadius:6.5,magnetSpeed:4,maxActive:90})
export class GoldManager{
  constructor(scene,player,currency,getStats){this.scene=scene;this.player=player;this.currency=currency;this.getStats=getStats;this.active=[];this.pool=[]}
  spawn(position,range=GOLD_DROP_SETTINGS.normal){
    if(this.active.length>=GOLD_DROP_SETTINGS.maxActive){this.currency.addGold(Math.floor((range[0]+range[1])/2));return}
    const drop=this.pool.pop()||new GoldDrop(this.scene),angle=Math.random()*Math.PI*2,radius=Math.random()*.55
    const point=position.clone();point.x+=Math.cos(angle)*radius;point.z+=Math.sin(angle)*radius;point.y=0
    drop.activate(point,range[0]+Math.floor(Math.random()*(range[1]-range[0]+1)));this.active.push(drop)
  }
  update(dt){const stats=this.getStats?.()||{};const radius=stats.goldPickupRadius||GOLD_DROP_SETTINGS.pickupRadius,speed=stats.goldMagnetSpeed||GOLD_DROP_SETTINGS.magnetSpeed
    this.active.slice().forEach(drop=>{if(!drop.update(dt,this.player.position,radius,speed))return;this.currency.addGold(drop.amount);this.recycle(drop)})}
  recycle(drop){drop.deactivate();const i=this.active.indexOf(drop);if(i>=0)this.active.splice(i,1);this.pool.push(drop)}
  dispose(){[...this.active,...this.pool].forEach(drop=>drop.dispose());this.active=[];this.pool=[]}
}

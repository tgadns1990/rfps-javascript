import {WAVE_EVENTS,eventChance} from './WaveEventData.js'
const EMPTY=Object.freeze({})
export class WaveEventManager{
  constructor({onStart,onEnd,onReward}={}){this.active=null;this.objectiveComplete=false;this.onStart=onStart;this.onEnd=onEnd;this.onReward=onReward;this.counts={}}
  startWave(wave,{isBoss=false,features=[]}={}){this.endWave(false);if(isBoss||[5,10,15,20].includes(wave)||Math.random()>=eventChance(wave))return null;const pool=WAVE_EVENTS.filter(e=>wave>=e.minimumWave&&wave<=e.maximumWave&&e.requiredFeatures.every(f=>features.includes(f)));if(!pool.length)return null;let roll=Math.random()*pool.reduce((n,e)=>n+e.weight,0);this.active=pool.find(e=>(roll-=e.weight)<=0)||pool[0];this.objectiveComplete=false;this.counts[this.active.eventId]=(this.counts[this.active.eventId]||0)+1;this.onStart?.(this.active,wave);return this.active}
  force(eventId,wave=1){this.endWave(false);this.active=WAVE_EVENTS.find(e=>e.eventId===eventId)||null;this.objectiveComplete=false;if(this.active)this.onStart?.(this.active,wave);return this.active}
  completeObjective(){if(!this.active||this.objectiveComplete)return false;this.objectiveComplete=true;if(this.active.requiresObjective&&this.active.completionReward){this.onReward?.(this.active.completionReward,this.active);this.objectiveRewarded=true}return true}
  endWave(reward=true){if(!this.active)return;const old=this.active,completed=!old.requiresObjective||this.objectiveComplete;this.active=null;if(reward&&completed&&!this.objectiveRewarded&&old.completionReward)this.onReward?.(old.completionReward,old);this.objectiveRewarded=false;this.onEnd?.(old,completed)}
  get modifiers(){return this.active?.modifiers||EMPTY}
  getSupplyModifiers(){const m=this.modifiers;return{chanceBonus:m.supplyChanceBonus||0,intervalMultiplier:m.supplyIntervalMultiplier||1,maxUnopened:m.maxUnopened||1,lifetimeMultiplier:m.supplyLifetimeMultiplier||1,categoryWeights:m.categoryWeights,guaranteedSupply:Boolean(m.guaranteedSupply)}}
  debug(){return{active:this.active?.eventId||null,modifiers:{...this.modifiers},counts:{...this.counts}}}
}

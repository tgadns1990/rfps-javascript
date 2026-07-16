import {CLASS_EVENT,CLASS_IDS,CLASS_DEFINITIONS} from './ClassData.js'
const KEY='rogueFpsClassRecordsV1'
export class ClassManager{
  constructor(saved={},storage=globalThis.localStorage,onChange=()=>{}){
    this.storage=storage;this.onChange=onChange
    this.availableClassIds=Object.values(CLASS_DEFINITIONS).filter(x=>x.enabled&&x.implemented).map(x=>x.classId)
    const currentPool=saved.classOfferPoolSize===this.availableClassIds.length
    this.offeredClassIds=currentPool&&Array.isArray(saved.offeredClassIds)?saved.offeredClassIds.filter(id=>this.availableClassIds.includes(id)).slice(0,2):[]
    this.classOfferGenerated=Boolean(currentPool&&saved.classOfferGenerated&&this.offeredClassIds.length===2)
    this.currentClassId=Object.values(CLASS_IDS).includes(saved.currentClassId)?saved.currentClassId:CLASS_IDS.UNCLASSED
    this.classEventUnlocked=Boolean(saved.classEventUnlocked||this.currentClassId!==CLASS_IDS.UNCLASSED)
    this.classEventCompleted=Boolean(saved.classEventCompleted||this.currentClassId!==CLASS_IDS.UNCLASSED)
    this.classSelectedAtLevel=saved.classSelectedAtLevel||null
    this.ability={gauge:Math.max(0,Math.min(100,saved.classAbilityStates?.gauge||0)),focusRemaining:Math.max(0,saved.classAbilityStates?.focusRemaining||0),power:Number.isFinite(saved.classAbilityStates?.power)?saved.classAbilityStates.power:100,specialArrow:saved.classAbilityStates?.specialArrow||'explosive',specialCharges:Math.max(0,saved.classAbilityStates?.specialCharges??3),parryRemaining:0,dashCooldown:0,combo:0}
    this.records=this.loadRecords();this.emit()
  }
  loadRecords(){try{return{classes:{},...(JSON.parse(this.storage?.getItem(KEY)||'null')||{})}}catch{return{classes:{}}}}
  weightedOffer(random=Math.random){const pool=this.availableClassIds.map(id=>CLASS_DEFINITIONS[id]),result=[];while(pool.length&&result.length<CLASS_EVENT.offerCount){let roll=random()*pool.reduce((n,x)=>n+x.offerWeight,0),index=pool.findIndex(x=>(roll-=x.offerWeight)<=0);if(index<0)index=pool.length-1;result.push(pool.splice(index,1)[0].classId)}return result}
  generateOffer(random=Math.random,force=false){if(this.classOfferGenerated&&!force)return this.offeredClassIds;this.offeredClassIds=this.weightedOffer(random);this.classOfferGenerated=this.offeredClassIds.length===2;this.emit();return this.offeredClassIds}
  setOffer(ids){const unique=[...new Set(ids)].filter(id=>this.availableClassIds.includes(id));if(unique.length!==2)return false;this.offeredClassIds=unique;this.classOfferGenerated=true;this.emit();return true}
  unlock(level){if(this.classEventCompleted||this.classEventUnlocked||level<CLASS_EVENT.requiredLevel)return false;this.classEventUnlocked=true;this.generateOffer();this.emit();return true}
  select(id,level){if(this.classEventCompleted||!this.offeredClassIds.includes(id)||!CLASS_DEFINITIONS[id])return false;this.currentClassId=id;this.classEventCompleted=true;this.classEventUnlocked=true;this.classSelectedAtLevel=level;this.ability={gauge:0,focusRemaining:0,power:id===CLASS_IDS.ENGINEER?100:0,specialArrow:'explosive',specialCharges:3,parryRemaining:0,dashCooldown:0,combo:0};const r=this.records.classes[id]||{selections:0,runs:0,highestWave:0,bossKills:0,stats:{}};r.selections++;r.runs++;this.records.classes[id]=r;this.saveRecords();this.emit();return true}
  addGauge(amount){this.ability.gauge=Math.min(100,this.ability.gauge+amount);if([CLASS_IDS.TACTICAL_OPERATOR,CLASS_IDS.RANGER].includes(this.currentClassId)&&this.ability.gauge>=100&&this.ability.focusRemaining<=0){this.ability.focusRemaining=6;this.ability.gauge=100}this.emit()}
  spendPower(amount){if(this.ability.power<amount)return false;this.ability.power-=amount;this.emit();return true}
  addPower(amount,max=100){this.ability.power=Math.min(max,this.ability.power+amount);this.emit()}
  update(dt){if(this.currentClassId===CLASS_IDS.ENGINEER)this.addPower(dt*2.2,100);if([CLASS_IDS.TACTICAL_OPERATOR,CLASS_IDS.RANGER].includes(this.currentClassId)){if(this.ability.focusRemaining>0){this.ability.focusRemaining=Math.max(0,this.ability.focusRemaining-dt);if(!this.ability.focusRemaining)this.ability.gauge=0}else this.ability.gauge=Math.max(0,this.ability.gauge-dt*1.2)}this.emit()}
  record(stat,amount=1){if(this.currentClassId===CLASS_IDS.UNCLASSED)return;const r=this.records.classes[this.currentClassId]||(this.records.classes[this.currentClassId]={selections:0,runs:1,highestWave:0,bossKills:0,stats:{}});r.stats[stat]=(r.stats[stat]||0)+amount;this.saveRecords()}
  recordWave(wave){if(this.currentClassId===CLASS_IDS.UNCLASSED)return;const r=this.records.classes[this.currentClassId];r.highestWave=Math.max(r.highestWave||0,wave);this.saveRecords()}
  saveRecords(){try{this.storage?.setItem(KEY,JSON.stringify(this.records))}catch{}}
  reset(){this.currentClassId=CLASS_IDS.UNCLASSED;this.classEventUnlocked=false;this.classEventCompleted=false;this.classSelectedAtLevel=null;this.offeredClassIds=[];this.classOfferGenerated=false;this.ability={gauge:0,focusRemaining:0,power:0,specialArrow:'explosive',specialCharges:3};this.emit()}
  emit(){this.onChange?.(this.getState())}
  getState(){return{availableClassIds:[...this.availableClassIds],classOfferPoolSize:this.availableClassIds.length,offeredClassIds:[...this.offeredClassIds],classOfferGenerated:this.classOfferGenerated,currentClassId:this.currentClassId,classEventUnlocked:this.classEventUnlocked,classEventCompleted:this.classEventCompleted,classSelectedAtLevel:this.classSelectedAtLevel,classAbilityStates:{...this.ability}}}
  getSaveState(){return this.getState()}
}

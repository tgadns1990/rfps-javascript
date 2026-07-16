import {getSkillData} from './SkillData.js'

export class SkillInventoryManager{
  constructor(saved={},onChange=()=>{}){this.onChange=onChange;this.selected=Math.max(0,Math.min(1,Number(saved.selectedSkillSlot)||0));this.cooldowns=[0,0];this.slots=[0,1].map(i=>{const raw=saved.skillSlots?.[i],data=getSkillData(raw?.skillId);return data?{skillId:data.skillId,currentStack:Math.min(data.maximumStack,Math.max(1,raw.currentStack|0)),upgradeLevel:Math.max(0,raw.upgradeLevel|0)}:null});this.emit()}
  add(skillId,count=1){const data=getSkillData(skillId);if(!data)return{accepted:false,reason:'invalid'};let slot=this.slots.find(s=>s?.skillId===skillId);if(slot){const added=Math.min(count,data.maximumStack-slot.currentStack);slot.currentStack+=added;this.emit();return{accepted:added>0,added,reason:added?'':'full'}}slot=this.slots.findIndex(s=>!s);if(slot<0)return{accepted:false,reason:'slots-full'};const added=Math.min(count,data.maximumStack);this.slots[slot]={skillId,currentStack:added,upgradeLevel:0};this.selected=slot;this.emit();return{accepted:true,added}}
  select(index){if(!this.slots.some(Boolean))return false;for(let n=0;n<2;n++){const i=(index+n+2)%2;if(this.slots[i]){this.selected=i;this.emit();return true}}return false}
  cycle(direction=1){return this.select(this.selected+(direction>=0?1:-1))}
  canUse(){const slot=this.slots[this.selected];return Boolean(slot&&slot.currentStack>0&&this.cooldowns[this.selected]<=0)}
  consume(){if(!this.canUse())return null;const slot=this.slots[this.selected],data=getSkillData(slot.skillId);slot.currentStack--;this.cooldowns[this.selected]=data.cooldown;if(slot.currentStack<=0)this.slots[this.selected]=null;this.select(this.selected);this.emit();return{...data,upgradeLevel:slot.upgradeLevel}}
  upgrade(skillId){const slot=this.slots.find(s=>s?.skillId===skillId);if(!slot||!getSkillData(skillId)?.upgradeEnabled)return false;slot.upgradeLevel=Math.min(5,slot.upgradeLevel+1);this.emit();return true}
  update(dt){let changed=false;this.cooldowns=this.cooldowns.map(v=>{const n=Math.max(0,v-dt);changed=changed||Math.ceil(n*10)!==Math.ceil(v*10);return n});if(changed)this.emit()}
  emit(){this.onChange?.(this.getViewState())}
  getViewState(){return{slots:this.slots.map((s,i)=>s?{...getSkillData(s.skillId),...s,cooldownRemaining:this.cooldowns[i]}:null),selected:this.selected}}
  getSaveState(){return{skillSlots:this.slots.map(s=>s&&{...s}),selectedSkillSlot:this.selected}}
  clearRuntime(){this.cooldowns=[0,0];this.emit()}
}

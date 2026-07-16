import { RARITY_COLORS } from '../items/ItemDatabase.js'
import { RARITY_DATA, WORKBENCH_RECIPES } from '../supply/SupplyData.js'

const allItems = (inventory) => [...inventory.hotbar, ...inventory.inventory].map(s => s.item).filter(Boolean)
const partCount = (inventory, id) => allItems(inventory).reduce((n, item) => n + (item.id === id ? item.quantity : 0), 0)

export class WorkbenchUI {
  constructor(container, inventory, { onClose, onUpgrade, onCraft, onFuse, onDismantle, skillInventory, onSkillUpgrade, getClassId } = {}) {
    this.inventory=inventory;this.skillInventory=skillInventory;this.getClassId=getClassId;this.onSkillUpgrade=onSkillUpgrade;this.onClose=onClose;this.onUpgrade=onUpgrade;this.onCraft=onCraft;this.onFuse=onFuse;this.onDismantle=onDismantle
    this.element=document.createElement('div');this.element.className='workbench-overlay';this.element.hidden=true
    this.element.innerHTML=`<section class="workbench-panel"><header><div><small>FIELD WORKBENCH</small><h2>작업대</h2></div><button data-action="close">×</button></header><p class="parts-count"></p><div class="workbench-list"></div><footer><button data-action="craft">부품 1개로 현재 총기 탄약 제작 (+30)</button></footer></section>`
    this.click=e=>this.handle(e);this.element.addEventListener('click',this.click);container.append(this.element)
  }
  open(){this.element.hidden=false;this.render()}
  close(){this.element.hidden=true}
  canFuse(item,items){return item.type==='weapon'&&item.id!=='basic_pistol'&&item.rarity!=='mythic'&&items.some(other=>other!==item&&other.id===item.id&&other.rarity===item.rarity)}
  render(){
    const items=allItems(this.inventory),classId=this.getClassId?.(),ranger=classId==='ranger',sword=classId==='sword_master',display=items.filter(item=>['weapon','skill','passive'].includes(item.type)&&(!ranger||item.type!=='weapon'||item.weaponData?.family==='RangedBow')&&(!sword||item.type!=='weapon'||item.weaponData?.family==='MeleeSword'))
    this.element.querySelector('footer').hidden=sword
    this.element.querySelector('.parts-count').textContent=`일반 부품 ${partCount(this.inventory,'weapon_parts')} · 만능 부품 ${partCount(this.inventory,'universal_parts')}`
    this.element.querySelector('.workbench-list').innerHTML=display.length?display.map(item=>{
      const level=item.extraData.upgradeLevel||0,special=item.extraData.specialLevel||0,max=RARITY_DATA[item.rarity]?.maxUpgrade||2,cost=WORKBENCH_RECIPES.upgradeBase[level]||16,specialCost=WORKBENCH_RECIPES.upgradeBase[special]||16
      const next=item.weaponData?.family==='MeleeSword'?'검 공격·검기·돌진 피해 +10%':item.type==='weapon'?'피해량 +10%, 최대 탄약 +10':item.type==='skill'?'피해량·범위 +8%':'고유 효과 +10%'
      const specialButton=item.type==='weapon'&&item.id!=='basic_pistol'&&item.rarity!=='common'?`<button data-action="upgrade" data-mode="special" data-uid="${item.uniqueId}" ${special>=max?'disabled':''}>고유 강화 · 부품 ${specialCost}</button>`:''
      const fuseButton=this.canFuse(item,items)?`<button data-action="fuse" data-uid="${item.uniqueId}">동일 무기 2개 합성 승급</button>`:''
      const dismantleButton=(item.type==='weapon'&&item.id!=='basic_pistol')||item.type==='skill'?`<button data-action="dismantle" data-uid="${item.uniqueId}">1개 분해</button>`:''
      return `<article style="--rarity:${RARITY_COLORS[item.rarity]}"><b>${item.name}</b><span>${item.type.toUpperCase()} · ${item.rarity.toUpperCase()} · 일반 +${level}/${max}${item.type==='weapon'?` · 고유 +${special}/${max}`:''}${item.quantity>1?` · ${item.quantity}개`:''}</span><p>다음 강화: ${next}</p><div class="workbench-actions"><button data-action="upgrade" data-mode="normal" data-uid="${item.uniqueId}" ${level>=max?'disabled':''}>일반 강화 · 부품 ${cost}</button>${specialButton}${fuseButton}${dismantleButton}</div></article>`
    }).join(''):'<p>작업 가능한 아이템이 없습니다.</p>'
    const skills=this.skillInventory?.getViewState().slots.filter(Boolean)||[]
    if(skills.length)this.element.querySelector('.workbench-list').insertAdjacentHTML('beforeend',skills.map(skill=>{const cost=WORKBENCH_RECIPES.upgradeBase[skill.upgradeLevel]||16;return `<article style="--rarity:${RARITY_COLORS[skill.rarity]}"><b>${skill.displayName}</b><span>SKILL · +${skill.upgradeLevel}/5 · 보유 ${skill.currentStack}</span><p>다음 강화: 피해·범위·지속시간 +8%</p><div class="workbench-actions"><button data-action="skill-upgrade" data-skill-id="${skill.skillId}" ${skill.upgradeLevel>=5?'disabled':''}>스킬 강화 · 부품 ${cost}</button></div></article>`}).join(''))
  }
  handle(e){const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;if(action==='close')this.onClose?.();else if(action==='craft')this.onCraft?.();else if(action==='upgrade')this.onUpgrade?.(b.dataset.uid,b.dataset.mode||'normal');else if(action==='skill-upgrade')this.onSkillUpgrade?.(b.dataset.skillId);else if(action==='fuse')this.onFuse?.(b.dataset.uid);else if(action==='dismantle')this.onDismantle?.(b.dataset.uid);this.render()}
  dispose(){this.element.removeEventListener('click',this.click);this.element.remove()}
}

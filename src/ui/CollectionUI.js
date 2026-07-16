import { buildCollectionCatalog } from '../collection/CollectionCatalog.js'
import { RARITY_COLORS } from '../items/ItemDatabase.js'
import { getWeaponVisualProfile } from '../weapons/WeaponVisualData.js'

const TABS = [['weapons','무기'],['skills','스킬'],['passives','패시브'],['enemies','적']]
TABS.push(['classes','CLASSES'])

TABS.push(['environment','HAZARDS'])
TABS.push(['events','EVENTS'])

export class CollectionUI {
  constructor(container, manager, masteryManager) {
    this.manager = manager; this.masteryManager=masteryManager; this.catalog = buildCollectionCatalog(); this.category = 'weapons'; this.selected = null; this.onClose = null; this.newIds=new Set()
    this.element = document.createElement('div'); this.element.className = 'collection-overlay'; this.element.hidden = true
    this.element.innerHTML = `<section class="collection-shell"><header><div><small>ARCHIVE // COLLECTION</small><h2>도감</h2></div><div class="collection-total"></div><button class="collection-close" data-action="close">×</button></header><nav class="collection-tabs"></nav><div class="collection-filters"><input type="search" placeholder="이름 검색"><select data-filter="rarity"><option value="all">모든 희귀도</option>${Object.keys(RARITY_COLORS).map(r=>`<option value="${r}">${r.toUpperCase()}</option>`).join('')}</select><select data-filter="state"><option value="all">전체</option><option value="found">발견</option><option value="unknown">미발견</option></select></div><main><div class="collection-list"></div><article class="collection-detail"></article></main></section>`
    container.append(this.element)
    this.click=e=>this.handleClick(e); this.input=()=>this.renderList(); this.key=e=>this.handleKey(e)
    this.element.addEventListener('click',this.click); this.element.addEventListener('input',this.input); this.element.addEventListener('change',this.input); document.addEventListener('keydown',this.key)
    this.unsubscribe=manager.subscribe(()=>{if(!this.element.hidden)this.render()});this.unsubscribeMastery=masteryManager?.subscribe(()=>{if(!this.element.hidden)this.render()})
  }
  open({onClose,newIds=[]}={}) { if(!this.element.hidden)return; this.onClose=onClose;this.newIds=new Set(newIds); this.element.hidden=false; this.render(); this.element.querySelector('input').focus() }
  close() { if(this.element.hidden)return; this.element.hidden=true; const callback=this.onClose; this.onClose=null; callback?.() }
  render() {
    this.element.querySelector('.collection-tabs').innerHTML=TABS.map(([id,label])=>{const entries=this.catalog.filter(e=>e.category===id),found=entries.filter(e=>this.manager.get(e.id).discovered).length;return`<button data-category="${id}" class="${id===this.category?'active':''}">${label}<small>${found}/${entries.length}</small></button>`}).join('')
    const found=this.catalog.filter(e=>this.manager.get(e.id).discovered).length,summary=this.masteryManager?.getSummary(); this.element.querySelector('.collection-total').textContent=`DISCOVERED ${found}/${this.catalog.length}${summary?` · ENEMY ${summary.enemy} · WEAPON ${summary.weapon} · MASTERY ${summary.total}/${summary.max}`:''}`; this.renderList()
  }
  filtered() { const search=this.element.querySelector('input').value.trim().toLowerCase(),rarity=this.element.querySelector('[data-filter="rarity"]').value,state=this.element.querySelector('[data-filter="state"]').value;return this.catalog.filter(e=>e.category===this.category).filter(e=>{const found=this.manager.get(e.id).discovered;return(!search||e.name.toLowerCase().includes(search))&&(rarity==='all'||e.rarity===rarity)&&(state==='all'||state==='found'&&found||state==='unknown'&&!found)}) }
  renderList() { const entries=this.filtered();if(!entries.some(e=>e.id===this.selected))this.selected=entries[0]?.id||null;this.element.querySelector('.collection-list').innerHTML=entries.map(e=>{const s=this.manager.get(e.id),isNew=this.newIds.has(e.id);return`<button data-entry="${e.id}" class="${e.id===this.selected?'active':''} ${s.discovered?'':'locked'} ${isNew?'is-new':''}" style="--rarity:${RARITY_COLORS[e.rarity]}"><b>${s.favorite?'★ ':''}${s.discovered?e.icon:'?'}</b><span>${s.discovered?e.name:'???'}${isNew?'<em>NEW</em>':''}<small>${s.discovered?e.rarity.toUpperCase():'UNKNOWN'}</small></span></button>`}).join('')||'<p class="collection-empty">표시할 항목이 없습니다.</p>';this.renderDetail() }
  renderDetail() {
    const e=this.catalog.find(x=>x.id===this.selected),d=this.element.querySelector('.collection-detail');if(!e){d.innerHTML='';return}
    const s=this.manager.get(e.id);if(!s.discovered){d.innerHTML=`<div class="collection-preview locked"><b>?</b></div><p class="section-number">UNDISCOVERED</p><h3>???</h3><p>${e.hint}</p>`;return}
    const m=this.masteryManager?.get(e.category,e.id),statsRevealed=!m||m.rewards[0]?.unlocked
    const stats=Object.entries(e.stats||{}).filter(([,v])=>v!=null).map(([k,v])=>`<div><dt>${k}</dt><dd>${statsRevealed?v:'???'}</dd></div>`).join('')
    const mastery=m?`<section class="mastery-panel"><h4>숙련도 ${m.currentTier>=5?'MAX':['I','II','III','IV','V'][m.currentTier]}</h4><div class="mastery-progress"><i style="width:${m.next?Math.min(100,m.value/m.next.requiredValue*100):100}%"></i></div><b>${m.value} / ${m.next?.requiredValue||m.value}</b><p>다음 보상 · ${m.next?.description||'모든 숙련도 완료'}</p><ul>${m.rewards.map(r=>`<li class="${r.unlocked?'unlocked':''}">${r.unlocked?'✓':'○'} ${r.requiredValue} · ${r.description}</li>`).join('')}</ul></section>`:''
    const profile=e.category==='weapons'&&e.id!=='basic_pistol'?getWeaponVisualProfile(e.id,e.rarity):null,preview=profile?`<div class="collection-preview weapon-blueprint ${profile.rarity}" style="--rarity:${RARITY_COLORS[e.rarity]}"><i class="stock"></i><i class="body"></i><i class="barrel"></i><i class="mag"></i><i class="optic"></i><i class="core"></i></div>`:`<div class="collection-preview" style="--rarity:${RARITY_COLORS[e.rarity]}"><b>${e.icon}</b></div>`
    d.innerHTML=`${preview}<p class="section-number">${e.category.toUpperCase()} · ${e.rarity.toUpperCase()}</p><h3>${e.name}</h3><p>${e.description}</p><h4>획득 방법</h4><p>${e.acquisition}</p><dl>${stats}</dl>${!statsRevealed?'<p class="mastery-locked-stats">숙련도 I 달성 시 정확한 수치가 공개됩니다.</p>':''}${profile?`<h4>외형 프로필</h4><p>${profile.attachmentIds.join(' · ')}</p>`:''}${e.effects?.length?`<h4>특수 능력</h4><ul>${e.effects.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${mastery}<footer><span>획득 ${s.count||0} · 처치 ${s.kills||0} · 최고 강화 +${s.highestUpgrade||0}</span><button data-action="favorite">${s.favorite?'★ 즐겨찾기 해제':'☆ 즐겨찾기'}</button></footer>`
  }
  handleClick(e) { if(e.target.closest('[data-action="close"]'))return this.close();const tab=e.target.closest('[data-category]');if(tab){this.category=tab.dataset.category;this.selected=null;return this.render()}const entry=e.target.closest('[data-entry]');if(entry){this.selected=entry.dataset.entry;return this.renderList()}if(e.target.closest('[data-action="favorite"]')){this.manager.toggleFavorite(this.selected);this.renderList()} }
  handleKey(e) { if(this.element.hidden)return;if(e.key==='Escape'){e.preventDefault();return this.close()}if(e.key.toLowerCase()==='f'&&document.activeElement?.type!=='search'){this.manager.toggleFavorite(this.selected);return this.renderList()}const entries=this.filtered(),index=entries.findIndex(x=>x.id===this.selected);if((e.key==='ArrowDown'||e.key==='ArrowUp')&&entries.length){e.preventDefault();this.selected=entries[(index+(e.key==='ArrowDown'?1:-1)+entries.length)%entries.length].id;this.renderList()}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const i=TABS.findIndex(x=>x[0]===this.category);this.category=TABS[(i+(e.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length][0];this.selected=null;this.render()} }
  dispose() { this.element.removeEventListener('click',this.click);this.element.removeEventListener('input',this.input);this.element.removeEventListener('change',this.input);document.removeEventListener('keydown',this.key);this.unsubscribe?.();this.unsubscribeMastery?.();this.element.remove() }
}

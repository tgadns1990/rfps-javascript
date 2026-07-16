export class BossUI{
  constructor(container){this.element=document.createElement('div');this.element.className='boss-hud';this.element.hidden=true;this.element.innerHTML='<div class="boss-hud__meta"><strong>THE BRUTE</strong><span>PHASE 1</span></div><div class="boss-hud__track"><i></i><b></b><em class="mark mark--70"></em><em class="mark mark--35"></em></div><small></small>';container.append(this.element)}
  show(boss){this.element.hidden=false;this.element.querySelector('strong').textContent=boss.data.name;this.update(boss)}
  update(boss){const ratio=Math.max(0,boss.health/boss.data.maxHealth);this.element.querySelector('i').style.transform=`scaleX(${ratio})`;this.element.querySelector('span').textContent=`PHASE ${boss.phase}${boss.phase>=3?' · CORE EXPOSED':''}`;this.element.querySelector('small').textContent=`${Math.ceil(boss.health)} / ${boss.data.maxHealth}`;this.element.classList.toggle('is-enraged',boss.phase>=2);this.element.classList.toggle('is-final',boss.data.id==='map1_overlord');this.element.classList.toggle('phase-three',boss.phase===3)}
  weakHit(){this.element.classList.remove('is-weak-hit');void this.element.offsetWidth;this.element.classList.add('is-weak-hit')}
  hide(){this.element.hidden=true}dispose(){this.element.remove()}
}

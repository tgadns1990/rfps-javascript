export class GameOverScreen{
  constructor(container,{onRestart,onMenu}={}){
    this.element=document.createElement('div');this.element.className='game-over-overlay';this.element.hidden=true
    this.element.innerHTML=`<section class="game-over-panel"><p class="section-number">RUN TERMINATED</p><h2>YOU DIED</h2><p>이번 진행을 처음부터 다시 시작합니다.</p><div><button data-action="restart" class="menu-button menu-button--primary" type="button">재시작</button><button data-action="menu" class="menu-button" type="button">메인 메뉴</button></div></section>`
    this.onClick=(event)=>{const action=event.target.closest('button')?.dataset.action;if(action==='restart')onRestart?.();else if(action==='menu')onMenu?.()}
    this.element.addEventListener('click',this.onClick);container.append(this.element)
  }
  show(){this.element.hidden=false;this.element.querySelector('[data-action="restart"]')?.focus()}
  hide(){this.element.hidden=true}
  dispose(){this.element.removeEventListener('click',this.onClick);this.element.remove()}
}

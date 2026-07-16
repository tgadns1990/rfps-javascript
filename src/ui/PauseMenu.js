export class PauseMenu {
  constructor(container, actions) {
    this.actions = actions
    this.element = document.createElement('div')
    this.element.className = 'pause-overlay'
    this.element.hidden = true
    this.element.innerHTML = `<div class="pause-panel pause-main"><p class="section-number">RUN PAUSED</p><h2>일시정지</h2><button class="menu-button" data-action="continue">계속하기</button><button class="menu-button" data-action="save">저장하기</button><button class="menu-button" data-action="settings">설정</button><button class="menu-button" data-action="collection">COLLECTION · 도감</button><button class="menu-button" data-action="exit">메인 메뉴</button></div><div class="pause-panel exit-confirm" hidden><p class="section-number">LEAVE RUN</p><h2>메인 메뉴</h2><p>현재 진행 상황을 저장하시겠습니까?</p><button class="menu-button" data-action="save-exit">저장 후 나가기</button><button class="menu-button danger-button" data-action="exit-without-save">저장하지 않고 나가기</button><button class="menu-button" data-action="cancel-exit">취소</button></div>`
    container.append(this.element)
    this.onClick = (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action
      if (!action) return
      if (action === 'exit') return this.showExitConfirm(true)
      if (action === 'cancel-exit') return this.showExitConfirm(false)
      this.actions[action]?.()
    }
    this.element.addEventListener('click', this.onClick)
  }
  show() { this.element.hidden = false; this.showExitConfirm(false) }
  hide() { this.element.hidden = true }
  showExitConfirm(show) { this.element.querySelector('.pause-main').hidden = show; this.element.querySelector('.exit-confirm').hidden = !show }
  dispose() { this.element.removeEventListener('click', this.onClick); this.element.remove() }
}

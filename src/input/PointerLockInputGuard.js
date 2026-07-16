const BLOCKED_CODES = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'Space', 'KeyR', 'KeyF', 'KeyE', 'KeyQ', 'KeyC', 'Tab',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
  'Digit6', 'Digit7', 'Digit8', 'Digit9',
])

export class PointerLockInputGuard {
  constructor(domElement) {
    this.domElement = domElement
    this.onKeyboard = (event) => this.blockKeyboard(event)
    this.onMouse = (event) => this.blockMouse(event)
    this.onContextMenu = (event) => this.blockContextMenu(event)
    this.onWheel = (event) => this.blockWheel(event)

    // capture 단계에서 preventDefault를 적용하되 전파는 유지해 게임 입력 코드가 이벤트를 받을 수 있게 합니다.
    document.addEventListener('keydown', this.onKeyboard, true)
    document.addEventListener('keyup', this.onKeyboard, true)
    document.addEventListener('mousedown', this.onMouse, true)
    document.addEventListener('mouseup', this.onMouse, true)
    document.addEventListener('auxclick', this.onMouse, true)
    document.addEventListener('contextmenu', this.onContextMenu, true)
    document.addEventListener('wheel', this.onWheel, { capture: true, passive: false })
  }

  isActive() {
    return document.pointerLockElement === this.domElement
  }

  blockKeyboard(event) {
    if (!this.isActive() || !BLOCKED_CODES.has(event.code)) return
    event.preventDefault()
  }

  blockMouse(event) {
    if (!this.isActive() || ![0, 1, 2].includes(event.button)) return
    event.preventDefault()
  }

  blockContextMenu(event) {
    if (!this.isActive()) return
    event.preventDefault()
    event.stopPropagation()
  }

  blockWheel(event) {
    if (!this.isActive()) return
    event.preventDefault()
  }

  dispose() {
    document.removeEventListener('keydown', this.onKeyboard, true)
    document.removeEventListener('keyup', this.onKeyboard, true)
    document.removeEventListener('mousedown', this.onMouse, true)
    document.removeEventListener('mouseup', this.onMouse, true)
    document.removeEventListener('auxclick', this.onMouse, true)
    document.removeEventListener('contextmenu', this.onContextMenu, true)
    document.removeEventListener('wheel', this.onWheel, true)
  }
}

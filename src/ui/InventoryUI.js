import { RARITY_COLORS } from '../items/ItemDatabase.js'
import { createUniqueId } from '../items/ItemInstance.js'

export class InventoryUI {
  constructor(container, manager, callbacks = {}) {
    this.manager = manager; this.onClose = callbacks.onClose; this.onDrop = callbacks.onDrop; this.onMessage = callbacks.onMessage
    this.held = null; this.origin = null; this.hovered = null; this.dragStart = null
    this.element = document.createElement('div'); this.element.className = 'inventory-overlay'; this.element.hidden = true
    this.element.innerHTML = `<section class="inventory-panel">
      <header><div><p class="section-number">FIELD STORAGE</p><h2>인벤토리</h2></div><span class="inventory-gold">GOLD <strong>0</strong></span></header>
      <div class="inventory-grid" data-area="inventory"></div>
      <p class="inventory-label">HOTBAR</p><div class="inventory-grid inventory-hotbar-grid" data-area="hotbar"></div>
      <footer><button class="inventory-use" type="button">아이템 사용</button><span>I / ESC 닫기 · Shift 빠른 이동</span></footer>
    </section><div class="item-tooltip" hidden></div><div class="cursor-item" hidden></div>`
    container.append(this.element)
    this.cursorItem = this.element.querySelector('.cursor-item'); this.tooltip = this.element.querySelector('.item-tooltip')
    this.onPointerDown = (event) => this.handlePointerDown(event)
    this.onPointerMove = (event) => this.moveCursor(event)
    this.onPointerUp = (event) => this.handlePointerUp(event)
    this.onContextMenu = (event) => event.preventDefault()
    this.onUseClick = () => this.useHovered()
    this.element.addEventListener('pointerdown', this.onPointerDown)
    this.element.addEventListener('pointermove', this.onPointerMove)
    this.element.addEventListener('pointerup', this.onPointerUp)
    this.element.addEventListener('contextmenu', this.onContextMenu)
    this.element.querySelector('.inventory-use').addEventListener('click', this.onUseClick)
  }

  open() { this.element.hidden = false; this.render(this.manager.getViewState()) }
  isOpen() { return !this.element.hidden }

  close() {
    this.returnHeldItem(); this.element.hidden = true; this.tooltip.hidden = true; this.hovered = null
  }

  render(state) {
    this.renderGrid('inventory', state.inventory)
    this.renderGrid('hotbar', state.hotbar)
    this.element.querySelector('.inventory-gold strong').textContent = state.currency
    this.renderHeld()
  }

  renderGrid(area, slots) {
    const grid = this.element.querySelector(`[data-area="${area}"]`)
    grid.innerHTML = slots.map((slot, index) => this.slotMarkup(area, index, slot.item)).join('')
  }

  slotMarkup(area, index, item) {
    const rarity = item ? RARITY_COLORS[item.rarity] : '#3f4d47'
    return `<button class="inventory-slot" data-area="${area}" data-index="${index}" style="--rarity:${rarity}" type="button">
      ${item ? `<b>${item.icon}</b><em>${item.quantity > 1 ? item.quantity : ''}</em>` : ''}</button>`
  }

  handlePointerDown(event) {
    if (event.target.closest('.inventory-use')) return
    const slotElement = event.target.closest('.inventory-slot')
    if (!slotElement) {
      if (this.held && event.target === this.element) this.dropHeld()
      return
    }
    event.preventDefault()
    const area = slotElement.dataset.area; const index = Number(slotElement.dataset.index)
    this.hovered = { area, index }
    const hadHeldItem = Boolean(this.held)
    if (event.shiftKey && event.button === 0 && !this.held) this.manager.quickMove(area, index)
    else if (event.button === 2) this.rightClick(area, index)
    else if (event.button === 0) this.leftClick(area, index)
    if (event.button === 0 && !hadHeldItem && this.held) this.dragStart = { x: event.clientX, y: event.clientY, area, index }
    this.render(this.manager.getViewState()); this.showTooltip(slotElement, area, index)
  }

  handlePointerUp(event) {
    if (!this.dragStart || !this.held) { this.dragStart = null; return }
    const moved = Math.hypot(event.clientX - this.dragStart.x, event.clientY - this.dragStart.y) > 8
    if (!moved) { this.dragStart = null; return }
    const target = event.target.closest('.inventory-slot')
    if (target) {
      const area = target.dataset.area; const index = Number(target.dataset.index)
      if (area !== this.dragStart.area || index !== this.dragStart.index) this.leftClick(area, index)
    } else if (event.target === this.element) this.dropHeld()
    this.dragStart = null; this.render(this.manager.getViewState())
  }

  leftClick(area, index) {
    const slot = this.manager.getSlot(area, index)
    if (!this.held) {
      if (!slot?.item) return
      this.held = slot.clear(); this.origin = { area, index }; return
    }
    if (!slot.item) { slot.item = this.held; this.held = null; this.origin = null; this.manager.emitChange(); return }
    if (slot.item.id === this.held.id && slot.item.quantity < slot.item.maxStack) {
      const moved = Math.min(this.held.quantity, slot.item.maxStack - slot.item.quantity)
      slot.item.quantity += moved; this.held.quantity -= moved
      if (this.held.quantity <= 0) { this.held = null; this.origin = null }
    } else { const swapped = slot.item; slot.item = this.held; this.held = swapped }
    this.manager.emitChange()
  }

  rightClick(area, index) {
    const slot = this.manager.getSlot(area, index)
    if (!this.held) {
      if (!slot?.item) return
      if (slot.item.usable && ['consumable','skill'].includes(slot.item.type)) {
        if (!this.manager.useSlot(area, index)) this.onMessage?.('지금은 사용할 수 없습니다')
        return
      }
      const amount = Math.ceil(slot.item.quantity / 2)
      this.held = { ...slot.item, uniqueId: createUniqueId(), extraData: { ...slot.item.extraData }, quantity: amount }
      slot.item.quantity -= amount; if (slot.item.quantity <= 0) slot.item = null
      this.origin = { area, index }; this.manager.emitChange(); return
    }
    if (!slot.item) {
      slot.item = { ...this.held, uniqueId: createUniqueId(), extraData: { ...this.held.extraData }, quantity: 1 }; this.held.quantity -= 1
    } else if (slot.item.id === this.held.id && slot.item.quantity < slot.item.maxStack) {
      slot.item.quantity += 1; this.held.quantity -= 1
    }
    if (this.held.quantity <= 0) { this.held = null; this.origin = null }
    this.manager.emitChange()
  }

  useHovered() {
    if (!this.hovered) return
    if (!this.manager.useSlot(this.hovered.area, this.hovered.index)) this.onMessage?.('현재 사용할 수 없는 아이템입니다')
  }

  returnHeldItem() {
    if (!this.held) return
    const originSlot = this.origin && this.manager.getSlot(this.origin.area, this.origin.index)
    if (originSlot?.isEmpty()) originSlot.item = this.held
    else {
      const remaining = this.manager.addItem(this.held.id, this.held.quantity)
      if (remaining > 0 && this.manager.canDrop(this.held)) this.onDrop?.({ ...this.held, quantity: remaining })
    }
    this.held = null; this.origin = null; this.manager.ensureBasicPistol(); this.manager.emitChange()
  }

  dropHeld() {
    if (!this.manager.canDrop(this.held)) { this.onMessage?.('기본 권총은 버릴 수 없습니다'); return }
    if (this.onDrop?.(this.held)) { this.held = null; this.origin = null; this.manager.emitChange() }
  }

  moveCursor(event) {
    this.cursorItem.style.left = `${event.clientX + 14}px`; this.cursorItem.style.top = `${event.clientY + 14}px`
    const slot = event.target.closest('.inventory-slot')
    if (!slot) { this.tooltip.hidden = true; return }
    this.hovered = { area: slot.dataset.area, index: Number(slot.dataset.index) }
    this.showTooltip(slot, this.hovered.area, this.hovered.index)
  }

  showTooltip(element, area, index) {
    const item = this.manager.getSlot(area, index)?.item
    if (!item) { this.tooltip.hidden = true; return }
    this.tooltip.innerHTML = `<strong style="color:${RARITY_COLORS[item.rarity]}">${item.name}</strong><span>${item.rarity.toUpperCase()} · ${item.type}</span><p>${item.description}</p><small>수량 ${item.quantity} / ${item.maxStack}</small>`
    const rect = element.getBoundingClientRect(); this.tooltip.style.left = `${Math.min(innerWidth - 260, rect.right + 10)}px`; this.tooltip.style.top = `${Math.max(8, rect.top)}px`; this.tooltip.hidden = false
  }

  renderHeld() {
    this.cursorItem.hidden = !this.held
    this.cursorItem.innerHTML = this.held ? `<b>${this.held.icon}</b><em>${this.held.quantity}</em>` : ''
  }

  dispose() {
    this.element.removeEventListener('pointerdown', this.onPointerDown); this.element.removeEventListener('pointermove', this.onPointerMove)
    this.element.removeEventListener('pointerup', this.onPointerUp)
    this.element.removeEventListener('contextmenu', this.onContextMenu); this.element.querySelector('.inventory-use').removeEventListener('click', this.onUseClick)
    this.element.remove()
  }
}

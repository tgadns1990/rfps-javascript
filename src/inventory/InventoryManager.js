import { InventorySlot } from './InventorySlot.js'
import { createItemInstance, serializeItem } from '../items/ItemInstance.js'
import { getItemDefinition } from '../items/ItemDatabase.js'

export const INVENTORY_SIZE = 27
export const HOTBAR_SIZE = 9

export class InventoryManager {
  constructor(saved = {}, callbacks = {}) {
    this.inventory = Array.from({ length: INVENTORY_SIZE }, () => new InventorySlot())
    this.hotbar = Array.from({ length: HOTBAR_SIZE }, () => new InventorySlot())
    this.selectedHotbarIndex = this.validIndex(saved.selectedHotbarIndex)
    this.onChange = callbacks.onChange
    this.onEquip = callbacks.onEquip
    this.onSelect = callbacks.onSelect
    this.onUse = callbacks.onUse
    this.addCurrency = callbacks.addCurrency
    this.getCurrency = callbacks.getCurrency
    this.onWeaponAcquired = callbacks.onWeaponAcquired
    this.onItemAcquired = callbacks.onItemAcquired
    this.restore(saved)
    this.ensureBasicPistol()
    this.emitChange()
  }

  validIndex(value) { return Number.isInteger(value) && value >= 0 && value < HOTBAR_SIZE ? value : 0 }

  restore(saved) {
    const seenPistol = { value: false }
    this.restoreSlots(this.inventory, saved.inventorySlots, seenPistol)
    this.restoreSlots(this.hotbar, saved.hotbarSlots, seenPistol)
  }

  restoreSlots(target, savedSlots, seenPistol) {
    if (!Array.isArray(savedSlots)) return
    savedSlots.slice(0, target.length).forEach((raw, index) => {
      const definition = getItemDefinition(raw?.id)
      if (!definition || !Number.isFinite(raw.quantity) || raw.quantity <= 0) return
      if (raw.id === 'basic_pistol') {
        if (seenPistol.value) return
        seenPistol.value = true
      }
      target[index].item = createItemInstance(raw.id, Math.min(raw.quantity, definition.maxStack), raw)
    })
  }

  ensureBasicPistol() {
    if (this.findItem('basic_pistol')) return
    const target = this.hotbar[0].isEmpty() ? this.hotbar[0] : this.firstEmpty(this.hotbar) || this.firstEmpty(this.inventory)
    if (target) target.item = createItemInstance('basic_pistol')
    else {
      // 손상된 저장이 모든 칸을 채운 경우에도 기본 무기는 반드시 복구합니다.
      this.hotbar[0].item = createItemInstance('basic_pistol')
    }
  }

  findItem(id) { return [...this.hotbar, ...this.inventory].find((slot) => slot.item?.id === id) }
  firstEmpty(slots) { return slots.find((slot) => slot.isEmpty()) || null }

  // 반환값은 인벤토리에 들어가지 못하고 월드에 남아야 하는 수량입니다.
  addItem(id, quantity) {
    const definition = getItemDefinition(id)
    let remaining = Math.max(0, Math.floor(quantity))
    const requested = remaining
    if (!definition || remaining <= 0) return remaining
    if (definition.type === 'currency') {
      this.addCurrency?.(remaining); this.emitChange(); return 0
    }
    const allSlots = [...this.hotbar, ...this.inventory]
    allSlots.filter((slot) => slot.item?.id === id && slot.item.quantity < definition.maxStack).forEach((slot) => {
      const moved = Math.min(remaining, definition.maxStack - slot.item.quantity)
      slot.item.quantity += moved; remaining -= moved
    })
    allSlots.filter((slot) => slot.isEmpty()).forEach((slot) => {
      if (remaining <= 0) return
      const moved = Math.min(remaining, definition.maxStack)
      slot.item = createItemInstance(id, moved); remaining -= moved
    })
    this.emitChange()
    const acquired = requested - remaining
    if (acquired > 0) {
      this.onItemAcquired?.(definition, acquired)
      if (definition.type === 'weapon') this.onWeaponAcquired?.(definition)
    }
    return remaining
  }

  getSlot(area, index) { return (area === 'hotbar' ? this.hotbar : this.inventory)[index] || null }

  quickMove(area, index) {
    const source = this.getSlot(area, index); if (!source?.item) return
    const targetSlots = area === 'hotbar' ? this.inventory : this.hotbar
    this.moveIntoSlots(source, targetSlots); this.emitChange()
  }

  moveIntoSlots(source, targets) {
    const item = source.item
    targets.filter((slot) => slot.item?.id === item.id && slot.item.quantity < item.maxStack).forEach((slot) => {
      const moved = Math.min(item.quantity, item.maxStack - slot.item.quantity)
      slot.item.quantity += moved; item.quantity -= moved
    })
    targets.filter((slot) => slot.isEmpty()).forEach((slot) => {
      if (item.quantity <= 0) return
      const moved = Math.min(item.quantity, item.maxStack)
      slot.item = createItemInstance(item.id, moved, item); item.quantity -= moved
    })
    if (item.quantity <= 0) source.item = null
  }

  selectHotbar(index) {
    this.selectedHotbarIndex = (index + HOTBAR_SIZE) % HOTBAR_SIZE
    const item = this.hotbar[this.selectedHotbarIndex].item
    if (item?.type === 'weapon' && !['MeleeSword','RangedBow'].includes(item.weaponData?.family)) this.onEquip?.(item)
    this.onSelect?.(item || null, this.selectedHotbarIndex)
    this.emitChange()
  }

  useSlot(area, index) {
    const slot = this.getSlot(area, index); const item = slot?.item
    if (item && (!Number.isFinite(item.quantity) || item.quantity <= 0)) { slot.item = null; this.emitChange(); return false }
    if (!item?.usable || !['consumable','skill'].includes(item.type)) return false
    if (!this.onUse?.(item)) return false
    item.quantity = Math.max(0, item.quantity - 1)
    if (item.quantity === 0) slot.item = null
    this.cleanupEmptySlots()
    this.emitChange(); return true
  }

  useSelectedHotbar() { return this.useSlot('hotbar', this.selectedHotbarIndex) }
  findByUniqueId(uniqueId) { return [...this.hotbar, ...this.inventory].find((slot) => slot.item?.uniqueId === uniqueId)?.item || null }
  getSlotByUniqueId(uniqueId) { return [...this.hotbar, ...this.inventory].find((slot) => slot.item?.uniqueId === uniqueId) || null }
  removeOneByUniqueId(uniqueId) { const slot=this.getSlotByUniqueId(uniqueId);if(!slot?.item)return null;const item=slot.item;item.quantity-=1;if(item.quantity<=0)slot.item=null;this.emitChange();return item }
  countItems(ids) { const set=new Set(Array.isArray(ids)?ids:[ids]);return [...this.hotbar,...this.inventory].reduce((sum,slot)=>sum+(set.has(slot.item?.id)?slot.item.quantity:0),0) }
  consumeItems(ids, quantity) { const set=new Set(Array.isArray(ids)?ids:[ids]);let remaining=quantity;[...this.hotbar,...this.inventory].forEach(slot=>{if(remaining<=0||!set.has(slot.item?.id))return;const used=Math.min(remaining,slot.item.quantity);slot.item.quantity-=used;remaining-=used;if(slot.item.quantity<=0)slot.item=null});if(remaining===0)this.emitChange();return remaining===0 }
  consumeOne(id) { return this.consumeItems(id, 1) }
  removeWhere(predicate){let removed=0;[...this.hotbar,...this.inventory].forEach(slot=>{if(slot.item&&predicate(slot.item)){removed+=slot.item.quantity;slot.item=null}});this.emitChange();return removed}

  cleanupEmptySlots(){[...this.hotbar,...this.inventory].forEach(slot=>{if(slot.item&&(!Number.isFinite(slot.item.quantity)||slot.item.quantity<=0))slot.item=null})}

  canDrop(item) { return Boolean(item?.droppable && item.id !== 'basic_pistol') }
  emitChange() {
    this.cleanupEmptySlots()
    this.onChange?.(this.getViewState())
    this.onSelect?.(this.hotbar[this.selectedHotbarIndex].item || null, this.selectedHotbarIndex)
  }
  getViewState() { return { inventory: this.inventory, hotbar: this.hotbar, selectedHotbarIndex: this.selectedHotbarIndex, currency: this.getCurrency?.() || 0 } }
  getSaveState() {
    return {
      inventorySlots: this.inventory.map((slot) => serializeItem(slot.item)),
      hotbarSlots: this.hotbar.map((slot) => serializeItem(slot.item)),
      selectedHotbarIndex: this.selectedHotbarIndex,
      equippedWeaponId: this.hotbar[this.selectedHotbarIndex].item?.weaponData?.weaponId || 'pistol',
    }
  }
}

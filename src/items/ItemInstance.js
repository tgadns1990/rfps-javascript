import { getItemDefinition } from './ItemDatabase.js'

let fallbackId = 0
export function createUniqueId() {
  return globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${fallbackId++}`
}

export function createItemInstance(id, quantity = 1, saved = {}) {
  const definition = getItemDefinition(id)
  if (!definition) return null
  return {
    ...definition,
    rarity: typeof saved.rarity === 'string' ? saved.rarity : definition.rarity,
    quantity: Math.min(definition.maxStack, Math.max(1, Math.floor(quantity))),
    uniqueId: typeof saved.uniqueId === 'string' ? saved.uniqueId : createUniqueId(),
    extraData: saved.extraData && typeof saved.extraData === 'object' ? { ...saved.extraData } : {},
  }
}

export function serializeItem(item) {
  return item ? { id: item.id, rarity: item.rarity, quantity: item.quantity, uniqueId: item.uniqueId, extraData: item.extraData } : null
}

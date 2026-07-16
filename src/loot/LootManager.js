import * as THREE from 'three'
import { LootDrop } from './LootDrop.js'
import { rollLoot } from './LootTable.js'

export class LootManager {
  constructor(scene, player, inventory, callbacks = {}) {
    this.scene = scene; this.player = player; this.inventory = inventory; this.drops = []
    this.onPrompt = callbacks.onPrompt; this.onMessage = callbacks.onMessage
    this.getClassId=callbacks.getClassId;this.getPartsDropMultiplier=callbacks.getPartsDropMultiplier
    this.nearest = null
  }

  dropZombieLoot(position, enemyType = { id: 'normal' }, modifiers = {}) {
    const result = rollLoot(); if (result) this.spawn(result.itemId, result.quantity, position)
    const chances={normal:.035,runner:.05,enhanced:.11,ranged:.12,tank:.3},partsMultiplier=this.getPartsDropMultiplier?.()||1
    if(Math.random()<(chances[enemyType.id]||.035)*partsMultiplier)this.spawn('universal_parts',enemyType.id==='tank'?2:1,position.clone().add({x:.3,y:0,z:.2}))
    if(!['sword_master','ranger'].includes(this.getClassId?.())&&Math.random()<.1+(modifiers.ammoChanceBonus||0))this.spawn('pistol_ammo',1,position.clone().add({x:-.3,y:0,z:-.2}))
    if(Math.random()<(modifiers.partsChanceBonus||0))this.spawn('weapon_parts',1,position.clone().add({x:.45,y:0,z:0}))
    if(Math.random()<.01)this.spawn('frag_grenade',1,position.clone().add({x:0,y:0,z:.4}))
  }

  spawn(itemId, quantity, position, pickupDelay = 0) {
    if (quantity > 0) this.drops.push(new LootDrop(this.scene, itemId, quantity, position, pickupDelay))
  }

  dropInFront(item, camera) {
    if (!this.inventory.canDrop(item)) return false
    const direction = new THREE.Vector3(); camera.getWorldDirection(direction); direction.y = 0; direction.normalize()
    const position = this.player.position.clone().addScaledVector(direction, 1.25); position.y = 0
    this.spawn(item.id, item.quantity, position, 0.75); return true
  }

  update(deltaTime) {
    this.drops.slice().forEach((drop) => {
      if (drop.update(deltaTime)) this.remove(drop)
    })
    this.nearest = null
    let nearestDistance = 2
    this.drops.forEach((drop) => {
      if (drop.pickupDelay > 0) return
      // 습득 거리는 높이 차이가 아니라 바닥 기준 수평 거리로 판정합니다.
      const distance = Math.hypot(drop.position.x - this.player.position.x, drop.position.z - this.player.position.z)
      if (distance < nearestDistance) { nearestDistance = distance; this.nearest = drop }
    })
    this.onPrompt?.(this.nearest ? `E - ${this.nearest.definition.name} 줍기` : '')
  }

  pickupNearest() {
    if (!this.nearest) return false
    const drop = this.nearest
    if(this.getClassId?.()==='ranger'&&(drop.definition?.type==='weapon'||drop.itemId==='pistol_ammo')){this.remove(drop);this.inventory.addItem('universal_parts',1);this.onMessage?.('총기 전리품을 만능 부품으로 변환했습니다');return true}
    const remaining = this.inventory.addItem(drop.itemId, drop.quantity)
    const picked = drop.quantity - remaining
    if (picked <= 0) { this.onMessage?.('인벤토리가 가득 찼습니다'); return false }
    drop.quantity = remaining
    this.onMessage?.(`${drop.definition.name}${picked > 1 ? ` ×${picked}` : ''} 획득`)
    if (remaining <= 0) this.remove(drop)
    return true
  }

  remove(drop) { drop.dispose(); const index = this.drops.indexOf(drop); if (index >= 0) this.drops.splice(index, 1); if (this.nearest === drop) this.nearest = null }
  removeWhere(predicate){[...this.drops].filter(predicate).forEach(drop=>this.remove(drop))}
  dispose() { this.drops.forEach((drop) => drop.dispose()); this.drops = []; this.nearest = null; this.onPrompt?.('') }
}

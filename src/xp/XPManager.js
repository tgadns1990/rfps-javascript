import { XPOrb } from './XPOrb.js'

export class XPManager {
  constructor(scene, player, onCollect) {
    this.scene = scene; this.player = player; this.onCollect = onCollect; this.orbs = []
  }

  spawn(position, amount) { this.orbs.push(new XPOrb(this.scene, position, amount)) }

  update(deltaTime) {
    this.orbs.slice().forEach((orb) => {
      const result = orb.update(deltaTime, this.player.position)
      if (!result) return
      if (result === 'collected') this.onCollect?.(orb.amount)
      orb.dispose(); this.orbs.splice(this.orbs.indexOf(orb), 1)
    })
  }

  dispose() { this.orbs.forEach((orb) => orb.dispose()); this.orbs = [] }
}

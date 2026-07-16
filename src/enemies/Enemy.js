export const EnemyState = Object.freeze({
  IDLE: 'IDLE', CHASE: 'CHASE', ATTACK: 'ATTACK', CHARGE: 'CHARGE', RETREAT: 'RETREAT', HIT: 'HIT', DEAD: 'DEAD',
})

// 모든 적이 공유하는 체력, 상태, 피격 처리를 담당합니다.
export class Enemy {
  constructor(stats, onDeath) {
    this.stats = stats
    this.health = stats.maxHealth
    this.state = EnemyState.IDLE
    this.onDeath = onDeath
    this.hitStunRemaining = 0
    this.dead = false
  }

  takeDamage(damage, headshot = false) {
    if (this.dead) return false
    this.health = Math.max(0, this.health - damage)
    if (this.health <= 0) {
      this.dead = true
      this.state = EnemyState.DEAD
      this.onDeath?.(this, headshot)
      return true
    }
    this.state = EnemyState.HIT
    // 계속 맞더라도 경직 시간이 무한히 누적되지 않습니다.
    this.hitStunRemaining = Math.max(this.hitStunRemaining, this.stats.hitStun)
    return false
  }
}

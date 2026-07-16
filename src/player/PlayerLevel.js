export const LEVEL_DEFAULTS = Object.freeze({ level: 1, currentXP: 0, requiredXP: 100 })

export class PlayerLevel {
  constructor(saved = {}, onChange, onLevelUp) {
    this.level = this.valid(saved.playerLevel, LEVEL_DEFAULTS.level)
    this.currentXP = this.valid(saved.currentXP, LEVEL_DEFAULTS.currentXP)
    this.requiredXP = this.valid(saved.requiredXP, this.requirementForLevel(this.level))
    this.onChange = onChange
    this.onLevelUp = onLevelUp
  }

  valid(value, fallback) { return Number.isFinite(value) && value >= 0 ? Math.round(value) : fallback }

  requirementForLevel(level) {
    let required = 100
    for (let current = 1; current < level; current += 1) required = Math.round(required * 1.5)
    return required
  }

  addXP(amount) {
    this.currentXP += Math.max(0, Math.round(amount))
    const gainedLevels = []
    while (this.currentXP >= this.requiredXP) {
      this.currentXP -= this.requiredXP
      this.level += 1
      this.requiredXP = Math.round(this.requiredXP * 1.5)
      gainedLevels.push(this.level)
    }
    this.onChange?.(this.getState())
    if (gainedLevels.length) this.onLevelUp?.(gainedLevels)
  }

  getState() { return { playerLevel: this.level, currentXP: this.currentXP, requiredXP: this.requiredXP } }
}

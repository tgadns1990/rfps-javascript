import { UPGRADE_DATABASE, getUpgrade } from './UpgradeDatabase.js'

export class UpgradeManager {
  constructor(saved = {}) {
    this.levels = {}
    this.unlockedFeatures = new Set(Array.isArray(saved.unlockedFeatures) ? saved.unlockedFeatures : [])
    const raw = saved.upgrades && typeof saved.upgrades === 'object' ? saved.upgrades : {}
    Object.values(UPGRADE_DATABASE).forEach((upgrade) => {
      this.levels[upgrade.id] = Math.min(upgrade.maxLevel, Math.max(0, Math.floor(Number(raw[upgrade.id]) || 0)))
    })
  }

  getLevel(id) { return this.levels[id] || 0 }
  unlockFeature(id) { if (id) this.unlockedFeatures.add(id) }
  isEligible(item, context = {}) {
    if(item.requiredClass&&item.requiredClass!==context.currentClassId)return false
    if(['sword_master','ranger'].includes(context.currentClassId)&&['weaponDamage','fireRate','magazine','reloadSpeed','criticalChance','rifleDamage','rifleFireRate','rifleMagazine','rifleReload','rifleRecoil','rifleMaxAmmo','twinPulse','breachPierce','chainExplosion','phantomStorm'].includes(item.effectType))return false
    if (item.requiredUnlockedFeature && !this.unlockedFeatures.has(item.requiredUnlockedFeature)) return false
    if (item.requiredWeaponCategory && !context.weaponCategories?.has(item.requiredWeaponCategory)) return false
    if (item.requiredOwnedWeapon && !context.ownedWeaponIds?.has(item.requiredOwnedWeapon)) return false
    if (item.requiredSpecialEffect && !context.specialEffects?.has(item.requiredSpecialEffect)) return false
    return true
  }
  getAvailable(context = {}) { return Object.values(UPGRADE_DATABASE).filter((item) => this.getLevel(item.id) < item.maxLevel && this.isEligible(item, context)) }

  getChoices(count = 3, random = Math.random, context = {}) {
    const pool = [...this.getAvailable(context)]; const choices = []
    while (pool.length && choices.length < count) {
      const total = pool.reduce((sum, item) => sum + item.weight, 0)
      let roll = random() * total
      const index = pool.findIndex((item) => ((roll -= item.weight) <= 0))
      choices.push(...pool.splice(index < 0 ? pool.length - 1 : index, 1))
    }
    return choices
  }

  select(id) {
    const upgrade = getUpgrade(id)
    if (!upgrade || this.getLevel(id) >= upgrade.maxLevel) return false
    this.levels[id] += 1; return true
  }

  getSaveState() { return { upgrades: { ...this.levels }, unlockedFeatures: [...this.unlockedFeatures] } }
}

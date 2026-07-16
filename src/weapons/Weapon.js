export class Weapon {
  constructor(stats, savedState = {}) {
    this.stats = stats
    this.id = stats.id
    this.ammoInMagazine = this.validAmmo(savedState.currentAmmo, stats.magazineSize + 25)
    this.reserveAmmo = stats.infiniteReserve ? Infinity : this.validAmmo(savedState.reserveAmmo, stats.startingReserve, stats.maxReserve || stats.startingReserve)
    this.fireCooldown = 0
    this.reloadRemaining = 0
    this.isReloading = false
    this.upgrades = { fireRateLevel: 0, magazineLevel: 0, reloadLevel: 0, rifleFireRateLevel: 0, rifleReloadLevel: 0, maxReserveBonus: 0, eventFireRateMultiplier: 1, eventReloadMultiplier: 1 }
  }

  validAmmo(value, fallback, maximum = fallback) {
    // 이전 버전이나 손상된 저장값이 무기 기본 보유량을 넘으면 안전한 값으로 복구합니다.
    return Number.isInteger(value) && value >= 0 && value <= maximum ? value : fallback
  }

  canFire() {
    return !this.isReloading && this.fireCooldown <= 0 && this.ammoInMagazine > 0
  }

  consumeShot(amount = 1) {
    this.ammoInMagazine = Math.max(0, this.ammoInMagazine - amount)
    this.fireCooldown = this.stats.fireInterval / ((1 + this.upgrades.fireRateLevel * 0.15 + this.upgrades.rifleFireRateLevel * 0.1) * this.upgrades.eventFireRateMultiplier)
  }

  getMagazineSize() { return this.stats.magazineSize + this.upgrades.magazineLevel * 6 + (this.upgrades.rifleMagazineLevel || 0) * 5 }
  getReloadTime() { return Math.max(0.35, this.stats.reloadTime * Math.pow(0.85, this.upgrades.reloadLevel) * Math.pow(0.9, this.upgrades.rifleReloadLevel) * this.upgrades.eventReloadMultiplier) }
  applyUpgrades(upgrades) { this.upgrades = { ...this.upgrades, ...upgrades }; this.ammoInMagazine = Math.min(this.ammoInMagazine, this.getMagazineSize()) }
  addReserveAmmo(amount) { if (this.reserveAmmo === Infinity) return 0; const max=(this.stats.maxReserve||240)+(this.upgrades.maxReserveBonus||0),before=this.reserveAmmo;this.reserveAmmo=Math.min(max,this.reserveAmmo+Math.max(0,amount));return this.reserveAmmo-before }

  startReload() {
    if (this.isReloading || this.ammoInMagazine >= this.getMagazineSize() || this.reserveAmmo <= 0) return false
    this.isReloading = true
    this.reloadRemaining = this.getReloadTime()
    return true
  }

  update(deltaTime) {
    this.fireCooldown = Math.max(0, this.fireCooldown - deltaTime)
    if (!this.isReloading) return false
    this.reloadRemaining -= deltaTime
    if (this.reloadRemaining > 0) return false

    const needed = this.getMagazineSize() - this.ammoInMagazine
    const transferred = Math.min(needed, this.reserveAmmo)
    this.ammoInMagazine += transferred
    this.reserveAmmo -= transferred
    this.isReloading = false
    return true
  }

  getSaveState() {
    return { currentWeaponId: this.id, currentAmmo: this.ammoInMagazine, reserveAmmo: this.stats.infiniteReserve ? null : this.reserveAmmo }
  }
}

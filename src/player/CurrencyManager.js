export class CurrencyManager {
  constructor(saved = {}, onChange) {
    this.gold = Number.isFinite(saved.currency) ? Math.max(0, Math.floor(saved.currency)) : 0
    this.onChange = onChange
  }
  getGold() { return this.gold }
  addGold(amount) { const value=Math.max(0,Math.floor(amount)); if(!value)return 0; this.gold+=value; this.onChange?.(this.gold,value); return value }
  canSpendGold(amount) { return Number.isFinite(amount) && amount >= 0 && this.gold >= amount }
  spendGold(amount) { const value=Math.floor(amount); if(!this.canSpendGold(value))return false; this.gold-=value; this.onChange?.(this.gold,-value); return true }
  getSaveState() { return { currency: this.gold } }
}

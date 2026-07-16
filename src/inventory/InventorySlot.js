export class InventorySlot {
  constructor(item = null) { this.item = item }
  isEmpty() { return !this.item }
  clear() { const item = this.item; this.item = null; return item }
}

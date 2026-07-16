export class PickupPrompt {
  constructor(container) {
    this.element = document.createElement('div'); this.element.className = 'pickup-prompt'; this.element.hidden = true
    this.message = document.createElement('div'); this.message.className = 'pickup-message'; this.message.hidden = true
    container.append(this.element, this.message); this.timer = null
  }
  setPrompt(text) { this.element.textContent = text; this.element.hidden = !text }
  showMessage(text) { this.message.textContent = text; this.message.hidden = false; clearTimeout(this.timer); this.timer = setTimeout(() => { this.message.hidden = true }, 1600) }
  dispose() { clearTimeout(this.timer); this.element.remove(); this.message.remove() }
}

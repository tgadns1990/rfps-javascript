import { RARITY_COLORS } from '../items/ItemDatabase.js'

export class HotbarUI {
  constructor(container) {
    this.element = document.createElement('div'); this.element.className = 'game-hotbar'
    this.element.innerHTML = Array.from({ length: 9 }, (_, i) => `<div class="hotbar-slot"><small>${i + 1}</small></div>`).join('')
    container.append(this.element)
  }

  render({ hotbar, selectedHotbarIndex }) {
    ;[...this.element.children].forEach((element, index) => {
      const item = hotbar[index].item
      element.classList.toggle('is-selected', index === selectedHotbarIndex)
      element.style.setProperty('--rarity', item ? RARITY_COLORS[item.rarity] : '#45534d')
      element.innerHTML = `<small>${index + 1}</small>${item ? `<b>${item.icon}</b><em>${item.quantity > 1 ? item.quantity : ''}</em>` : ''}`
    })
  }
  dispose() { this.element.remove() }
}

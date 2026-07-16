import { defaultSettings } from './defaultSettings.js'

const STORAGE_KEY = 'rps-game-settings-v1'
const clone = (value) => JSON.parse(JSON.stringify(value))

export class SettingsManager {
  constructor() {
    this.listeners = new Set()
    this.settings = this.load()
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      // 기본값과 병합하면 업데이트로 새 옵션이 생겨도 기존 저장값을 유지할 수 있습니다.
      return Object.fromEntries(
        Object.entries(defaultSettings).map(([category, values]) => [
          category,
          { ...clone(values), ...(saved[category] || {}) },
        ]),
      )
    } catch {
      return clone(defaultSettings)
    }
  }

  get(category, key) {
    return this.settings[category][key]
  }

  getAll() {
    return clone(this.settings)
  }

  set(category, key, value) {
    if (!(key in this.settings[category])) return
    this.settings[category][key] = value
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings))
    this.notify(category, key, value)
  }

  reset() {
    this.settings = clone(defaultSettings)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings))
    this.notify('*', '*', this.getAll())
  }

  subscribe(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  notify(category, key, value) {
    this.listeners.forEach((listener) => listener({ category, key, value, settings: this.getAll() }))
  }
}

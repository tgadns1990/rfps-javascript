import { createDefaultSaveData, SAVE_VERSION } from './defaultSaveData.js'

const STORAGE_KEY = 'rogueFpsSave'

export class SaveManager {
  constructor() {
    this.snapshotProvider = null
    this.intervalId = null
    this.onVisibilityChange = () => {
      if (document.hidden) this.autoSave()
    }
    this.onBeforeUnload = () => this.autoSave()
    document.addEventListener('visibilitychange', this.onVisibilityChange)
    window.addEventListener('beforeunload', this.onBeforeUnload)
  }

  createNewGame() {
    const data = createDefaultSaveData()
    this.write(data)
    return data
  }

  hasSave() {
    return this.load() !== null
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const data = JSON.parse(raw)
      if (!this.isValid(data)) throw new Error('잘못된 저장 데이터')
      // 예전 저장 파일에 새 필드가 없어도 현재 기본값으로 안전하게 보완합니다.
      return { ...createDefaultSaveData(), ...data }
    } catch {
      // 손상된 데이터는 안전한 기본 데이터로 복구합니다.
      const recovered = createDefaultSaveData()
      this.write(recovered)
      return recovered
    }
  }

  isValid(data) {
    return Boolean(
      data && data.saveVersion === SAVE_VERSION && data.currentRunExists &&
      Number.isFinite(data.playerPosition?.x) && Number.isFinite(data.playerPosition?.y) &&
      Number.isFinite(data.playerPosition?.z) && Number.isFinite(data.playerHealth),
    )
  }

  save(snapshot = this.snapshotProvider?.()) {
    if (!snapshot) return false
    const previous = this.load() || createDefaultSaveData()
    this.write({ ...previous, ...snapshot, saveVersion: SAVE_VERSION, savedAt: new Date().toISOString(), currentRunExists: true })
    return true
  }

  write(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      return true
    } catch {
      return false
    }
  }

  deleteSave() {
    try { localStorage.removeItem(STORAGE_KEY) } catch { /* 저장소 사용 불가 시 무시합니다. */ }
  }

  setSnapshotProvider(provider) {
    this.snapshotProvider = provider
    clearInterval(this.intervalId)
    this.intervalId = provider ? setInterval(() => this.autoSave(), 30000) : null
  }

  autoSave() {
    if (this.snapshotProvider) this.save()
  }

  dispose() {
    clearInterval(this.intervalId)
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    window.removeEventListener('beforeunload', this.onBeforeUnload)
  }
}

import { audioManifest, defaultGroupVolumes } from './audioManifest.js'
import { GENERATED_AUDIO } from '../combat/CombatFeedbackConfig.js'

export class AudioManager {
  constructor(settingsManager) {
    this.settingsManager = settingsManager
    this.context = null
    this.masterGain = null
    this.groupGains = new Map()
    this.buffers = new Map()
    this.loading = new Map()
    this.active = new Map()
    this.lastPlayed = new Map()
    this.warnedFiles = new Set()
    this.playGeneration = 0
    this.lastGenerated = new Map()
    this.disposed = false
    this.unsubscribe = settingsManager.subscribe(({ settings }) => this.applySettings(settings.audio))
  }

  ensureContext() {
    if (this.context || this.disposed) return this.context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return null
    this.context = new AudioContextClass()
    this.masterGain = this.context.createGain()
    this.masterGain.connect(this.context.destination)
    Object.keys(defaultGroupVolumes).filter((name) => name !== 'master').forEach((name) => {
      this.groupGains.set(name, this.context.createGain())
    })
    // 무기와 적 소리는 SFX를 거쳐 master로 갑니다.
    // 따라서 권총 최종 볼륨은 master × sfx × weapon × 개별 볼륨입니다.
    this.groupGains.get('music').connect(this.masterGain)
    this.groupGains.get('sfx').connect(this.masterGain)
    this.groupGains.get('weapon').connect(this.groupGains.get('sfx'))
    this.groupGains.get('enemy').connect(this.groupGains.get('sfx'))
    this.groupGains.get('ui').connect(this.masterGain)
    this.applySettings(this.settingsManager.getAll().audio)
    return this.context
  }

  async unlock() {
    const context = this.ensureContext()
    if (context?.state === 'suspended') await context.resume().catch(() => {})
    return context?.state === 'running'
  }

  applySettings(audio) {
    if (!this.context) return
    const muted = audio.muted ? 0 : 1
    this.masterGain.gain.value = (audio.master / 100) * muted
    const values = { music: audio.music, sfx: audio.effects, weapon: audio.weapons, enemy: audio.enemies, ui: audio.ui }
    Object.entries(values).forEach(([group, value]) => {
      const gain = this.groupGains.get(group)
      if (gain) gain.gain.value = value / 100
    })
  }

  async preload() {
    this.ensureContext()
    await Promise.all(Object.values(audioManifest).flatMap((entry) => entry.files.map((file) => this.loadBuffer(file))))
  }

  async loadBuffer(file) {
    if (this.buffers.has(file)) return this.buffers.get(file)
    if (this.loading.has(file)) return this.loading.get(file)
    const promise = fetch(file).then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.arrayBuffer()
    }).then((data) => this.context.decodeAudioData(data)).then((buffer) => {
      this.buffers.set(file, buffer); return buffer
    }).catch(() => {
      if (!this.warnedFiles.has(file)) {
        this.warnedFiles.add(file)
        console.warn(`[Audio] 파일을 불러올 수 없습니다: ${file}`)
      }
      return null
    }).finally(() => this.loading.delete(file))
    this.loading.set(file, promise)
    return promise
  }

  async play(id, options = {}) {
    const entry = audioManifest[id]
    const context = this.ensureContext()
    if (!entry || !context || this.disposed) return null
    const generation = this.playGeneration
    if (context.state === 'suspended') await this.unlock()
    // FootstepController처럼 직접 변형 파일을 선택하는 시스템은 options.file을 전달할 수 있습니다.
    const file = options.file && entry.files.includes(options.file)
      ? options.file
      : entry.files.length === 1 ? entry.files[0] : entry.files[Math.floor(Math.random() * entry.files.length)]
    const buffer = await this.loadBuffer(file)
    if (!buffer || this.disposed || generation !== this.playGeneration) return null

    // 최초 로딩을 기다리는 동안 같은 이벤트가 여러 번 들어올 수 있어 재생 직전에 다시 검사합니다.
    const now = context.currentTime
    if (entry.cooldown && now - (this.lastPlayed.get(id) || -Infinity) < entry.cooldown) return null
    const voices = this.active.get(id) || new Set()
    if (voices.size >= (entry.maxVoices || 4)) return null

    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    const [minPitch, maxPitch] = entry.pitch || [1, 1]
    source.playbackRate.value = minPitch + Math.random() * (maxPitch - minPitch)
    // 거리 감쇠가 필요한 탄피 등의 소리는 distance 값을 선택적으로 전달할 수 있습니다.
    const distanceGain = options.distance == null ? 1 : Math.max(0, 1 - options.distance / (options.maxDistance || 25))
    gain.gain.value = entry.volume * (options.volume ?? 1) * distanceGain
    // 발소리처럼 좌우가 치우친 원본은 모노로 합쳐 헤드셋 중앙에서 들리게 합니다.
    let outputNode = source
    const effectNodes = []
    if (entry.forceMono) {
      const mono = context.createGain()
      mono.channelCount = 1
      mono.channelCountMode = 'explicit'
      mono.channelInterpretation = 'speakers'
      outputNode.connect(mono)
      outputNode = mono
      effectNodes.push(mono)
    }
    if (entry.highShelf) {
      const filter = context.createBiquadFilter()
      filter.type = 'highshelf'
      filter.frequency.value = entry.highShelf.frequency
      filter.gain.value = entry.highShelf.gain
      outputNode.connect(filter)
      outputNode = filter
      effectNodes.push(filter)
    }
    outputNode.connect(gain); gain.connect(this.groupGains.get(entry.group) || this.groupGains.get('sfx'))
    voices.add(source); this.active.set(id, voices); this.lastPlayed.set(id, now)
    let stoppedManually = false
    let playing = true
    source.onended = () => {
      playing = false
      voices.delete(source); source.disconnect(); effectNodes.forEach((node) => node.disconnect()); gain.disconnect()
      options.onEnded?.({ natural: !stoppedManually })
    }
    source.start()
    // 기존 호출은 반환값을 무시해도 되고, 이동 사운드는 이 핸들로 fade out할 수 있습니다.
    return {
      source,
      gainNode: gain,
      get isPlaying() { return playing },
      stop: (fadeDuration = 0.05) => {
        if (!playing) return
        stoppedManually = true
        const stopAt = context.currentTime + Math.max(0, fadeDuration)
        gain.gain.cancelScheduledValues(context.currentTime)
        gain.gain.setValueAtTime(gain.gain.value, context.currentTime)
        gain.gain.linearRampToValueAtTime(0, stopAt)
        try { source.stop(stopAt + 0.005) } catch { /* 이미 종료됨 */ }
      },
    }
  }

  playWeaponSound(id, options = {}) { return this.play(id, { environment: 'outdoor', ...options }) }
  playGenerated(id, { volume = 1, cooldown = 0, position = null, listenerPosition = null } = {}) {
    const preset = GENERATED_AUDIO[id], context = this.ensureContext()
    if (!preset || !context || this.disposed) return null
    const now = context.currentTime
    if (now - (this.lastGenerated.get(id) || -Infinity) < cooldown) return null
    this.lastGenerated.set(id, now)
    const oscillator = context.createOscillator(), gain = context.createGain()
    oscillator.type = preset.type
    oscillator.frequency.setValueAtTime(preset.frequency, now)
    oscillator.frequency.exponentialRampToValueAtTime(preset.endFrequency, now + preset.duration)
    gain.gain.setValueAtTime(preset.volume * volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + preset.duration)
    oscillator.connect(gain)
    if(position&&listenerPosition&&this.context.createStereoPanner){const panner=this.context.createStereoPanner();const dx=position.x-listenerPosition.x,dz=position.z-listenerPosition.z,distance=Math.hypot(dx,dz);panner.pan.value=Math.max(-1,Math.min(1,dx/Math.max(1,distance)));gain.gain.value*=Math.max(.2,1-distance/55);gain.connect(panner);panner.connect(this.groupGains.get('sfx'));oscillator.addEventListener('ended',()=>panner.disconnect(),{once:true})}else gain.connect(this.groupGains.get('sfx'))
    oscillator.start(now); oscillator.stop(now + preset.duration)
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
    return oscillator
  }
  test(id) { return this.play(id) }
  stopAll() {
    this.playGeneration += 1
    this.active.forEach((voices) => voices.forEach((source) => { try { source.stop() } catch { /* 이미 종료됨 */ } }))
    this.active.clear()
  }
  pause() { this.stopAll() }
  dispose() {
    this.disposed = true; this.stopAll(); this.unsubscribe?.(); this.buffers.clear(); this.loading.clear()
    this.context?.close().catch(() => {}); this.context = null
  }
}

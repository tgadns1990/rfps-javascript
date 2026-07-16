import { audioManifest } from './audioManifest.js'

const STEP_DISTANCE = Object.freeze({ walk: 2.4, crouch: 1.8 })
const FADE_OUT_SECONDS = 0.05
const MIN_MOVEMENT_SPEED = 0.04
// 원본 음량이 큰 걷기 파일만 별도로 낮춥니다. 등록되지 않은 파일은 1.0을 사용합니다.
const WALK_FILE_VOLUME = Object.freeze({
  '/audio/footsteps/concrete-walk-01.ogg': 0.55,
  '/audio/footsteps/concrete-walk-02.ogg': 0.55,
})

export class FootstepController {
  constructor(player, testMap, audioManager) {
    this.player = player
    this.testMap = testMap
    this.audio = audioManager
    this.lastPosition = player.position.clone()
    this.distanceTravelled = 0
    this.lastFile = new Map()
    this.activeFootstepSource = null
    this.activeFootstepType = null
    this.activeFootstepStopTime = 0
    this.playToken = 0
    this.enabled = false
  }

  setEnabled(enabled) {
    if (!enabled) this.stopActiveFootstep()
    this.enabled = enabled
    this.lastPosition.copy(this.player.position)
    this.distanceTravelled = 0
  }

  update(deltaTime) {
    const current = this.player.position
    const movedDistance = Math.hypot(current.x - this.lastPosition.x, current.z - this.lastPosition.z)
    this.lastPosition.copy(current)
    if (!this.enabled) return

    const state = this.player.getMovementState()
    const landingSpeed = this.player.consumeLanding()
    if (landingSpeed >= 3) this.playLanding(landingSpeed)

    const actualSpeed = deltaTime > 0 ? movedDistance / deltaTime : 0
    const isActuallyMoving = movedDistance < 0.5 && actualSpeed >= MIN_MOVEMENT_SPEED
    const nextType = state.isGrounded && isActuallyMoving
      ? state.isCrouching ? 'crouch' : state.isSprinting ? 'run' : 'walk'
      : null

    if (nextType !== this.activeFootstepType) {
      this.stopActiveFootstep()
      this.activeFootstepType = nextType
      // 첫 걸음은 빠르게 들리게 하고, 이후 걸음부터는 전체 거리 간격을 사용합니다.
      this.distanceTravelled = nextType === 'walk' || nextType === 'crouch'
        ? STEP_DISTANCE[nextType] * 0.7
        : 0
    }
    if (!nextType) return

    if (nextType === 'run') {
      // 긴 달리기 클립은 동시에 하나만 재생하고, 끝나면 다음 변형을 이어 붙입니다.
      if (!this.activeFootstepSource) this.playMovementClip('run')
      return
    }

    // 걷기와 앉기는 짧은 한 발자국 클립이므로 실제 이동 거리를 기준으로 재생합니다.
    this.distanceTravelled += movedDistance
    if (this.distanceTravelled >= STEP_DISTANCE[nextType] && !this.activeFootstepSource) {
      this.distanceTravelled %= STEP_DISTANCE[nextType]
      this.playMovementClip(nextType)
    }
  }

  async playMovementClip(type) {
    const token = ++this.playToken
    const soundId = type === 'run' ? 'concreteRun' : 'concreteWalk'
    const files = audioManifest[soundId]?.files || []
    if (!files.length) return
    const previous = this.lastFile.get(soundId)
    const choices = files.length > 1 ? files.filter((file) => file !== previous) : files
    const file = choices[Math.floor(Math.random() * choices.length)]
    this.lastFile.set(soundId, file)
    const crouchMultiplier = type === 'crouch' ? 0.7 : 1
    const fileVolume = WALK_FILE_VOLUME[file] ?? 1
    const volumeVariation = (0.94 + Math.random() * 0.12) * crouchMultiplier * fileVolume
    const handle = await this.audio.play(soundId, {
      file,
      volume: volumeVariation,
      surface: this.testMap.getSurfaceTypeAt(this.player.position) || 'concrete',
      onEnded: ({ natural }) => {
        if (token !== this.playToken) return
        this.activeFootstepSource = null
        if (natural && this.enabled && this.activeFootstepType === 'run') this.playMovementClip('run')
      },
    })
    if (!handle) return
    if (token !== this.playToken || !this.enabled || this.activeFootstepType !== type) {
      handle.stop(FADE_OUT_SECONDS)
      return
    }
    this.activeFootstepSource = handle
  }

  stopActiveFootstep() {
    this.playToken += 1
    if (this.activeFootstepSource?.isPlaying) this.activeFootstepSource.stop(FADE_OUT_SECONDS)
    this.activeFootstepSource = null
    this.activeFootstepType = null
    this.activeFootstepStopTime = performance.now() + FADE_OUT_SECONDS * 1000
  }

  playLanding(fallSpeed) {
    const volume = Math.min(1, Math.max(0.35, (fallSpeed - 2) / 8))
    this.audio.play('concreteLand', { volume })
  }

  dispose() {
    this.stopActiveFootstep()
    this.enabled = false
    this.lastFile.clear()
  }
}

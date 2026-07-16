import * as THREE from 'three'

export class PlayerController {
  constructor(camera, domElement, collisionSystem) {
    this.camera = camera
    this.domElement = domElement
    this.collisionSystem = collisionSystem
    this.keys = new Set()
    this.position = new THREE.Vector3(0, 1.8, 12)
    this.yaw = 0
    this.pitch = 0
    this.verticalVelocity = 0
    this.standingEyeHeight = 1.8
    this.crouchingEyeHeight = 1.05
    this.currentEyeHeight = this.standingEyeHeight
    this.eyeHeight = this.standingEyeHeight
    this.walkSpeed = 5
    this.runSpeed = 8
    this.moveSpeedMultiplier = 1
    this.jumpForce = 7
    this.gravity = 19
    this.onGround = true
    this.enabled = false
    this.mouseSensitivity = 0.6
    this.verticalSensitivity = 1
    this.invertY = false
    this.aimSensitivity = 0.7
    this.crouchMode = 'hold'
    this.sprintMode = 'hold'
    this.isCrouching = false
    this.isAiming = false
    this.sprintToggled = false
    this.recoilPitch = 0
    this.recoilYaw = 0
    this.landedThisFrame = false
    this.lastLandingSpeed = 0

    this.onKeyDown = (event) => {
      if (this.enabled) this.keys.add(event.code)
      if (this.enabled && event.code === 'ControlLeft' && !event.repeat) {
        if (this.crouchMode === 'toggle') this.isCrouching = !this.isCrouching
        else this.isCrouching = true
      }
      if (this.enabled && event.code === 'ShiftLeft' && !event.repeat && this.sprintMode === 'toggle') this.sprintToggled = !this.sprintToggled
      if (this.enabled && event.code === 'Space' && this.onGround) {
        this.verticalVelocity = this.jumpForce
        this.onGround = false
      }
    }
    this.onKeyUp = (event) => {
      this.keys.delete(event.code)
      if (event.code === 'ControlLeft' && this.crouchMode === 'hold') this.tryStand()
    }
    this.onMouseMove = (event) => this.handleMouseMove(event)
    document.addEventListener('keydown', this.onKeyDown)
    document.addEventListener('keyup', this.onKeyUp)
    document.addEventListener('mousemove', this.onMouseMove)
    this.syncCamera()
  }

  handleMouseMove(event) {
    if (!this.enabled || document.pointerLockElement !== this.domElement) return
    // movementX/Y는 프레임 시간이 아니라 실제 마우스 이동량이므로 FPS의 영향을 받지 않습니다.
    const adsMultiplier = this.isAiming ? this.aimSensitivity : 1
    const sensitivity = 0.002 * (this.mouseSensitivity / 0.6) * adsMultiplier
    const rawX = Number(event.movementX) || 0
    const rawY = Number(event.movementY) || 0
    // Pointer Lock 재획득이나 브라우저 포커스 전환 직후 발생하는 비정상 좌표 점프를 버립니다.
    if (Math.abs(rawX) > 250 || Math.abs(rawY) > 250) return
    const movementX = THREE.MathUtils.clamp(rawX, -150, 150)
    const movementY = THREE.MathUtils.clamp(rawY, -150, 150)
    this.yaw -= movementX * sensitivity
    const yDirection = this.invertY ? 1 : -1
    this.pitch += movementY * sensitivity * this.verticalSensitivity * yDirection
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02)
    this.syncCamera()
  }

  update(deltaTime) {
    if (!this.enabled) return
    this.landedThisFrame = false
    const forward = Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS'))
    const right = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'))
    const direction = new THREE.Vector3(right, 0, -forward)

    if (this.crouchMode === 'hold' && !this.keys.has('ControlLeft') && this.isCrouching) this.tryStand()
    const targetHeight = this.isCrouching ? this.crouchingEyeHeight : this.standingEyeHeight
    const oldHeight = this.currentEyeHeight
    this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, targetHeight, 1 - Math.exp(-12 * deltaTime))
    this.collisionSystem.height = this.currentEyeHeight
    if (this.onGround) this.position.y += this.currentEyeHeight - oldHeight

    if (direction.lengthSq() > 0) {
      direction.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw)
      const wantsSprint = this.sprintMode === 'toggle' ? this.sprintToggled : this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
      const running = wantsSprint && !this.isCrouching && !this.isAiming
      let speed = (running ? this.runSpeed : this.walkSpeed) * this.moveSpeedMultiplier
      if (this.isCrouching) speed *= 0.55
      if (this.isAiming) speed *= 0.7
      const movement = direction.multiplyScalar(speed * deltaTime)
      this.position.copy(this.collisionSystem.move(this.position, movement))
    }

    const previousFeet=this.position.y-this.currentEyeHeight
    this.verticalVelocity -= this.gravity * deltaTime
    this.position.y += this.verticalVelocity * deltaTime
    const support=this.collisionSystem.getSupportHeight(this.position,previousFeet,this.verticalVelocity<=0)
    const landingY=this.currentEyeHeight+support
    if (this.position.y <= landingY) {
      if (!this.onGround && this.verticalVelocity < 0) {
        this.landedThisFrame = true
        this.lastLandingSpeed = Math.abs(this.verticalVelocity)
      }
      this.position.y = landingY
      this.verticalVelocity = 0
      this.onGround = true
    }
    // 마우스로 만든 기본 회전값과 별도로 반동값만 부드럽게 0으로 복귀시킵니다.
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, 1 - Math.exp(-12 * deltaTime))
    this.recoilYaw = THREE.MathUtils.lerp(this.recoilYaw, 0, 1 - Math.exp(-14 * deltaTime))
    this.syncCamera()
  }

  syncCamera() {
    this.camera.position.copy(this.position)
    this.camera.rotation.set(this.pitch + this.recoilPitch, this.yaw + this.recoilYaw, 0, 'YXZ')
  }

  restore(position, rotation) {
    this.position.set(position.x, Math.max(position.y, this.standingEyeHeight), position.z)
    this.yaw = rotation?.yaw || 0
    this.pitch = rotation?.pitch || 0
    // 손상되거나 옛날 맵 내부에 저장된 위치는 시작 위치로 되돌립니다.
    if (this.collisionSystem.collides(this.position)) this.position.set(0, this.standingEyeHeight, 12)
    this.syncCamera()
  }

  teleport(position) {
    this.isCrouching = false
    this.currentEyeHeight = this.standingEyeHeight
    this.eyeHeight = this.standingEyeHeight
    this.collisionSystem.height = this.standingEyeHeight
    this.position.copy(position)
    this.position.y = this.standingEyeHeight
    this.verticalVelocity = 0
    this.onGround = true
    this.keys.clear()
    this.syncCamera()
  }

  getState() {
    return {
      playerPosition: { x: this.position.x, y: this.position.y, z: this.position.z },
      playerRotation: { yaw: this.yaw, pitch: this.pitch },
    }
  }

  addRecoil(pitch, yaw) { this.recoilPitch += pitch; this.recoilYaw += yaw; this.syncCamera() }
  setMoveSpeedMultiplier(value) { this.moveSpeedMultiplier = Math.max(0.1, value) }
  setAiming(value) {
    this.isAiming = value
    if (value) this.sprintToggled = false
  }
  tryStand() {
    if (!this.isCrouching) return
    const candidate = this.position.clone()
    candidate.y += this.standingEyeHeight - this.currentEyeHeight
    if (this.collisionSystem.canOccupy(candidate, this.standingEyeHeight)) this.isCrouching = false
  }
  getMovementState() {
    const isMoving = this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD')
    const wantsSprint = this.sprintMode === 'toggle' ? this.sprintToggled : this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
    const isSprinting = isMoving && wantsSprint && !this.isCrouching && !this.isAiming
    return { isGrounded: this.onGround, isCrouching: this.isCrouching, isMoving, isSprinting, isAiming: this.isAiming,
      moving: isMoving, running: isSprinting, airborne: !this.onGround }
  }
  consumeLanding() {
    if (!this.landedThisFrame) return 0
    this.landedThisFrame = false
    return this.lastLandingSpeed
  }

  setEnabled(enabled) { this.enabled = enabled; if (!enabled) this.keys.clear() }
  applySettings(settings) {
    this.mouseSensitivity = settings.mouseSensitivity
    this.verticalSensitivity = settings.verticalSensitivity
    this.invertY = settings.invertY
    this.aimSensitivity = settings.aimSensitivity
    this.crouchMode = settings.crouchMode || 'hold'
    this.sprintMode = settings.sprintMode || 'hold'
  }
  dispose() {
    document.removeEventListener('keydown', this.onKeyDown)
    document.removeEventListener('keyup', this.onKeyUp)
    document.removeEventListener('mousemove', this.onMouseMove)
    this.keys.clear()
  }
}

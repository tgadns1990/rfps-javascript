import * as THREE from 'three'

const PICKUP_RADIUS = 5.2

export class XPOrb {
  constructor(scene, position, amount = 20) {
    this.amount = amount
    this.age = 0
    this.life = 90
    this.baseY = Math.max(0.45, position.y + 0.45)
    this.mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.18, 1),
      new THREE.MeshStandardMaterial({ color: 0x62e58d, emissive: 0x1c8c49, emissiveIntensity: 1.4, roughness: 0.3 }),
    )
    this.mesh.position.set(position.x, this.baseY, position.z)
    scene.add(this.mesh)
  }

  update(deltaTime, playerPosition) {
    this.age += deltaTime; this.life -= deltaTime
    this.mesh.rotation.y += deltaTime * 2.2
    const toPlayer = playerPosition.clone().sub(this.mesh.position)
    const distance = toPlayer.length()
    if (distance < PICKUP_RADIUS && distance > 0.001) {
      // 가까울수록 빠르게 빨려 들어가며 큰 프레임에서도 플레이어를 지나치지 않습니다.
      const speed = 2.4 + (PICKUP_RADIUS - distance) * 3.2
      this.mesh.position.addScaledVector(toPlayer.normalize(), Math.min(distance, speed * deltaTime))
    } else {
      this.mesh.position.y = this.baseY + Math.sin(this.age * 2.8) * 0.11
    }
    return distance < 0.45 ? 'collected' : this.life <= 0 ? 'expired' : null
  }

  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose() }
}

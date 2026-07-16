import * as THREE from 'three'

export class CollisionSystem {
  constructor(colliders, radius = 0.4, height = 1.8) {
    this.colliders = colliders
    this.radius = radius
    this.height = height
  }

  collides(position, height = this.height) {
    const feet = position.y - height
    const head = position.y
    return this.colliders.some((box) => {
      // A landed capsule often sits a few floating-point units below the exact
      // top face. Treat that tiny foot overlap as support, not as a wall, so a
      // player can keep walking across roofs, crates and other raised surfaces.
      if (head <= box.min.y || feet >= box.max.y - 0.025) return false
      const closestX = THREE.MathUtils.clamp(position.x, box.min.x, box.max.x)
      const closestZ = THREE.MathUtils.clamp(position.z, box.min.z, box.max.z)
      const dx = position.x - closestX
      const dz = position.z - closestZ
      return dx * dx + dz * dz < this.radius * this.radius
    })
  }

  // X축과 Z축을 따로 검사하면 벽에 부딪힌 뒤 자연스럽게 옆으로 미끄러집니다.
  move(position, movement) {
    const result = position.clone()
    const nextX = result.clone(); nextX.x += movement.x
    if (!this.collides(nextX)) result.x = nextX.x
    const nextZ = result.clone(); nextZ.z += movement.z
    if (!this.collides(nextZ)) result.z = nextZ.z
    return result
  }

  canOccupy(position, height) { return !this.collides(position, height) }

  getSupportHeight(position,previousFeet,falling=true){if(!falling)return 0;let support=0;for(const box of this.colliders){const withinX=position.x>box.min.x-this.radius&&position.x<box.max.x+this.radius,withinZ=position.z>box.min.z-this.radius&&position.z<box.max.z+this.radius;if(!withinX||!withinZ)continue;const top=box.max.y;if(previousFeet>=top-.12&&position.y-this.height<=top+.08)support=Math.max(support,top)}return support}

  findNearestFree(preferred, height = this.height) {
    const origin = preferred.clone()
    if (this.canOccupy(origin, height)) return origin
    const step = Math.max(1.25, this.radius * 3)
    for (let ring = 1; ring <= 10; ring += 1) {
      const samples = Math.max(12, ring * 10)
      for (let index = 0; index < samples; index += 1) {
        const angle = index / samples * Math.PI * 2
        const candidate = origin.clone()
        candidate.x += Math.cos(angle) * ring * step
        candidate.z += Math.sin(angle) * ring * step
        if (this.canOccupy(candidate, height)) return candidate
      }
    }
    return null
  }
}

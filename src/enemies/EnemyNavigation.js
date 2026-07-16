import * as THREE from 'three'

// 현재는 가벼운 충돌/우회만 사용하며, 나중에 NavMesh 구현으로 교체할 수 있습니다.
export class EnemyNavigation {
  constructor(colliders, radius = 0.48, bounds = 77.5) {
    this.colliders = colliders
    this.radius = radius
    this.bounds = bounds
  }

  canOccupy(position, radius = this.radius) {
    if (Math.abs(position.x) > this.bounds || Math.abs(position.z) > this.bounds) return false
    return !this.colliders.some((box) => {
      const x = THREE.MathUtils.clamp(position.x, box.min.x, box.max.x)
      const z = THREE.MathUtils.clamp(position.z, box.min.z, box.max.z)
      return (position.x - x) ** 2 + (position.z - z) ** 2 < radius ** 2
    })
  }

  move(position, direction, distance, radius = this.radius) {
    const steps=Math.max(1,Math.ceil(distance/Math.max(.18,radius*.45))),stepDistance=distance/steps
    let advanced=position.clone()
    for(let i=0;i<steps;i++){const candidate=advanced.clone().addScaledVector(direction,stepDistance);if(!this.canOccupy(candidate,radius))break;advanced=candidate}
    if(advanced.distanceToSquared(position)>.000001)return advanced
    // 정면이 막히면 좌우 55도 방향을 번갈아 검사합니다.
    const side = Math.sin(performance.now() * 0.002) > 0 ? 1 : -1
    for (const angle of [side * 0.96, -side * 0.96, side * 1.45, -side * 1.45]) {
      const detour = direction.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
      const candidate = position.clone().addScaledVector(detour, Math.min(distance,.22))
      if (this.canOccupy(candidate, radius)) return candidate
    }
    return position.clone()
  }
}

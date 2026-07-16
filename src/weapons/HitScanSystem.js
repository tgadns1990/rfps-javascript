import * as THREE from 'three'
import { COMBAT_FEEDBACK } from '../combat/CombatFeedbackConfig.js'

export class HitScanSystem {
  constructor(scene, targets) {
    this.scene = scene
    this.targets = targets
    this.raycaster = new THREE.Raycaster()
    this.impacts = []
    this.particles = []
    this.maxImpacts = 48
    this.maxParticles = COMBAT_FEEDBACK.maxBloodParticles
  }

  fire(camera, range, spread, damage, headshotMultiplier, criticalChance = 0, criticalMultiplier = 2, getTargetDamageMultiplier = null) {
    const direction = new THREE.Vector3()
    camera.getWorldDirection(direction)
    // 조준점 벌어짐과 실제 Ray가 같은 spread 값을 사용합니다.
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
    direction.addScaledVector(right, (Math.random() - 0.5) * spread)
    direction.addScaledVector(up, (Math.random() - 0.5) * spread).normalize()
    this.raycaster.set(camera.getWorldPosition(new THREE.Vector3()), direction)
    this.raycaster.far = range
    const hit = this.raycaster.intersectObjects(this.targets, false)[0]
    if (!hit) return null

    const surfaceType = hit.object.userData.surfaceType || 'concrete'
    this.createImpact(hit, surfaceType)
    const zone = hit.object.userData.hitZone
    const target = hit.object.userData.hitTarget
    if (!target) return { point: hit.point, target: false, surfaceType }
    const headshot = zone === 'head'
    const critical = Math.random() < criticalChance
    const finalDamage = Math.round(damage * (headshot ? headshotMultiplier : 1) * (critical ? criticalMultiplier : 1) * (getTargetDamageMultiplier?.(target) || 1))
    target.lastHitObject = hit.object
    const killed = target.takeDamage(finalDamage, headshot)
    return { point: hit.point, target: true, targetEntity: target, headshot, critical, damage: finalDamage, killed, surfaceType }
  }

  createImpact(hit, surfaceType) {
    if (this.impacts.length >= this.maxImpacts) this.removeImpact(this.impacts.shift())
    const material = new THREE.MeshBasicMaterial({ color: surfaceType === 'metal' ? 0xc6d0cc : 0x302b27 })
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.045, 8), material)
    const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld) || new THREE.Vector3(0, 1, 0)
    mark.position.copy(hit.point).addScaledVector(normal, 0.012)
    mark.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal)
    // 적에 난 탄흔은 월드가 아닌 피격 메쉬에 붙여 시체 애니메이션을 따라가게 합니다.
    const parent=hit.object,target=parent.userData.hitTarget||null,worldQuaternion=mark.quaternion.clone(),parentQuaternion=parent.getWorldQuaternion(new THREE.Quaternion())
    parent.worldToLocal(mark.position);mark.quaternion.copy(parentQuaternion.invert().multiply(worldQuaternion));parent.add(mark)
    this.impacts.push({ mark, life: target?Math.min(3,COMBAT_FEEDBACK.corpseLifetime||3):8, target })
    this.createParticles(hit.point,normal,surfaceType,hit.object.userData.hitZone==='head')
  }

  createParticles(point,normal,surfaceType,headshot=false){
    const count=surfaceType==='target'?(headshot?COMBAT_FEEDBACK.headshotBloodParticles:COMBAT_FEEDBACK.bloodParticles):4
    for(let i=0;i<count;i++){
      if(this.particles.length>=this.maxParticles)this.removeParticle(this.particles.shift())
      const blood=surfaceType==='target',mesh=new THREE.Mesh(new THREE.SphereGeometry(blood ? .018 : .012,4,3),new THREE.MeshBasicMaterial({color:blood?(headshot?0x8c1712:0x641712):surfaceType==='metal'?0xffc35c:0x91877c,transparent:true}))
      mesh.position.copy(point).addScaledVector(normal,.025);this.scene.add(mesh)
      const velocity=normal.clone().multiplyScalar(.5+Math.random()).add(new THREE.Vector3((Math.random()-.5)*.5,Math.random()*.35,(Math.random()-.5)*.5))
      this.particles.push({mesh,velocity,life:blood ? (headshot ? .52 : .38) : surfaceType==='metal' ? .22 : .38})
    }
  }

  update(deltaTime) {
    this.impacts.forEach((impact) => { impact.life -= deltaTime })
    this.impacts.filter((impact) => impact.life <= 0||impact.target?.dead||!impact.mark.parent).forEach((impact) => this.removeImpact(impact))
    this.impacts = this.impacts.filter((impact) => impact.life > 0&&!impact.target?.dead&&impact.mark.parent)
    this.particles.forEach(p=>{p.life-=deltaTime;p.velocity.y-=2*deltaTime;p.mesh.position.addScaledVector(p.velocity,deltaTime);p.mesh.material.opacity=Math.max(0,p.life*3)})
    this.particles.filter(p=>p.life<=0).forEach(p=>this.removeParticle(p));this.particles=this.particles.filter(p=>p.life>0)
  }

  removeImpact({mark}){mark.geometry.dispose();mark.material.dispose();mark.removeFromParent()}
  removeParticle({mesh}){mesh.geometry.dispose();mesh.material.dispose();mesh.removeFromParent()}

  dispose() {
    this.impacts.forEach((x)=>this.removeImpact(x));this.particles.forEach((x)=>this.removeParticle(x));this.impacts=[];this.particles=[]
  }
}

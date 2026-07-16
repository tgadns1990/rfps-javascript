import * as THREE from 'three'

export class WeaponEffects {
  constructor(scene, audio) {
    this.scene = scene
    this.audio = audio
    this.smoke = []
    this.casings = []
    this.tracers = []
    this.maxSmoke = 12
    this.maxCasings = 24
  }

  emitSmoke(position, color=0xaab3af) {
    if (this.smoke.length >= this.maxSmoke) this.removeSmoke(this.smoke.shift())
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false })
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), material)
    mesh.position.copy(position)
    this.scene.add(mesh)
    this.smoke.push({ mesh, life: 0.5, velocity: new THREE.Vector3((Math.random()-.5)*.04, .13, (Math.random()-.5)*.04) })
  }

  emitTracer(start,end,color=0xffc060){if(!end)return;if(this.tracers.length>=12)this.removeTracer(this.tracers.shift());const direction=end.clone().sub(start),length=direction.length();if(!length)return;const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,length,5),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());this.scene.add(mesh);this.tracers.push({mesh,life:.07})}

  emitCasing(position, cameraQuaternion) {
    if (this.casings.length >= this.maxCasings) this.removeCasing(this.casings.shift())
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.075, 7),
      new THREE.MeshStandardMaterial({ color: 0xc29a43, metalness: 0.75, roughness: 0.35 }),
    )
    mesh.position.copy(position); mesh.rotation.z = Math.PI / 2; this.scene.add(mesh)
    const velocity = new THREE.Vector3(1.5, 1.25, 0.25).applyQuaternion(cameraQuaternion)
    velocity.x += (Math.random()-.5)*.35; velocity.z += (Math.random()-.5)*.35
    this.casings.push({ mesh, velocity, life: 3, spin: new THREE.Vector3(8, 12, 6), sounded: false })
  }

  update(deltaTime) {
    this.smoke.forEach((item) => {
      item.life -= deltaTime; item.mesh.position.addScaledVector(item.velocity, deltaTime)
      item.mesh.scale.addScalar(deltaTime * 1.8); item.mesh.material.opacity = Math.max(0, item.life * .44)
    })
    this.smoke.filter((item) => item.life <= 0).forEach((item) => this.removeSmoke(item))
    this.smoke = this.smoke.filter((item) => item.life > 0)

    this.casings.forEach((item) => {
      item.life -= deltaTime; item.velocity.y -= 8 * deltaTime; item.mesh.position.addScaledVector(item.velocity, deltaTime)
      item.mesh.rotation.x += item.spin.x * deltaTime; item.mesh.rotation.y += item.spin.y * deltaTime
      if (item.mesh.position.y < .035) {
        item.mesh.position.y = .035
        if (!item.sounded && Math.abs(item.velocity.y) > .6) { this.audio.play('casingDrop', { volume: .8 }); item.sounded = true }
        item.velocity.y *= -.25; item.velocity.x *= .72; item.velocity.z *= .72
      }
    })
    this.casings.filter((item) => item.life <= 0).forEach((item) => this.removeCasing(item))
    this.casings = this.casings.filter((item) => item.life > 0)
    this.tracers.forEach(item=>{item.life-=deltaTime;item.mesh.material.opacity=Math.max(0,item.life*7)});this.tracers.filter(item=>item.life<=0).forEach(item=>this.removeTracer(item));this.tracers=this.tracers.filter(item=>item.life>0)
  }
  removeSmoke(item) { item.mesh.geometry.dispose(); item.mesh.material.dispose(); item.mesh.removeFromParent() }
  removeCasing(item) { item.mesh.geometry.dispose(); item.mesh.material.dispose(); item.mesh.removeFromParent() }
  removeTracer(item){item.mesh.geometry.dispose();item.mesh.material.dispose();item.mesh.removeFromParent()}
  dispose() { this.smoke.forEach((x)=>this.removeSmoke(x)); this.casings.forEach((x)=>this.removeCasing(x));this.tracers.forEach(x=>this.removeTracer(x)); this.smoke=[]; this.casings=[];this.tracers=[] }
}

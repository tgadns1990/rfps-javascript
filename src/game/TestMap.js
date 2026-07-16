import * as THREE from 'three'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'

const BUILDING_COLORS = [0x705e55, 0x59646b, 0x756d5d, 0x54585e, 0x68534c]

export class TestMap {
  constructor(scene) {
    this.scene = scene
    this.colliders = []
    this.objects = []
    this.raycastTargets = []
    this.targets = []
    this.groundSurfaces = []
    this.bounds = 79
    this.build()
  }

  material(color, roughness = 0.82, metalness = 0.03) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness })
  }

  addBox(x, y, z, width, height, depth, color, { collider = true, surface = 'concrete', cast = true } = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), this.material(color))
    mesh.position.set(x, y, z)
    mesh.userData.surfaceType = surface
    mesh.castShadow = cast
    mesh.receiveShadow = true
    this.scene.add(mesh)
    this.objects.push(mesh)
    this.raycastTargets.push(mesh)
    if (collider) this.colliders.push(new THREE.Box3().setFromObject(mesh))
    return mesh
  }

  addRoad(x, z, width, depth) {
    const road = this.addBox(x, -0.035, z, width, 0.06, depth, 0x25292c, { collider: false, cast: false })
    this.groundSurfaces.push(road)
    const long = depth > width
    const stripeCount = Math.floor((long ? depth : width) / 8)
    for (let i = 0; i < stripeCount; i += 1) {
      const offset = -((stripeCount - 1) * 8) / 2 + i * 8
      this.addBox(x + (long ? 0 : offset), 0.006, z + (long ? offset : 0), long ? 0.16 : 3.2, 0.015, long ? 3.2 : 0.16, 0xc0ab68, { collider: false, cast: false })
    }
  }

  addBuilding(x, z, width, depth, floors, color, accent = 0x2e3337) {
    const height = floors * 3.25
    this.addBox(x, height / 2, z, width, height, depth, color)
    this.addBox(x, height + 0.35, z, width + 0.35, 0.7, depth + 0.35, accent)
    const frontZ = z + depth / 2 + 0.025
    const windowMaterial = this.material(0x263944, 0.28, 0.18)
    const columns = Math.max(2, Math.floor(width / 3.2))
    const geometry = new THREE.PlaneGeometry(1.25, 1.25)
    const windows = new THREE.InstancedMesh(geometry, windowMaterial, columns * floors)
    const dummy = new THREE.Object3D()
    let index = 0
    for (let floor = 0; floor < floors; floor += 1) {
      for (let column = 0; column < columns; column += 1) {
        dummy.position.set(x - width * 0.36 + column * (width * 0.72 / Math.max(1, columns - 1)), 1.75 + floor * 3.25, frontZ)
        dummy.updateMatrix(); windows.setMatrixAt(index++, dummy.matrix)
      }
    }
    windows.castShadow = false
    this.scene.add(windows); this.objects.push(windows)
    const door = new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.7,width*.18),2.35,.14),this.material(0x252b2c,.55,.35))
    door.position.set(x,1.18,frontZ+.06);this.scene.add(door);this.objects.push(door)
    const awning = new THREE.Mesh(new THREE.BoxGeometry(Math.min(3.4,width*.35),.16,1.05),this.material(accent,.5,.25))
    awning.position.set(x,2.65,frontZ+.48);awning.rotation.x=-.08;awning.castShadow=true;this.scene.add(awning);this.objects.push(awning)
    const roofUnit = new THREE.Mesh(new THREE.BoxGeometry(Math.min(2.5,width*.24),.75,Math.min(2.2,depth*.22)),this.material(0x42494a,.7,.45))
    roofUnit.position.set(x-width*.2,height+.78,z);roofUnit.castShadow=true;this.scene.add(roofUnit);this.objects.push(roofUnit)
  }

  addCar(x, z, rotation = 0, color = 0x7b3032) {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = rotation
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.75, 1.75), this.material(color, 0.55, 0.2))
    body.position.y = 0.65
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 1.5), this.material(0x26343a, 0.25, 0.2))
    cabin.position.set(-0.15, 1.32, 0)
    group.add(body, cabin); group.traverse((mesh) => { if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true } })
    this.scene.add(group); this.objects.push(group); this.raycastTargets.push(...[body, cabin])
    group.updateMatrixWorld(true); this.colliders.push(new THREE.Box3().setFromObject(group))
  }

  addBarrier(x, z, rotation = 0) {
    const barrier = this.addBox(x, 0.55, z, 2.8, 1.1, 0.55, 0xb6a45f)
    barrier.rotation.y = rotation
    this.colliders[this.colliders.length - 1].setFromObject(barrier)
  }

  addContainer(x, z, rotation = 0, color = 0x435b62) {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = rotation
    const shell = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.7, 2.45), this.material(color, 0.72, 0.35))
    shell.position.y = 1.35
    group.add(shell)
    for (const offset of [-2.45, -1.2, 0, 1.2, 2.45]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 2.52), this.material(0x29363a, 0.58, 0.55))
      rib.position.set(offset, 1.35, 0); group.add(rib)
    }
    group.traverse((mesh) => { if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; this.raycastTargets.push(mesh) } })
    this.scene.add(group); this.objects.push(group); group.updateMatrixWorld(true)
    this.colliders.push(new THREE.Box3().setFromObject(group))
  }

  addStreetLight(x, z, rotation = 0) {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = rotation
    const dark = this.material(0x252b2c, 0.62, 0.75)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.8, 8), dark); pole.position.y = 2.9
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.1), dark); arm.position.set(0.6, 5.65, 0)
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.3), this.material(0xffd58a, 0.28)); lamp.position.set(1.2, 5.52, 0)
    group.add(pole, arm, lamp); group.traverse((mesh) => { if (mesh.isMesh) mesh.castShadow = true })
    if (Math.abs(x + z) % 20 === 0) { const glow = new THREE.PointLight(0xffc875, 4.5, 15, 2); glow.position.set(1.2,5.35,0); group.add(glow) }
    this.scene.add(group); this.objects.push(group)
  }

  addCrosswalk(x, z, rotation = 0) {
    for (let i = -3; i <= 3; i += 1) {
      const stripe = this.addBox(x + i * 1.05, .008, z, .62, .018, 3.6, 0xb9b8aa, { collider:false, cast:false })
      stripe.rotation.y = rotation
    }
  }

  build() {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), this.material(0x4b4d48, 0.98))
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.userData.surfaceType = 'concrete'
    this.scene.add(floor); this.objects.push(floor); this.raycastTargets.push(floor); this.groundSurfaces.push(floor)

    // Two broad loops: the main cross (16–18 m) and the perimeter ring (11–13 m).
    this.addRoad(0, 0, 18, 160); this.addRoad(0, 0, 160, 18)
    this.addRoad(-50, 0, 12, 136); this.addRoad(50, 0, 12, 136)
    this.addRoad(0, -50, 136, 12); this.addRoad(0, 50, 136, 12)
    this.addCrosswalk(0,-18,0);this.addCrosswalk(0,18,0)
    this.addCrosswalk(-18,0,Math.PI/2);this.addCrosswalk(18,0,Math.PI/2)

    const lots = [
      [-29,-29,20,18,2], [29,-29,21,17,3], [-29,29,18,20,2], [29,29,21,18,2],
      [-66,-29,13,22,4], [-66,29,14,20,5], [66,-28,14,21,4], [66,29,14,20,6],
      [-29,-66,20,13,3], [29,-66,19,13,4], [-29,66,21,13,3], [29,66,19,13,4],
      [-67,-67,13,13,6], [67,-67,13,13,5], [-67,67,13,13,5], [67,67,13,13,6],
    ]
    lots.forEach(([x,z,w,d,f], i) => this.addBuilding(x, z, w, d, f, BUILDING_COLORS[i % BUILDING_COLORS.length]))

    // Central 38x38 combat plaza: readable at speed, with only partial sight breaks.
    this.addBox(0, 0.14, 0, 38, 0.28, 38, 0x77746c, { collider: false, cast: false })
    ;[[-12,-12], [12,-12], [-12,12], [12,12]].forEach(([x,z]) => {
      this.addBox(x, 0.45, z, 3.2, 0.9, 3.2, 0x5a5b56)
      const trunk = this.addBox(x, 2.2, z, 0.42, 3.5, 0.42, 0x514033, { collider: false })
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), this.material(0x465b41))
      crown.position.set(x, 4.1, z); crown.castShadow = true; this.scene.add(crown); this.objects.push(crown)
    })
    this.addCar(-6, -4, Math.PI / 2, 0x594d39); this.addCar(8, 6, -Math.PI / 2, 0x31566a)
    this.addBarrier(-14, 2, Math.PI / 2); this.addBarrier(14, -3, Math.PI / 2)

    // Secondary yard (40x42 m) and park provide alternate fighting rhythms.
    ;[[-43,-36],[-36,-43],[-43,-43], [36,39],[42,34],[44,44]].forEach(([x,z], i) => this.addBox(x, 0.65, z, 2.2 + i % 2, 1.3, 2.2, i < 3 ? 0x6a4b34 : 0x4f6250))
    this.addCar(-39, -31, 0.2, 0x6e7071); this.addCar(40, 30, 1.4, 0x653b35)

    // Perimeter cover and lighting make each route recognizable without narrowing the main lanes.
    this.addContainer(-58, -31, Math.PI / 2, 0x4d6268)
    this.addContainer(58, 31, Math.PI / 2, 0x735044)
    this.addContainer(-31, 56, 0, 0x596344)
    this.addContainer(32, -56, 0, 0x46586e)
    ;[[-10,-50,0],[10,-50,Math.PI],[-50,-10,Math.PI/2],[-50,10,-Math.PI/2],[50,-10,Math.PI/2],[50,10,-Math.PI/2],[-10,50,0],[10,50,Math.PI]].forEach(args => this.addStreetLight(...args))

    // Interior shortcut through one low building; both doors remain over 5 m wide.
    this.addBox(29, 1.6, 49, 7, 3.2, 8, 0x565b60)
    this.addBox(29, 1.6, 61, 7, 3.2, 8, 0x565b60)

    // Four-sided safe room with a guarded north entrance; the city is no longer exposed behind it.
    this.addBox(0, 2.7, 78, 22, 5.4, 1.5, 0x263b3d)
    this.addBox(-10.25, 2.7, 71.25, 1.5, 5.4, 15, 0x263b3d)
    this.addBox(10.25, 2.7, 71.25, 1.5, 5.4, 15, 0x263b3d)
    this.addBox(-6.5, 2.7, 64.5, 6, 5.4, 1.5, 0x263b3d)
    this.addBox(6.5, 2.7, 64.5, 6, 5.4, 1.5, 0x263b3d)
    this.addBox(0, 5.1, 64.5, 7, .6, 1.7, 0x3f6661)
    ;[-6,-2,2,6].forEach(x=>this.addBox(x,.48,75,2.5,.9,1.1,0x354542,{collider:false}))
    const safeLight = new THREE.PointLight(0x37f0c0, 22, 24, 2); safeLight.position.set(0, 3.4, 70); this.scene.add(safeLight); this.objects.push(safeLight)

    // Natural boundary: tall blocks, construction barriers and rubble instead of a visible wall.
    for (let n = -72; n <= 72; n += 12) {
      this.addBox(n, 1.1, -79, 9, 2.2, 2, 0x6d604d)
      if (Math.abs(n) > 12) this.addBox(n, 1.1, 79, 9, 2.2, 2, 0x6d604d)
      this.addBox(-79, 1.1, n, 2, 2.2, 9, 0x6d604d)
      this.addBox(79, 1.1, n, 2, 2.2, 9, 0x6d604d)
    }

    this.loadPackLandmark('/assets/buildings/BigBarn.obj', -58, -8, 0.65, 0x68483c)
    this.loadPackLandmark('/assets/buildings/Barn.obj', 58, 8, 0.72, 0x6d5546)
    this.loadPackLandmark('/assets/buildings/Silo.obj', -58, 52, 0.8, 0x858078)
    this.loadPackLandmark('/assets/buildings/WaterTower.obj', 58, -52, 0.75, 0x68747a)

    this.addTarget(0, 0, -22); this.addTarget(22, 0, 2)
    this.scene.add(new THREE.HemisphereLight(0xb5c2c3, 0x202522, 1.65))
    const sun = new THREE.DirectionalLight(0xffd3a4, 2.6); sun.position.set(-36, 62, 28); sun.castShadow = true
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.camera.left = -82; sun.shadow.camera.right = 82; sun.shadow.camera.top = 82; sun.shadow.camera.bottom = -82
    this.scene.add(sun); this.objects.push(sun)
  }

  loadPackLandmark(url, x, z, scale, color) {
    new OBJLoader().load(url, (model) => {
      model.position.set(x, 0, z); model.scale.setScalar(scale)
      model.traverse((child) => { if (child.isMesh) { child.material = this.material(color); child.castShadow = true; child.receiveShadow = true; this.raycastTargets.push(child) } })
      this.scene.add(model); this.objects.push(model)
    }, undefined, () => {})
  }

  addTarget(x, y, z) {
    const target = { health: 100, respawnTime: 0, meshes: [] }
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, 0.45), this.material(0x9b443f))
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), this.material(0xd0a17a))
    body.position.set(x, y + 0.75, z); head.position.set(x, y + 1.72, z); target.meshes.push(body, head)
    target.takeDamage = (damage) => { target.health -= damage; if (target.health <= 0) { target.meshes.forEach((mesh) => { mesh.visible = false }); target.respawnTime = 2.5 }; return target.health <= 0 }
    body.userData = { hitTarget: target, hitZone: 'body', surfaceType: 'target' }; head.userData = { hitTarget: target, hitZone: 'head', surfaceType: 'target' }
    this.scene.add(body, head); this.objects.push(body, head); this.raycastTargets.push(body, head); this.targets.push(target)
  }

  update(deltaTime) {
    this.targets.forEach((target) => { if (target.respawnTime > 0 && (target.respawnTime -= deltaTime) <= 0) { target.health = 100; target.meshes.forEach((mesh) => { mesh.visible = true }) } })
  }

  getSurfaceTypeAt(position) {
    const ray = new THREE.Raycaster(new THREE.Vector3(position.x, position.y + 0.1, position.z), new THREE.Vector3(0, -1, 0), 0, 3)
    return ray.intersectObjects(this.groundSurfaces, false)[0]?.object.userData.surfaceType || 'concrete'
  }

  dispose() {
    this.objects.forEach((object) => { object.traverse?.((child) => { child.geometry?.dispose(); if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose()); else child.material?.dispose() }); if (!object.traverse) object.dispose?.() })
  }
}

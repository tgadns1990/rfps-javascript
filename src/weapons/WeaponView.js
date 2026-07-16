import * as THREE from 'three'
import { getWeaponVisualProfile } from './WeaponVisualData.js'

export class WeaponView {
  constructor(camera) {
    this.camera = camera
    this.root = new THREE.Group()
    this.hipPosition = new THREE.Vector3(0.29, -0.27, -0.55)
    // 가늠쇠의 로컬 높이(0.17)를 상쇄해 조준선이 화면 중앙을 지나게 합니다.
    // ADS에서도 총을 화면 오른쪽 아래에 두어 중앙 시야를 넓게 유지합니다.
    this.adsPosition = new THREE.Vector3(0, -0.2, -0.62)
    this.root.position.copy(this.hipPosition)
    this.kick = 0
    this.time = 0
    this.adsBlend = 0
    this.materials = new Set()

    this.createMaterials()
    this.createPistolModel()
    this.createARModel()
    camera.add(this.root)
  }

  createMaterials() {
    // 슬라이드와 프레임의 명암과 거칠기를 조금 달리해 한 덩어리처럼 보이지 않게 합니다.
    this.slideMaterial = new THREE.MeshStandardMaterial({ color: 0x252a29, roughness: 0.52, metalness: 0.62 })
    this.frameMaterial = new THREE.MeshStandardMaterial({ color: 0x161b1a, roughness: 0.72, metalness: 0.28 })
    this.gripMaterial = new THREE.MeshStandardMaterial({ color: 0x101413, roughness: 0.9, metalness: 0.05 })
    this.detailMaterial = new THREE.MeshStandardMaterial({ color: 0x090b0b, roughness: 0.65, metalness: 0.45 })
    this.sightMaterial = new THREE.MeshStandardMaterial({ color: 0x070909, roughness: 0.6, metalness: 0.35 })
    this.frontSightMaterial = new THREE.MeshStandardMaterial({ color: 0xc8a33c, roughness: 0.48, metalness: 0.45 })
    ;[this.slideMaterial, this.frameMaterial, this.gripMaterial, this.detailMaterial, this.sightMaterial, this.frontSightMaterial]
      .forEach((material) => this.materials.add(material))
  }

  mesh(geometry, material, position, rotation = [0, 0, 0]) {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(...position)
    object.rotation.set(...rotation)
    object.castShadow = true
    object.receiveShadow = true
    this.root.add(object)
    return object
  }

  createPistolModel() {
    // 슬라이드는 길고 낮게 만들어 기존의 크고 네모난 인상을 줄였습니다.
    this.slide = this.mesh(
      new THREE.BoxGeometry(0.145, 0.105, 0.43), this.slideMaterial, [0, 0.105, -0.055],
    )
    this.frame = this.mesh(
      new THREE.BoxGeometry(0.135, 0.115, 0.34), this.frameMaterial, [0, -0.005, 0.005],
    )

    // 총열과 실제 총구 구멍입니다. Cylinder의 축을 Z 방향으로 돌립니다.
    this.barrel = this.mesh(
      new THREE.CylinderGeometry(0.037, 0.037, 0.34, 14), this.detailMaterial,
      [0, 0.092, -0.07], [Math.PI / 2, 0, 0],
    )
    this.muzzleHole = this.mesh(
      new THREE.CylinderGeometry(0.023, 0.023, 0.008, 14), this.sightMaterial,
      [0, 0.092, -0.286], [Math.PI / 2, 0, 0],
    )

    // 손잡이는 아래쪽이 조금 뒤로 기울어진 권총 형태입니다.
    this.grip = this.mesh(
      new THREE.BoxGeometry(0.12, 0.285, 0.15), this.gripMaterial,
      [0, -0.185, 0.095], [-0.2, 0, 0],
    )
    // 손잡이 표면의 가는 홈입니다.
    for (let i = 0; i < 5; i += 1) {
      this.mesh(new THREE.BoxGeometry(0.124, 0.009, 0.025), this.detailMaterial, [0, -0.11 - i * 0.045, 0.025 + i * 0.009], [-0.2, 0, 0])
    }

    this.magazine = this.mesh(
      new THREE.BoxGeometry(0.092, 0.205, 0.115), this.detailMaterial,
      [0, -0.19, 0.09], [-0.2, 0, 0],
    )
    this.magazineBase = this.mesh(
      new THREE.BoxGeometry(0.115, 0.025, 0.14), this.frameMaterial,
      [0, -0.31, 0.115], [-0.2, 0, 0],
    )
    // 탄창 바닥은 탄창과 함께 움직여야 하므로 탄창의 자식으로 다시 연결합니다.
    this.root.remove(this.magazineBase)
    this.magazineBase.position.set(0, -0.112, 0.005)
    this.magazineBase.rotation.set(0, 0, 0)
    this.magazine.add(this.magazineBase)

    // 방아쇠울과 방아쇠는 얇은 Torus 도형으로 표현합니다.
    this.triggerGuard = this.mesh(
      new THREE.TorusGeometry(0.06, 0.009, 6, 16), this.frameMaterial,
      [0, -0.075, -0.075], [0, 0, 0],
    )
    this.triggerGuard.scale.set(1, 0.68, 1)
    this.trigger = this.mesh(
      new THREE.TorusGeometry(0.031, 0.007, 6, 12, Math.PI), this.detailMaterial,
      [0, -0.066, -0.065], [0, 0, -Math.PI / 2],
    )

    // 앞 가늠쇠와 뒤 가늠자 두 개. 모두 같은 Y 높이로 정확히 정렬합니다.
    this.frontSight = this.mesh(
      new THREE.BoxGeometry(0.025, 0.038, 0.035), this.frontSightMaterial, [0, 0.17, -0.245],
    )
    this.rearSightLeft = this.mesh(
      new THREE.BoxGeometry(0.026, 0.038, 0.035), this.sightMaterial, [-0.047, 0.17, 0.13],
    )
    this.rearSightRight = this.mesh(
      new THREE.BoxGeometry(0.026, 0.038, 0.035), this.sightMaterial, [0.047, 0.17, 0.13],
    )

    // 슬라이드 뒤쪽의 세로 홈과 오른쪽 탄피 배출구 디테일입니다.
    const slideGrooves = []
    for (let i = 0; i < 5; i += 1) {
      slideGrooves.push(this.mesh(new THREE.BoxGeometry(0.004, 0.07, 0.018), this.detailMaterial, [-0.074, 0.105, 0.07 + i * 0.027]))
      slideGrooves.push(this.mesh(new THREE.BoxGeometry(0.004, 0.07, 0.018), this.detailMaterial, [0.074, 0.105, 0.07 + i * 0.027]))
    }
    this.ejectionPort = this.mesh(
      new THREE.BoxGeometry(0.006, 0.055, 0.105), this.detailMaterial, [0.075, 0.125, -0.035],
    )

    // 슬라이드에 고정된 부품을 묶어 발사 시 어셈블리 전체만 뒤로 움직입니다.
    this.slideAssembly = new THREE.Group()
    this.root.add(this.slideAssembly)
    ;[this.slide, this.frontSight, this.rearSightLeft, this.rearSightRight, this.ejectionPort, ...slideGrooves]
      .forEach((part) => {
        this.root.remove(part)
        this.slideAssembly.add(part)
      })

    // 총구 섬광은 총구 끝보다 살짝 앞에 두어 총 내부에 묻히지 않게 합니다.
    const flashMaterial = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0, depthWrite: false })
    this.materials.add(flashMaterial)
    this.muzzleFlash = this.mesh(new THREE.OctahedronGeometry(0.065, 0), flashMaterial, [0, 0.092, -0.315])
    this.flashLight = new THREE.PointLight(0xffb85c, 0, 2.5)
    this.flashLight.position.copy(this.muzzleFlash.position)
    this.root.add(this.flashLight)
  }

  createARModel() {
    this.arGroup = new THREE.Group(); this.arGroup.visible = false; this.root.add(this.arGroup)
    const oldRoot=this.root;this.root=this.arGroup
    this.arBody=this.mesh(new THREE.BoxGeometry(.19,.15,.72),this.frameMaterial,[0,.08,-.12])
    this.arHandguard=this.mesh(new THREE.BoxGeometry(.17,.13,.52),this.slideMaterial,[0,.09,-.68])
    this.arBarrel=this.mesh(new THREE.CylinderGeometry(.025,.025,.55,10),this.detailMaterial,[0,.1,-1.05],[Math.PI/2,0,0])
    this.arStock=this.mesh(new THREE.BoxGeometry(.17,.2,.48),this.gripMaterial,[0,.02,.47],[-.12,0,0])
    this.arMagazine=this.mesh(new THREE.BoxGeometry(.13,.34,.18),this.detailMaterial,[0,-.18,-.12],[-.22,0,0])
    this.arSight=this.mesh(new THREE.BoxGeometry(.07,.09,.1),this.sightMaterial,[0,.21,-.42])
    this.arTopRail=this.mesh(new THREE.BoxGeometry(.16,.025,.78),this.detailMaterial,[0,.175,-.32])
    for(let i=0;i<7;i++)this.mesh(new THREE.BoxGeometry(.18,.035,.025),this.sightMaterial,[0,.195,-.02-i*.105])
    this.arRearSight=this.mesh(new THREE.BoxGeometry(.13,.075,.045),this.sightMaterial,[0,.22,.02])
    this.arFrontPost=this.mesh(new THREE.BoxGeometry(.025,.085,.035),this.frontSightMaterial,[0,.215,-.86])
    this.arPistolGrip=this.mesh(new THREE.BoxGeometry(.12,.25,.14),this.gripMaterial,[0,-.13,.12],[-.28,0,0])
    this.arTriggerGuard=this.mesh(new THREE.TorusGeometry(.055,.009,6,16),this.detailMaterial,[0,-.035,-.04]);this.arTriggerGuard.scale.set(1,.65,1)
    this.arForegrip=this.mesh(new THREE.BoxGeometry(.09,.22,.1),this.gripMaterial,[0,-.075,-.62],[-.12,0,0])
    this.arMuzzleBrake=this.mesh(new THREE.CylinderGeometry(.045,.045,.15,10),this.slideMaterial,[0,.1,-1.34],[Math.PI/2,0,0])
    for(const x of [-.032,.032])this.mesh(new THREE.BoxGeometry(.018,.025,.09),this.sightMaterial,[x,.1,-1.39])
    this.arGlowMaterial=new THREE.MeshStandardMaterial({color:0x4d87df,emissive:0x4d87df,emissiveIntensity:1.1,roughness:.35,metalness:.45});this.materials.add(this.arGlowMaterial)
    this.arGlow=this.mesh(new THREE.BoxGeometry(.012,.045,.64),this.arGlowMaterial,[.1,.1,-.22])
    this.arPrimaryMaterial=new THREE.MeshStandardMaterial({color:0x3f443d,roughness:.58,metalness:.55});this.arSecondaryMaterial=new THREE.MeshStandardMaterial({color:0x252b27,roughness:.7,metalness:.38});this.materials.add(this.arPrimaryMaterial);this.materials.add(this.arSecondaryMaterial)
    this.arVisualGroups={};const group=(id)=>{const g=new THREE.Group();g.visible=false;this.arGroup.add(g);this.arVisualGroups[id]=g;return g},part=(g,geo,pos,mat=this.arPrimaryMaterial,rot=[0,0,0])=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.rotation.set(...rot);g.add(m);return m}
    let g=group('rare');part(g,new THREE.CylinderGeometry(.035,.035,.22,8),[-.055,.1,-1.28],this.arPrimaryMaterial,[Math.PI/2,0,0]);part(g,new THREE.CylinderGeometry(.035,.035,.22,8),[.055,.1,-1.28],this.arPrimaryMaterial,[Math.PI/2,0,0]);part(g,new THREE.BoxGeometry(.09,.07,.2),[.115,.1,-.62],this.arSecondaryMaterial)
    g=group('epic');part(g,new THREE.CylinderGeometry(.052,.042,.45,10),[0,.1,-1.18],this.arPrimaryMaterial,[Math.PI/2,0,0]);part(g,new THREE.BoxGeometry(.2,.065,.62),[0,.19,-.5],this.arSecondaryMaterial);part(g,new THREE.OctahedronGeometry(.075,0),[0,.08,-.17],this.arGlowMaterial)
    g=group('legendary');part(g,new THREE.TorusGeometry(.105,.025,8,16),[0,.09,-.18],this.arGlowMaterial,[Math.PI/2,0,0]);part(g,new THREE.CylinderGeometry(.075,.052,.18,10),[0,.1,-1.3],this.arPrimaryMaterial,[Math.PI/2,0,0]);part(g,new THREE.BoxGeometry(.025,.09,.48),[-.11,.1,-.3],this.arGlowMaterial)
    g=group('mythic');part(g,new THREE.TorusGeometry(.09,.014,8,18),[0,.1,-1.12],this.arGlowMaterial,[Math.PI/2,0,0]);part(g,new THREE.TorusGeometry(.07,.012,8,18),[0,.1,-1.28],this.arGlowMaterial,[Math.PI/2,0,0]);part(g,new THREE.BoxGeometry(.07,.16,.3),[.14,.12,-.48],this.arPrimaryMaterial);this.arShards=[[-.14,.22,-.35],[.16,.25,-.7],[-.12,.19,-.9]].map(p=>part(g,new THREE.TetrahedronGeometry(.035),p,this.arGlowMaterial))
    this.arUpgradeParts=[];for(let i=0;i<5;i++){const u=this.mesh(new THREE.BoxGeometry(.018,.035,.1),this.arGlowMaterial,[-.105,.1,-.05-i*.12]);u.visible=false;this.arUpgradeParts.push(u)}
    this.root=oldRoot
  }

  setWeapon(stats, visualState={}) {
    const isAR=stats?.id!=='pistol';this.arGroup.visible=isAR
    ;[this.slideAssembly,this.frame,this.barrel,this.muzzleHole,this.grip,this.magazine,this.triggerGuard,this.trigger].forEach(part=>{if(part)part.visible=!isAR})
    if(isAR){const profile=getWeaponVisualProfile(stats.id,stats.rarity);this.visualProfile=profile;this.arPrimaryMaterial.color.setHex(profile.primaryMaterial);this.arSecondaryMaterial.color.setHex(profile.secondaryMaterial);this.arGlowMaterial.color.setHex(profile.emissiveColor||profile.primaryMaterial);this.arGlowMaterial.emissive.setHex(profile.emissiveColor||0);this.arGlowMaterial.emissiveIntensity=profile.emissiveIntensity;Object.entries(this.arVisualGroups).forEach(([id,g])=>g.visible=id===stats.rarity);const level=Math.max(visualState.upgradeLevel||0,visualState.specialLevel||0);this.arUpgradeParts.forEach((p,i)=>p.visible=i<level);this.muzzleFlash.material.color.setHex(profile.emissiveColor||0xffc060);this.flashLight.color.setHex(profile.emissiveColor||0xffb85c);this.hipPosition.set(.34,-.36,-.38);this.adsPosition.set(0,-.3,-.7);this.muzzleFlash.position.set(0,.1,-1.34);this.flashLight.position.copy(this.muzzleFlash.position)}else{Object.values(this.arVisualGroups||{}).forEach(g=>g.visible=false);this.hipPosition.set(.29,-.27,-.55);this.adsPosition.set(0,-.2,-.62);this.muzzleFlash.material.color.setHex(0xffc060);this.flashLight.color.setHex(0xffb85c);this.muzzleFlash.position.set(0,.092,-.315);this.flashLight.position.copy(this.muzzleFlash.position)}
  }

  fire(aiming) {
    this.kick = 1
    this.flashLight.intensity = aiming ? 4 : 7
    this.muzzleFlash.material.opacity = 1
    this.muzzleFlash.scale.setScalar(0.85 + Math.random() * 0.8)
    this.muzzleFlash.rotation.z = Math.random() * Math.PI
  }

  rackSlide() { this.kick = Math.max(this.kick, 0.45) }

  update(dt, state, isReloading, reloadProgress = 0) {
    this.time += dt
    this.kick = Math.max(0, this.kick - dt * 10)
    this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 90)
    this.muzzleFlash.material.opacity = Math.max(0, this.muzzleFlash.material.opacity - dt * 16)

    const aiming = state.isAiming
    this.adsBlend = THREE.MathUtils.lerp(this.adsBlend, aiming ? 1 : 0, 1 - Math.exp(-14 * dt))
    const target = this.hipPosition.clone().lerp(this.adsPosition, aiming ? 1 : 0)
    // 넓은 화면에서는 권총이 지나치게 바깥으로 나가지 않도록 hip 위치만 비율 보정합니다.
    if (!aiming) target.x *= THREE.MathUtils.clamp(1.25 / this.camera.aspect, 0.78, 1.08)
    if (state.isSprinting) target.y -= 0.09
    if (state.isCrouching) target.y -= 0.025
    if (isReloading) target.y -= 0.17

    const speed = state.isSprinting ? 11 : state.isMoving ? 7 : 1.7
    let amount = state.isSprinting ? 0.027 : state.isMoving ? 0.012 : 0.003
    if (state.isCrouching) amount *= 0.6
    if (aiming) amount *= 0.22
    const breath = Math.sin(this.time * 1.7) * 0.003 * (aiming ? 0.45 : 1)
    target.x += Math.sin(this.time * speed) * amount
    target.y += Math.abs(Math.cos(this.time * speed)) * amount + breath
    // 루트는 아주 약하게만 반동하고, 눈에 보이는 후퇴는 슬라이드에 집중합니다.
    target.z += this.kick * (aiming ? 0.012 : 0.02)

    this.root.position.lerp(target, 1 - Math.exp(-14 * dt))
    const targetScale = THREE.MathUtils.lerp(1, 0.9, this.adsBlend)
    this.root.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 1 - Math.exp(-14 * dt))
    this.root.rotation.z = THREE.MathUtils.lerp(this.root.rotation.z, isReloading ? -0.58 : 0, 1 - Math.exp(-10 * dt))
    this.root.rotation.x = THREE.MathUtils.lerp(this.root.rotation.x, this.kick * (aiming ? 0.035 : 0.065), 1 - Math.exp(-18 * dt))
    this.slideAssembly.position.z = this.kick * 0.115
    if(this.arGroup.visible)this.arGroup.position.z=this.kick*.045
    if(this.arGroup.visible&&this.visualProfile?.rarity==='mythic'){this.arGlowMaterial.emissiveIntensity=this.visualProfile.emissiveIntensity*(.75+Math.sin(this.time*2.2)*.18);this.arShards?.forEach((shard,i)=>{shard.rotation.y+=dt*(.5+i*.16)})}
    this.magazine.position.y = -0.19 - Math.sin(Math.min(1, reloadProgress) * Math.PI) * 0.22
    if(this.arMagazine)this.arMagazine.position.y=-.18-Math.sin(Math.min(1,reloadProgress)*Math.PI)*.28
  }

  getMuzzleWorldPosition() { return this.muzzleFlash.getWorldPosition(new THREE.Vector3()) }
  setVisible(visible){this.root.visible=visible}
  getEffectColor() { return this.visualProfile?.emissiveColor || 0xffc060 }

  getEjectionWorldPosition() {
    // 슬라이드 오른쪽 위의 배출구를 월드 좌표로 변환합니다.
    return this.ejectionPort.getWorldPosition(new THREE.Vector3())
  }

  dispose() {
    this.root.traverse((object) => object.geometry?.dispose())
    this.materials.forEach((material) => material.dispose())
    this.root.removeFromParent()
  }
}

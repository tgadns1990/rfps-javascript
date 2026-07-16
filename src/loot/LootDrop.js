import * as THREE from 'three'
import { getItemDefinition, RARITY_COLORS } from '../items/ItemDatabase.js'
import { getWeaponVisualProfile } from '../weapons/WeaponVisualData.js'

export class LootDrop {
  constructor(scene, itemId, quantity, position, pickupDelay = 0) {
    this.itemId = itemId; this.quantity = quantity; this.age = 0; this.life = 120; this.pickupDelay = pickupDelay
    this.definition = getItemDefinition(itemId)
    const color = new THREE.Color(RARITY_COLORS[this.definition?.rarity] || '#8b9a93')
    this.mesh=this.definition?.type==='weapon'&&this.definition.weaponData?.family==='AssaultRifle'?this.createWeaponDrop(color):this.createItemDrop(color)
    this.baseY = Math.max(0.38, position.y + 0.38)
    this.mesh.position.set(position.x, this.baseY, position.z)
    scene.add(this.mesh)
  }

  part(group,geometry,material,position,rotation=[0,0,0]){const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...position);mesh.rotation.set(...rotation);mesh.castShadow=true;group.add(mesh);return mesh}

  createItemDrop(color){
    const group=new THREE.Group(),type=this.definition?.type,data=this.definition?.consumableData||{}
    const primary=new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.25}),dark=new THREE.MeshStandardMaterial({color:0x252b29,roughness:.75,metalness:.35}),glow=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.25,roughness:.25})
    if(data.healAmount){this.part(group,new THREE.CylinderGeometry(.13,.16,.34,12),glow,[0,.02,0]);this.part(group,new THREE.CylinderGeometry(.075,.085,.1,10),dark,[0,.24,0]);this.part(group,new THREE.TorusGeometry(.15,.015,6,16),primary,[0,-.08,0],[Math.PI/2,0,0])}
    else if(data.skill){this.part(group,new THREE.SphereGeometry(.17,10,8),primary,[0,0,0]);this.part(group,new THREE.BoxGeometry(.07,.13,.09),dark,[0,.19,0]);this.part(group,new THREE.TorusGeometry(.075,.015,6,12),glow,[.08,.25,0],[0,Math.PI/2,0])}
    else if(data.ammo){for(let i=-2;i<=2;i++)this.part(group,new THREE.CylinderGeometry(.025,.028,.24,8),i===0?glow:primary,[i*.06,Math.abs(i)*-.018,0]);this.part(group,new THREE.BoxGeometry(.38,.13,.16),dark,[0,-.14,0])}
    else if(type==='material'){this.part(group,new THREE.TorusGeometry(.18,.055,7,10),primary,[0,0,0]);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;this.part(group,new THREE.BoxGeometry(.09,.13,.08),primary,[Math.cos(a)*.23,Math.sin(a)*.23,0],[0,0,a])}this.part(group,new THREE.CylinderGeometry(.065,.065,.13,10),glow,[0,0,0],[Math.PI/2,0,0])}
    else if(type==='passive'){this.part(group,new THREE.IcosahedronGeometry(.18,1),glow,[0,0,0]);this.part(group,new THREE.TorusGeometry(.27,.018,8,20),primary,[0,0,0],[Math.PI/2,.25,0]);this.part(group,new THREE.TorusGeometry(.23,.012,8,20),dark,[0,0,0],[0,.35,0])}
    else this.part(group,new THREE.OctahedronGeometry(.22,0),glow,[0,0,0])
    const ring=this.part(group,new THREE.RingGeometry(.3,.335,24),glow,[0,-.3,0],[-Math.PI/2,0,0]);ring.material.side=THREE.DoubleSide
    return group
  }

  createWeaponDrop(fallbackColor){
    const profile=getWeaponVisualProfile(this.itemId,this.definition.rarity),group=new THREE.Group(),primary=new THREE.MeshStandardMaterial({color:profile.primaryMaterial,roughness:.58,metalness:.55}),glow=new THREE.MeshStandardMaterial({color:profile.emissiveColor||fallbackColor,emissive:profile.emissiveColor||fallbackColor,emissiveIntensity:profile.emissiveIntensity*.65,roughness:.35}),part=(geo,pos,mat=primary,rot=[0,0,0])=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.rotation.set(...rot);group.add(m);return m}
    part(new THREE.BoxGeometry(.18,.15,.72),[0,0,0]);part(new THREE.BoxGeometry(.14,.12,.48),[0,0,-.56]);part(new THREE.BoxGeometry(.13,.29,.17),[0,-.18,-.03],primary,[-.22,0,0]);part(new THREE.BoxGeometry(.15,.18,.35),[0,-.02,.48])
    if(profile.rarity==='rare'){part(new THREE.CylinderGeometry(.03,.03,.3,8),[-.045,.03,-.94],primary,[Math.PI/2,0,0]);part(new THREE.CylinderGeometry(.03,.03,.3,8),[.045,.03,-.94],primary,[Math.PI/2,0,0])}
    if(profile.rarity==='epic')part(new THREE.CylinderGeometry(.06,.045,.62,10),[0,.03,-.96],primary,[Math.PI/2,0,0])
    if(profile.rarity==='legendary')part(new THREE.TorusGeometry(.11,.025,8,16),[0,.03,-.08],glow,[Math.PI/2,0,0])
    if(profile.rarity==='mythic'){part(new THREE.TorusGeometry(.1,.016,8,18),[0,.03,-.84],glow,[Math.PI/2,0,0]);part(new THREE.TorusGeometry(.075,.014,8,18),[0,.03,-1.02],glow,[Math.PI/2,0,0]);part(new THREE.TetrahedronGeometry(.055),[.16,.14,-.42],glow)}
    const ring=part(new THREE.RingGeometry(.3,.33,profile.rarity==='mythic'?6:24),[0,-.24,0],glow,[-Math.PI/2,0,0]);ring.material.side=THREE.DoubleSide
    if(['legendary','mythic'].includes(profile.rarity)){const beam=part(new THREE.CylinderGeometry(.018,.06,1.15,8),[0,.5,0],glow);beam.material.transparent=true;beam.material.opacity=.32}
    group.rotation.set(0,.25,0);group.scale.setScalar(.72);return group
  }

  update(deltaTime) {
    this.age += deltaTime; this.life -= deltaTime; this.pickupDelay = Math.max(0, this.pickupDelay - deltaTime)
    this.mesh.rotation.y += deltaTime * (this.definition?.type==='weapon' ? .7 : 1.8); if(this.definition?.type!=='weapon')this.mesh.rotation.x += deltaTime * 0.45
    this.mesh.position.y = this.baseY + Math.sin(this.age * 2.4) * 0.09
    return this.life <= 0
  }

  get position() { return this.mesh.position }
  dispose() { this.mesh.removeFromParent();const geometries=new Set(),materials=new Set();this.mesh.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material)});geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose()) }
}

import * as THREE from 'three'
import { BOSS_PATTERNS } from './BossData.js'

const State=Object.freeze({SPAWN:'SPAWN',CHASE:'CHASE',TELEGRAPH:'TELEGRAPH',CHARGE:'CHARGE',RECOVERY:'RECOVERY',STUNNED:'STUNNED',DEAD:'DEAD'})

export class Boss{
  constructor(scene,navigation,player,data,callbacks={}){
    this.scene=scene;this.navigation=navigation;this.player=player;this.data=data;this.callbacks=callbacks
    this.type={id:data.id,name:data.name,goldMultiplier:10};this.stats={maxHealth:data.maxHealth,xpReward:500};this.health=data.maxHealth
    this.root=new THREE.Group();this.root.position.set(data.spawnPoint.x,data.spawnPoint.y,data.spawnPoint.z);this.root.scale.setScalar(data.size)
    this.meshes=[];this.materials=[];this.hitboxes=[];this.dead=false;this.deathNotified=false;this.phase=1;this.state=State.SPAWN;this.stateTime=1.15
    this.cooldowns=new Map();this.recent=[];this.current=null;this.lockedDirection=new THREE.Vector3();this.collisionRadius=1.05*data.size;this.coreDamage=0;this.flashTime=0;this.age=0
    this.buildModel();scene.add(this.root);this.callbacks.onHealth?.(this);this.callbacks.onSound?.('bossSpawn',this.root.position)
  }
  part(geometry,color,position,{parent=this.root,emissive=0,scale=[1,1,1]}={}){const material=new THREE.MeshStandardMaterial({color,roughness:.78,flatShading:true,emissive,emissiveIntensity:emissive?1.5:0});const mesh=new THREE.Mesh(geometry,material);mesh.position.copy(position);mesh.scale.set(...scale);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);this.meshes.push(mesh);this.materials.push(material);return mesh}
  buildModel(){
    const torso=this.part(new THREE.CapsuleGeometry(.62,.9,5,9),0x374438,new THREE.Vector3(0,1.45,0),{scale:[1.35,1,1]})
    const head=this.part(new THREE.SphereGeometry(.38,9,7),0x596153,new THREE.Vector3(0,2.52,.08),{scale:[1,.9,.9]})
    const core=this.part(new THREE.SphereGeometry(.31,10,7),0xff6b32,new THREE.Vector3(0,1.62,.58),{emissive:0xff3a16,scale:[1.15,1.2,.5]})
    ;[-1,1].forEach(side=>{const arm=this.part(new THREE.CapsuleGeometry(side>0?.28:.19,.95,4,8),0x4e594b,new THREE.Vector3(side*.83,1.45,.02),{scale:[side>0?1.35:1,1,side>0?1.35:1]});arm.rotation.z=side*(side>0?-.25:.16)})
    ;[-1,1].forEach(side=>this.part(new THREE.CapsuleGeometry(.22,.82,4,8),0x30382f,new THREE.Vector3(side*.34,.43,0)))
    torso.userData={enemy:this,hitTarget:this,hitZone:'body',surfaceType:'target'}
    head.userData={enemy:this,hitTarget:this,hitZone:'head',surfaceType:'target'}
    core.userData={enemy:this,hitTarget:this,hitZone:'core',surfaceType:'target'}
    this.hitboxes.push(torso,head,core);this.core=core
    this.telegraph=new THREE.Mesh(new THREE.RingGeometry(.82,1,40),new THREE.MeshBasicMaterial({color:0xff5933,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));this.telegraph.rotation.x=-Math.PI/2;this.telegraph.position.y=.035;this.root.add(this.telegraph)
  }
  takeDamage(damage,headshot=false){
    if(this.dead)return false
    const coreHit=this.core.userData.hitZone==='core'&&this.core===this.lastHitObject
    let dealt=damage*(headshot?.8:1);if(coreHit){dealt*=this.data.coreMultiplier;this.coreDamage+=dealt;this.callbacks.onWeakHit?.()}
    this.health=Math.max(0,this.health-dealt);this.flashTime=.09;this.callbacks.onHealth?.(this)
    if(coreHit&&this.coreDamage>=this.data.coreStaggerDamage){this.coreDamage=0;this.state=State.STUNNED;this.stateTime=this.phase===2?1.2:1.65;this.current=null}
    if(this.phase===1&&this.health<=this.data.maxHealth*.62){this.phase=2;this.state=State.STUNNED;this.stateTime=.9;this.core.material.color.setHex(0xff2525);this.callbacks.onPhase?.(2);this.callbacks.onSound?.('bossPhase',this.root.position)}
    if(this.health<=0){this.callbacks.onDefeated?.(this);this.dead=true;this.state=State.DEAD;this.stateTime=2.2;this.telegraph.material.opacity=0;this.callbacks.onHealth?.(this);this.callbacks.onSound?.('bossDeath',this.root.position);return true}
    return false
  }
  update(dt){
    this.age+=dt;this.flashTime=Math.max(0,this.flashTime-dt);this.materials.forEach(m=>{if(m!==this.core.material)m.emissive.setHex(this.flashTime>0?0x7a1710:0)})
    if(this.state===State.DEAD){this.stateTime-=dt;this.root.rotation.z=THREE.MathUtils.lerp(this.root.rotation.z,Math.PI/2,1-Math.exp(-2.4*dt));this.root.position.y=Math.max(-.4,this.root.position.y-dt*.12);if(this.stateTime<=0&&!this.deathNotified){this.deathNotified=true;this.callbacks.onDeath?.(this)}return}
    if(this.state===State.SPAWN||this.state===State.STUNNED||this.state===State.RECOVERY){this.stateTime-=dt;this.telegraph.material.opacity=0;if(this.stateTime<=0)this.state=State.CHASE;return}
    for(const[id,value]of this.cooldowns)this.cooldowns.set(id,Math.max(0,value-dt))
    const toPlayer=new THREE.Vector3(this.player.position.x-this.root.position.x,0,this.player.position.z-this.root.position.z),distance=toPlayer.length();if(distance>.01)this.root.rotation.y=Math.atan2(toPlayer.x,toPlayer.z)
    if(this.state===State.TELEGRAPH){this.updateTelegraph(dt,toPlayer,distance);return}
    if(this.state===State.CHARGE){this.updateCharge(dt);return}
    const pattern=this.choosePattern(distance);if(pattern){this.beginPattern(pattern,toPlayer);return}
    this.state=State.CHASE;if(distance>2.8){const speed=this.data.moveSpeed*(this.phase===2?1.38:1);this.root.position.copy(this.navigation.move(this.root.position,toPlayer.normalize(),speed*dt,this.collisionRadius));this.root.position.y=0}
  }
  choosePattern(distance){const pool=BOSS_PATTERNS.filter(p=>p.phases.includes(this.phase)&&distance>=p.min&&distance<=p.max&&(this.cooldowns.get(p.id)||0)<=0&&this.recent.at(-1)!==p.id);if(!pool.length)return null;let roll=Math.random()*pool.reduce((n,p)=>n+p.weight,0);return pool.find(p=>(roll-=p.weight)<=0)||pool[0]}
  beginPattern(pattern,toPlayer){this.current=pattern;this.state=State.TELEGRAPH;this.stateTime=pattern.telegraph*(this.phase===2?.82:1);this.lockedDirection.copy(toPlayer).normalize();this.telegraph.scale.setScalar(pattern.radius/this.data.size);this.telegraph.material.opacity=.68;this.callbacks.onSound?.(`boss${pattern.id[0].toUpperCase()+pattern.id.slice(1)}`,this.root.position)}
  updateTelegraph(dt,toPlayer,distance){this.stateTime-=dt;this.telegraph.material.opacity=.35+Math.abs(Math.sin(this.age*11))*.45;if(this.stateTime>0)return;this.telegraph.material.opacity=0;if(this.current.id==='charge'){this.state=State.CHARGE;this.stateTime=this.phase===2?1.05:.78;return}this.resolveAttack(distance);this.finishPattern()}
  resolveAttack(distance){const p=this.current;if(p.id==='roar'){if(distance<p.radius)this.callbacks.onSlow?.(2.3);this.callbacks.onSupport?.(this.phase);return}if(distance<=p.radius)this.callbacks.onAttack?.(p.id==='basic'?this.data.basicDamage:p.id==='slam'?this.data.slamDamage:this.data.shockwaveDamage,this.root.position);this.callbacks.onImpact?.(p.id,p.radius,this.root.position)}
  updateCharge(dt){this.stateTime-=dt;const old=this.root.position.clone();this.root.position.copy(this.navigation.move(this.root.position,this.lockedDirection,(this.phase===2?16:13)*dt,this.collisionRadius));const moved=this.root.position.distanceTo(old);const playerDistance=Math.hypot(this.player.position.x-this.root.position.x,this.player.position.z-this.root.position.z);if(playerDistance<1.75){this.callbacks.onAttack?.(this.data.chargeDamage,this.root.position);this.stateTime=0}if(moved<dt*2)this.stateTime=0;if(this.stateTime<=0)this.finishPattern()}
  finishPattern(){const p=this.current;if(p){this.cooldowns.set(p.id,p.cooldown*(this.phase===2?.78:1));this.recent.push(p.id);if(this.recent.length>2)this.recent.shift()}this.current=null;this.state=State.RECOVERY;this.stateTime=(p?.recovery||.8)*(this.phase===2?.8:1)}
  dispose(){this.root.removeFromParent();this.materials.forEach(m=>m.dispose());this.telegraph.geometry.dispose();this.telegraph.material.dispose();this.meshes.forEach(m=>m.geometry.dispose())}
}

import * as THREE from 'three'
import { Pistol } from './Pistol.js'
import { WeaponView } from './WeaponView.js'
import { HitScanSystem } from './HitScanSystem.js'
import { WeaponEffects } from './WeaponEffects.js'
import { Weapon } from './Weapon.js'
import { getSupplyWeapon } from './SupplyWeaponData.js'

export class WeaponManager {
  constructor({ camera, domElement, scene, raycastTargets, player, hud, settingsManager, savedState, audioManager, onCombatEvent, getTargetDamageMultiplier, getWeaponDamageMultiplier, getClassState, getPassiveValue, getSkillBuff }) {
    this.camera=camera; this.domElement=domElement; this.player=player; this.hud=hud; this.settingsManager=settingsManager;this.raycastTargets=raycastTargets
    const savedDefinition=getSupplyWeapon(savedState.currentWeaponId);this.weapon=savedDefinition?new Weapon(savedDefinition,savedState):new Pistol(savedState);this.currentItem=null; this.view=new WeaponView(camera); this.audio=audioManager
    this.hitScan=new HitScanSystem(scene,raycastTargets); this.effects=new WeaponEffects(scene,this.audio);this.view.setWeapon(this.weapon.stats,savedState);this.onCombatEvent=onCombatEvent;this.getTargetDamageMultiplier=getTargetDamageMultiplier;this.getWeaponDamageMultiplier=getWeaponDamageMultiplier;this.getClassState=getClassState;this.getPassiveValue=getPassiveValue;this.getSkillBuff=getSkillBuff
    this.enabled=false; this.aiming=false; this.sprintGrace=0;this.heldItem=null
    this.upgrades={damageLevel:0,criticalLevel:0};this.upgradeLevels={};this.criticalMultiplier=2;this.hitCounter=0;this.triggerHeld=false;this.stormGauge=0;this.stormRemaining=0
    this.currentSpread=this.calculateSpread(this.player.getMovementState())
    this.onMouseDown=(event)=>{event.preventDefault();event.stopPropagation();if(event.button===0){this.triggerHeld=true;this.tryFire()}if(event.button===2)this.handleAimPress()}
    this.onMouseUp=(event)=>{event.preventDefault();event.stopPropagation();if(event.button===0)this.triggerHeld=false;if(event.button===2&&this.settingsManager.get('controls','aimMode')==='hold')this.setAiming(false)}
    this.onContextMenu=(event)=>event.preventDefault()
    this.onKeyDown=(event)=>{if(event.code==='KeyR'&&!event.repeat)this.tryReload()}
    domElement.addEventListener('mousedown',this.onMouseDown);domElement.addEventListener('mouseup',this.onMouseUp)
    domElement.addEventListener('contextmenu',this.onContextMenu);document.addEventListener('keydown',this.onKeyDown);this.updateHud()
  }
  handleAimPress(){
    if(!this.enabled||this.weapon.isReloading)return
    const toggle=this.settingsManager.get('controls','aimMode')==='toggle'
    this.setAiming(toggle?!this.aiming:true)
  }
  setAiming(value){this.aiming=value&&this.enabled&&!this.weapon.isReloading;this.player.setAiming(this.aiming)}
  calculateSpread(state){
    const {baseSpreadDegrees,multipliers}=this.weapon.stats.accuracy
    let multiplier
    if(!state.isGrounded)multiplier=multipliers.airborne
    else if(state.isAiming&&state.isMoving)multiplier=multipliers.adsMoving
    else if(state.isAiming&&state.isCrouching)multiplier=multipliers.adsCrouching
    else if(state.isAiming)multiplier=multipliers.adsStanding
    else if(state.isCrouching)multiplier=multipliers.crouching
    else if(state.isSprinting)multiplier=multipliers.sprinting
    else if(state.isMoving)multiplier=multipliers.walking
    else multiplier=multipliers.standing
    return THREE.MathUtils.degToRad(baseSpreadDegrees*multiplier*(this.getSkillBuff?.('bullet_storm')?.75:1))
  }
  tryFire(){
    if(!this.enabled||this.heldItem||document.pointerLockElement!==this.domElement||this.weapon.isReloading)return
    if(this.weapon.fireCooldown>0)return
    if(this.weapon.ammoInMagazine<=0){this.audio.play('pistolDry');this.hud.pulseAmmo(true);return}
    const state=this.player.getMovementState()
    const ammoCost=Math.min(this.weapon.ammoInMagazine,this.weapon.stats.ammoCost||1),bulletStorm=this.getSkillBuff?.('bullet_storm');if(!bulletStorm||Math.random()>=.25)this.weapon.consumeShot(ammoCost);if(this.stormRemaining>0)this.weapon.fireCooldown*=.72;if(bulletStorm)this.weapon.fireCooldown*=.7;this.view.fire(state.isAiming);this.audio[this.weapon.stats.family==='AssaultRifle'?'playGenerated':'playWeaponSound'](this.weapon.stats.family==='AssaultRifle'?'arShot':'pistolShot',{cooldown:.035})
    let recoil=state.isCrouching?this.weapon.stats.recoil.crouchMultiplier:1;if(bulletStorm)recoil*=.7
    if(this.weapon.stats.family==='AssaultRifle')recoil*=Math.max(.45,1-(this.upgradeLevels.rifleRecoil||0)*.1)
    if(state.isMoving)recoil*=1.05;if(this.sprintGrace>0)recoil*=1.2;if(state.isAiming)recoil*=this.weapon.stats.recoil.adsMultiplier
    const shake=this.settingsManager.get('display','screenShake')/100
    this.player.addRecoil(this.weapon.stats.recoil.cameraPitch*recoil*shake,(Math.random()-.5)*this.weapon.stats.recoil.cameraYaw*recoil*shake)
    const masteryWeaponId=this.weapon.stats.id==='pistol'?'basic_pistol':this.weapon.stats.id
    const pistol=this.weapon.stats.id==='pistol'
    const lastRound=this.weapon.ammoInMagazine===0,lastRoundBonus=lastRound?(this.getPassiveValue?.('lastBullet')||0):0
    const damage=this.weapon.stats.damage*(1+lastRoundBonus)*(pistol?1+this.upgrades.damageLevel*.2:1)*(this.weapon.stats.family==='AssaultRifle'?1+(this.upgradeLevels.rifleFirepower||0)*.12:1)*(this.getWeaponDamageMultiplier?.(masteryWeaponId)||1)
    const shotCount=Math.min(12,this.weapon.stats.shotCount||1),results=[]
    for(let i=0;i<shotCount;i++)results.push(this.hitScan.fire(this.camera,this.weapon.stats.range,this.currentSpread*(this.weapon.stats.spreadScale||1),damage*(shotCount>1 ? .72 : 1),this.weapon.stats.headshotMultiplier,pistol?this.upgrades.criticalLevel*.07:0,this.criticalMultiplier,this.getTargetDamageMultiplier))
    const result=results.find(r=>r?.target)||results[0]
    if(result?.target)this.applyWeaponEffects(result,damage)
    const twinLevel=this.upgradeLevels.twinPulseMastery||0
    if(this.weapon.stats.effects?.includes('TwinPulse')&&Math.random()<Math.min(.8,this.weapon.stats.extraShotChance+twinLevel*.04)){const extra=this.hitScan.fire(this.camera,this.weapon.stats.range,this.currentSpread*Math.max(.35,.7-twinLevel*.05),damage*(this.weapon.stats.extraShotDamage+twinLevel*.06),this.weapon.stats.headshotMultiplier,0,1,this.getTargetDamageMultiplier);if(extra?.target)results.push(extra)}
    const targetResults=results.filter(r=>r?.target),weaponId=this.weapon.stats.id==='pistol'?'basic_pistol':this.weapon.stats.id;this.onCombatEvent?.({weaponId,fired:1,ammoUsed:ammoCost,hits:targetResults.length,damage:targetResults.reduce((n,r)=>n+r.damage,0),kills:targetResults.filter(r=>r.killed).length,headshots:targetResults.filter(r=>r.headshot).length,headshotKills:targetResults.filter(r=>r.headshot&&r.killed).length,bossDamage:targetResults.filter(r=>r.targetEntity?.type?.id==='brute').reduce((n,r)=>n+r.damage,0),targetEntity:result?.targetEntity,targetDamage:result?.damage||0})
    if(result?.target){this.audio.play(result.headshot?'headshot':'hitmarker');this.hud.showHitMarker(result.headshot,results.filter(r=>r?.target).reduce((n,r)=>n+r.damage,0),result.killed,result.critical)}
    else if(result?.surfaceType)this.audio.play(result.surfaceType==='metal'?'metalHit':'concreteHit')
    const muzzle=this.view.getMuzzleWorldPosition(),effectColor=this.view.getEffectColor();this.effects.emitSmoke(muzzle,effectColor);if(result?.point&&this.weapon.stats.rarity!=='common')this.effects.emitTracer(muzzle,result.point,effectColor);this.effects.emitCasing(this.view.getEjectionWorldPosition(),this.camera.quaternion)
    this.updateHud()
  }
  getLivingTargets(excluded=new Set()){return[...new Set(this.raycastTargets.map(m=>m.userData.hitTarget).filter(t=>t?.root&&!t.dead&&!excluded.has(t)))]}
  applyWeaponEffects(result,baseDamage){const effects=this.weapon.stats.effects||[],origin=result.targetEntity?.root?.position||result.point;if(!origin)return;this.hitCounter++
    if(effects.includes('HeadshotAmmoReturn')&&result.headshot&&result.killed&&Math.random()<.22)this.weapon.addReserveAmmo(3)
    const breachLevel=this.upgradeLevels.breachMastery||0,chainLevel=this.upgradeLevels.chainMastery||0,phantomLevel=this.upgradeLevels.phantomMastery||0
    if(effects.includes('Pierce')&&this.hitCounter%Math.max(3,(this.weapon.stats.pierceEvery||5)-Math.floor(breachLevel/2))===0){const direction=new THREE.Vector3();this.camera.getWorldDirection(direction);const candidates=this.getLivingTargets(new Set([result.targetEntity])).map(target=>{const offset=target.root.position.clone().sub(origin),forward=offset.dot(direction),side=offset.clone().addScaledVector(direction,-forward).length();return{target,forward,side}}).filter(x=>x.forward>0&&x.forward<18&&x.side<1.2).sort((a,b)=>a.forward-b.forward).slice(0,Math.max(0,(this.weapon.stats.maxPierce||2)-1+Math.floor(breachLevel/2)));candidates.forEach((x,i)=>x.target.takeDamage(Math.round(baseDamage*Math.pow(Math.min(.94,(this.weapon.stats.pierceFalloff||.8)+breachLevel*.025),i+1)),false))}
    if(effects.includes('KillExplosion')&&result.killed){const radius=this.weapon.stats.explosionRadius+chainLevel*.3;this.getLivingTargets(new Set([result.targetEntity])).forEach(target=>{const d=target.root.position.distanceTo(origin);if(d<=radius)target.takeDamage(Math.round(baseDamage*(this.weapon.stats.explosionDamage+chainLevel*.08)*(1-d/(radius*1.4))),false)})}
    if(effects.includes('PhantomRounds')&&this.hitCounter%Math.max(3,(this.weapon.stats.phantomEvery||4)-Math.floor(phantomLevel/3))===0){const targets=this.getLivingTargets(new Set([result.targetEntity])).filter(t=>t.root.position.distanceTo(origin)<9+phantomLevel*.5).sort((a,b)=>a.root.position.distanceToSquared(origin)-b.root.position.distanceToSquared(origin)).slice(0,2);targets.forEach(t=>t.takeDamage(Math.round(baseDamage*(this.weapon.stats.phantomDamage+phantomLevel*.08)),false))}
    if(effects.includes('StormGauge')){this.stormGauge=Math.min(this.weapon.stats.stormHits,this.stormGauge+1+phantomLevel*.1);if(this.stormGauge>=this.weapon.stats.stormHits){this.stormGauge=0;this.stormRemaining=this.weapon.stats.stormDuration+phantomLevel*.45}}
  }
  tryReload(){
    const tactical=this.getClassState?.();if(!this.enabled||!this.weapon.startReload())return
    if(this.getSkillBuff?.('bullet_storm'))this.weapon.reloadRemaining*=.65
    if(tactical?.classId==='tactical_operator'&&this.weapon.ammoInMagazine>0)this.weapon.reloadRemaining*=Math.max(.42,.7-(tactical.levels?.tactical_reload||0)*.05)
    this.setAiming(false);this.audio.play('pistolReload');this.hud.setReloading(true)
  }
  update(dt){
    if(!this.enabled)return
    if(this.weapon.stats.automatic&&this.triggerHeld)this.tryFire()
    if(this.stormRemaining>0)this.stormRemaining=Math.max(0,this.stormRemaining-dt);else this.stormGauge=Math.max(0,this.stormGauge-dt*1.25)
    const state=this.player.getMovementState();if(state.isSprinting)this.sprintGrace=.18;else this.sprintGrace=Math.max(0,this.sprintGrace-dt)
    const targetSpread=this.calculateSpread(state)
    const spreadLerp=1-Math.exp(-this.weapon.stats.accuracy.transitionSpeed*dt)
    this.currentSpread=THREE.MathUtils.lerp(this.currentSpread,targetSpread,spreadLerp)
    this.hud.setCrosshairSpread(this.currentSpread,state.isAiming,this.weapon.stats.accuracy.adsCrosshairScale)
    const progress=this.weapon.isReloading?1-this.weapon.reloadRemaining/this.weapon.getReloadTime():0
    const completed=this.weapon.update(dt)
    if(completed){if(this.weapon.stats.playSlideAfterReload)this.audio.play('pistolSlide');this.view.rackSlide();this.hud.setReloading(false);this.updateHud()}
    this.view.update(dt,state,this.weapon.isReloading,progress);this.hitScan.update(dt);this.effects.update(dt)
    const baseFov=this.settingsManager.get('display','fov');const targetFov=this.aiming?Math.max(55,baseFov*this.weapon.stats.adsFovMultiplier):baseFov
    this.camera.fov=THREE.MathUtils.lerp(this.camera.fov,targetFov,1-Math.exp(-12*dt));this.camera.updateProjectionMatrix()
  }
  applyUpgrades(levels){this.upgradeLevels={...levels};const pistol=this.weapon.stats.id==='pistol',rifle=this.weapon.stats.family==='AssaultRifle';this.upgrades.damageLevel=pistol?(levels.firepower||0):0;this.upgrades.criticalLevel=pistol?(levels.criticalTraining||0):0;this.weapon.applyUpgrades({fireRateLevel:pistol?(levels.rapidFire||0):0,magazineLevel:pistol?(levels.extendedMagazine||0):0,rifleMagazineLevel:rifle?(levels.rifleMagazine||0):0,reloadLevel:pistol?(levels.fastReload||0):0,rifleFireRateLevel:rifle?(levels.rifleRapidFire||0):0,rifleReloadLevel:rifle?(levels.rifleReload||0):0,maxReserveBonus:rifle?(levels.rifleAmmo||0)*20:0});this.updateHud()}
  setEventModifiers(modifiers={}){this.eventModifiers={...modifiers};this.weapon.applyUpgrades({eventFireRateMultiplier:modifiers.fireRateMultiplier||1,eventReloadMultiplier:modifiers.reloadMultiplier||1})}
  updateHud(){this.hud.updateWeapon({name:this.weapon.stats.name,currentAmmo:this.weapon.ammoInMagazine,reserveAmmo:this.weapon.reserveAmmo,magazineSize:this.weapon.getMagazineSize()})}
  equipWeapon(item){
    // 현재 구현된 무기는 기본 권총 하나입니다. 이후 무기 팩토리를 이 지점에 연결할 수 있습니다.
    if(this.currentItem){this.currentItem.extraData.currentAmmo=this.weapon.ammoInMagazine;this.currentItem.extraData.reserveAmmo=this.weapon.reserveAmmo}
    const weaponId=typeof item==='string'?item:item?.weaponData?.weaponId
    if(!weaponId)return
    const definition=getSupplyWeapon(weaponId)
    this.currentItem=typeof item==='object'?item:null
    const normalLevel=item?.extraData?.upgradeLevel||0,specialLevel=item?.extraData?.specialLevel||0
    this.weapon=definition?new Weapon({...definition,rarity:item?.rarity||definition.rarity,rarityVisualProfile:item?.rarity||definition.rarity,damage:definition.damage*(1+normalLevel*.1),maxReserve:(definition.maxReserve||120)+normalLevel*10,extraShotChance:Math.min(.65,(definition.extraShotChance||0)+specialLevel*.06),extraShotDamage:(definition.extraShotDamage||.5)+specialLevel*.05,pierceEvery:Math.max(3,(definition.pierceEvery||5)-Math.floor(specialLevel/2)),maxPierce:(definition.maxPierce||3)+Math.floor(specialLevel/2),explosionRadius:(definition.explosionRadius||4.2)+specialLevel*.35,explosionDamage:(definition.explosionDamage||.65)+specialLevel*.08,phantomDamage:(definition.phantomDamage||.42)+specialLevel*.06,stormDuration:(definition.stormDuration||4.5)+specialLevel*.4},item?.extraData||{}):new Pistol({damageMultiplier:1+normalLevel*.1})
    this.view.setWeapon(this.weapon.stats,item?.extraData||{})
    this.applyUpgrades(this.upgradeLevels);this.setEventModifiers(this.eventModifiers);this.updateHud()
  }
  craftAmmo(amount){const added=this.weapon.addReserveAmmo(amount);this.updateHud();return added}
  setHeldItem(item){const weaponSelected=item?.type==='weapon';this.heldItem=weaponSelected?null:(item||{type:'unarmed'});this.view.setVisible(weaponSelected);this.hud.setWeaponVisible(weaponSelected);if(!weaponSelected)this.setAiming(false)}
  setEnabled(enabled){this.enabled=enabled;if(!enabled){this.triggerHeld=false;this.setAiming(false)}}
  getSaveState(){if(this.currentItem){this.currentItem.extraData.currentAmmo=this.weapon.ammoInMagazine;this.currentItem.extraData.reserveAmmo=this.weapon.reserveAmmo}return this.weapon.getSaveState()}
  dispose(){
    this.domElement.removeEventListener('mousedown',this.onMouseDown);this.domElement.removeEventListener('mouseup',this.onMouseUp)
    this.domElement.removeEventListener('contextmenu',this.onContextMenu);document.removeEventListener('keydown',this.onKeyDown)
    this.hitScan.dispose();this.effects.dispose();this.view.dispose()
  }
}

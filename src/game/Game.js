import * as THREE from 'three'
import { PlayerController } from '../player/PlayerController.js'
import { CollisionSystem } from './CollisionSystem.js'
import { TestMap } from './TestMap.js'
import { Hud } from '../ui/Hud.js'
import { PauseMenu } from '../ui/PauseMenu.js'
import { WeaponManager } from '../weapons/WeaponManager.js'
import { FootstepController } from '../audio/FootstepController.js'
import { PointerLockInputGuard } from '../input/PointerLockInputGuard.js'
import { EnemyManager } from '../enemies/EnemyManager.js'
import { XPManager } from '../xp/XPManager.js'
import { PlayerLevel } from '../player/PlayerLevel.js'
import { LevelUpScreen } from '../ui/LevelUpScreen.js'
import { InventoryManager } from '../inventory/InventoryManager.js'
import { LootManager } from '../loot/LootManager.js'
import { InventoryUI } from '../ui/InventoryUI.js'
import { HotbarUI } from '../ui/HotbarUI.js'
import { PickupPrompt } from '../ui/PickupPrompt.js'
import { UpgradeManager } from '../upgrades/UpgradeManager.js'
import { getUpgrade } from '../upgrades/UpgradeDatabase.js'
import { CurrencyManager } from '../player/CurrencyManager.js'
import { GoldManager, GOLD_DROP_SETTINGS } from '../loot/GoldManager.js'
import { WaveManager } from '../waves/WaveManager.js'
import { WaveUI } from '../ui/WaveUI.js'
import { SafeZoneManager } from '../safezone/SafeZoneManager.js'
import { ShopUI } from '../ui/ShopUI.js'
import { COMBAT_FEEDBACK } from '../combat/CombatFeedbackConfig.js'
import { SupplyManager } from '../supply/SupplyManager.js'
import { WorkbenchUI } from '../ui/WorkbenchUI.js'
import { WORKBENCH_RECIPES, RARITY_DATA } from '../supply/SupplyData.js'
import { getSupplyWeapon } from '../weapons/SupplyWeaponData.js'
import { BossManager } from '../boss/BossManager.js'
import { BossUI } from '../ui/BossUI.js'
import { HeldItemView } from '../items/HeldItemView.js'
import { ThrowableManager } from '../items/ThrowableManager.js'
import { UseHint } from '../ui/UseHint.js'
import { RunTracker } from '../run/RunTracker.js'
import { RunResultScreen } from '../ui/RunResultScreen.js'
import { EnvironmentHazardManager } from '../environment/EnvironmentHazardManager.js'
import { WaveEventManager } from '../waves/WaveEventManager.js'
import { WaveEventUI } from '../ui/WaveEventUI.js'
import { getWaveData } from '../waves/WaveData.js'
import { SkillInventoryManager } from '../skills/SkillInventoryManager.js'
import { SkillEffectManager } from '../skills/SkillEffectManager.js'
import { getSkillData,classSkillAllowed,SKILL_DATA,skillCandidatesForClass } from '../skills/SkillData.js'
import { ClassManager } from '../classes/ClassManager.js'
import { CLASS_IDS,CLASS_DEFINITIONS } from '../classes/ClassData.js'
import { ClassNPCManager } from '../classes/ClassNPCManager.js'
import { SwordCombatManager } from '../classes/SwordCombatManager.js'
import { ClassSelectionUI } from '../ui/ClassSelectionUI.js'
import { RangerCombatManager } from '../classes/RangerCombatManager.js'
import { EngineerCombatManager } from '../classes/EngineerCombatManager.js'

export class Game {
  constructor(container, { settingsManager, saveManager, audioManager, collectionManager, masteryManager, mapProgressManager, mapData, saveData, onPause, onResume, onSettings, onCollection, onRestart, onExit }) {
    this.container = container
    this.settingsManager = settingsManager
    this.saveManager = saveManager
    this.audioManager = audioManager
    this.collectionManager = collectionManager
    this.masteryManager = masteryManager
    this.mapProgressManager=mapProgressManager
    this.mapData=mapData||{mapId:saveData.mapId||'map_01',displayName:'감염된 전초기지',totalWaves:20}
    this.onPause = onPause
    this.onResume = onResume
    this.onSettings = onSettings
    this.onCollection = onCollection
    this.onRestart = onRestart
    this.onExit = onExit
    this.disposed = false
    this.animationId = null
    this.lastFrameTime = 0
    this.playStartedAt = performance.now()
    this.previousPlayTime = saveData.playTime || 0
    this.hasLockedOnce = false
    this.isLevelUp = false
    this.isGameOver = false
    this.isRunEnded = false
    this.isInventoryOpen = false
    this.isVictory = false
    this.isSafeZone = false
    this.isShopOpen = false
    this.isWorkbenchOpen = false
    this.restoreSafeZone = Boolean(saveData.safeZoneActive)
    this.stageTransitionTimer = null
    this.pendingLevelUps = 0
    this.lowHealthPulseTimer = 0
    this.bossSlowTimer = 0
    this.upgradeManager = new UpgradeManager(saveData)
    this.playerStats = { health: saveData.playerHealth, maxHealth: 100 }
    this.damageReduction = 0; this.killHealing = 0; this.xpMultiplier = 1
    this.goldPickupRadius = GOLD_DROP_SETTINGS.pickupRadius; this.goldMagnetSpeed = GOLD_DROP_SETTINGS.magnetSpeed
    this.runTracker = new RunTracker(saveData)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x101716)
    this.scene.fog = new THREE.Fog(0x101716, 28, 78)
    this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 150)
    this.scene.add(this.camera)
    this.renderer = new THREE.WebGLRenderer({ antialias: settingsManager.get('display', 'antialiasing') })
    this.renderer.setSize(innerWidth, innerHeight)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.className = 'game-canvas'
    this.renderer.domElement.tabIndex = 0
    container.append(this.renderer.domElement)
    this.inputGuard = new PointerLockInputGuard(this.renderer.domElement)

    this.map = new TestMap(this.scene)
    this.collision = new CollisionSystem(this.map.colliders)
    this.controller = new PlayerController(this.camera, this.renderer.domElement, this.collision)
    this.controller.restore(saveData.playerPosition, saveData.playerRotation)
    this.footsteps = new FootstepController(this.controller, this.map, audioManager)
    this.hud = new Hud(container)
    this.hud.updateStats(this.playerStats)
    this.classManager=new ClassManager(saveData,globalThis.localStorage,state=>this.hud.updateClass({classId:state.currentClassId,gauge:state.classAbilityStates.gauge,focusRemaining:state.classAbilityStates.focusRemaining}))
    this.skillInventory=new SkillInventoryManager(saveData,state=>this.hud.updateSkill(state))
    this.currencyManager = new CurrencyManager(saveData, (gold, delta) => {
      this.hud.updateGold(gold, delta); this.inventoryManager?.emitChange(); this.runTracker.recordGold(delta)
    })
    this.hud.updateGold(this.currencyManager.getGold())
    this.hotbarUI = new HotbarUI(container)
    this.pickupPrompt = new PickupPrompt(container)
    this.useHint = new UseHint(container)
    this.inventoryManager = new InventoryManager(saveData, {
      onChange: (state) => { this.applyInventoryPassives(state);this.hotbarUI.render(state); this.inventoryUI?.render(state) },
      onEquip: (weaponId) => this.weaponManager?.equipWeapon(weaponId),
      onSelect: (item) => this.handleHeldItemSelection(item),
      onUse: (item) => this.useItem(item),
      addCurrency: (amount) => this.currencyManager.addGold(amount),
      getCurrency: () => this.currencyManager.getGold(),
      onItemAcquired: (definition, count) => { this.recordCollectionDiscovery(definition.id, definition.name); this.runTracker.recordItem(definition, count);if(definition.weaponData?.family==='MeleeSword')this.swordCombat?.setSword(definition.id) },
      onWeaponAcquired: (definition) => { const family=definition.weaponData?.family;if(family)this.upgradeManager.unlockFeature(family) },
    })
    const grenadeIds=new Set(['frag_grenade','shrapnel_grenade','shock_grenade','gravity_grenade'])
    this.skillInventory.slots.forEach((slot,index)=>{if(!grenadeIds.has(slot?.skillId))return;const remaining=this.inventoryManager.addItem(slot.skillId,slot.currentStack);this.skillInventory.slots[index]=remaining>0?{...slot,currentStack:remaining}:null})
    this.skillInventory.emit()
    ;[...this.inventoryManager.hotbar, ...this.inventoryManager.inventory].forEach((slot) => {
      if (slot.item) this.collectionManager?.record(slot.item.id, { increment: false, upgrade: Math.max(slot.item.extraData?.upgradeLevel || 0, slot.item.extraData?.specialLevel || 0) })
    })
    for(const slot of [...this.inventoryManager.hotbar,...this.inventoryManager.inventory]){const family=slot.item?.weaponData?.family;if(family)this.upgradeManager.unlockFeature(family)}
    this.hotbarUI.render(this.inventoryManager.getViewState())
    this.lootManager = new LootManager(this.scene, this.controller, this.inventoryManager, {
      onPrompt: (text) => this.pickupPrompt.setPrompt(text),
      onMessage: (text) => this.pickupPrompt.showMessage(text),
      getClassId:()=>this.classManager.currentClassId,
      getPartsDropMultiplier:()=>1+this.getPassiveValue('partsBonus'),
    })
    this.goldManager = new GoldManager(this.scene, this.controller, this.currencyManager, () => ({ goldPickupRadius: this.goldPickupRadius, goldMagnetSpeed: this.goldMagnetSpeed }))
    this.inventoryUI = new InventoryUI(container, this.inventoryManager, {
      onClose: () => this.closeInventory(),
      onDrop: (item) => this.lootManager.dropInFront(item, this.camera),
      onMessage: (text) => this.pickupPrompt.showMessage(text),
    })
    this.playerLevel = new PlayerLevel(
      saveData,
      (levelState) => this.hud.updateLevel(levelState),
      (levels) => this.handleLevelUp(levels),
    )
    this.hud.updateLevel(this.playerLevel.getState())
    this.xpManager = new XPManager(this.scene, this.controller, (amount) => { const gained=amount*this.xpMultiplier;this.runTracker.recordXP(gained);this.playerLevel.addXP(gained) })
    this.enemyManager = new EnemyManager({
      scene: this.scene, colliders: this.map.colliders, raycastTargets: this.map.raycastTargets,
      player: this.controller, savedStats: saveData,
      onPlayerDamage: (damage, source, attack) => this.damagePlayer(damage, source, attack),
      onEnemyHit: (enemy, headshot) => this.audioManager.playGenerated('enemyHit', { volume: headshot ? 1.35 : enemy.type.id === 'tank' ? .75 : 1, cooldown: .035 }),
      onEnemyDeath: (position, xp, headshot, enemyType) => {
        this.runTracker.recordEnemyKill(enemyType?.id||'normal',headshot)
        if(this.classManager.currentClassId===CLASS_IDS.ENGINEER)this.classManager.addPower(enemyType?.id==='elite'?12:enemyType?.id==='normal'?4:7)
        this.recordCollectionDiscovery(enemyType?.id, enemyType?.name, { kill: true })
        this.handleMasteryRewards(this.masteryManager?.addProgress('enemies',enemyType?.id,1,{headshotKills:headshot?1:0})||[])
        const enemyXpBonus=this.masteryManager?.getRewardValue('enemyXp',enemyType?.id)||0
        const enemyGoldBonus=this.masteryManager?.getRewardValue('enemyGold',enemyType?.id)||0
        this.xpManager.spawn(position, xp*(1+enemyXpBonus))
        const eventMods=this.waveEventManager?.modifiers||{}
        if(enemyType?.huntedTarget&&this.waveEventManager?.active?.eventId==='hunted_target')this.waveEventManager.completeObjective()
        this.lootManager.dropZombieLoot(position, enemyType,eventMods)
        const goldMultiplier = enemyType?.goldMultiplier || 1
        const eliteMultiplier=enemyType?.id==='elite'?(eventMods.eliteGoldMultiplier||1):1
        this.goldManager.spawn(position, GOLD_DROP_SETTINGS.normal.map((value) => Math.max(1, Math.round(value * goldMultiplier*(1+enemyGoldBonus)*(eventMods.goldMultiplier||1)*eliteMultiplier))))
        this.healOnKill()
      },
    })
    this.waveUI = new WaveUI(container,this.mapData.displayName)
    this.waveEventUI = new WaveEventUI(container)
    this.waveEventManager = new WaveEventManager({onStart:(event,wave)=>{this.waveEventUI.show(event);this.recordCollectionDiscovery(`event:${event.eventId}`,event.displayName,{increment:false});this.applyWaveEventModifiers(event.modifiers);if(event.modifiers.spawnHuntedTarget)setTimeout(()=>{if(this.disposed||this.waveEventManager.active?.eventId!==event.eventId)return;const position=this.enemyManager.findSpawnPosition(22);if(position){this.enemyManager.spawn(position,'enhanced',{eliteAbility:'frenzied',huntedTarget:true});this.pickupPrompt.showMessage('HUNTED TARGET · 표식 엘리트 출현')}},900);this.pickupPrompt.showMessage(`WAVE EVENT · ${event.displayName}`)},onEnd:()=>{this.waveEventUI.hide();this.applyWaveEventModifiers({})},onReward:(reward,event)=>{if(reward.gold)this.currencyManager.addGold(reward.gold);if(reward.parts)this.inventoryManager.addItem('weapon_parts',reward.parts);if(reward.supply)this.supplyManager?.debugForce(this.waveManager.currentIndex+1,this.waveEventManager.getSupplyModifiers());this.pickupPrompt.showMessage(`${event.displayName} 완료 보상`)}})
    this.bossUI = new BossUI(container)
    this.runResultScreen = new RunResultScreen(container,{onRestart:()=>this.onRestart?.(),onCollection:()=>this.onCollection?.({newIds:this.runTracker.stats.collections.map(x=>x.id),fromResult:true}),onMenu:()=>this.onExit?.()})
    this.shopUI = new ShopUI(container, { onClose: () => this.closeShop(), onAction: (action, payload) => this.handleShopAction(action, payload) })
    this.safeZoneManager = new SafeZoneManager(this.scene, this.controller, {
      onPrompt: (text) => this.pickupPrompt.setPrompt(text),
      onInteract: (npc) => this.openShop(npc.data),
    })
    this.waveManager = new WaveManager(this.enemyManager, saveData, {
      onCountdown: (value,label) => this.waveUI.showCountdown(value,label),
      onAnnounce: (wave,isBoss,isFinal) => { this.runTracker.reachWave(wave);this.classManager.recordWave(wave);if(!isBoss)setTimeout(()=>this.trySpawnClassNPC(),300);this.environmentManager?.setWave(wave);this.mapProgressManager?.recordWave(this.mapData.mapId,wave,this.runTracker.stats.totalKills);this.waveEventManager.startWave(wave,{isBoss,features:wave>=11?['toxic']:[]});this.waveUI.announce(wave,isBoss,isFinal) },
      onBossWaveStart: (data) => this.startBossWave(data),
      onStageComplete: (stage) => this.handleStageComplete(stage),
      onPreparation: (data) => this.handlePreparation(data),
      onRestArea: (data) => this.handleRestArea(data),
      onNewEnemies: (ids,wave) => this.handleNewEnemyWave(ids,wave),
      onWaveEnd: () => this.waveEventManager.endWave(true),
      getEventModifiers: () => this.waveEventManager.modifiers,
    })
    this.bossManager = new BossManager({scene:this.scene,navigation:this.enemyManager.navigation,player:this.controller,raycastTargets:this.map.raycastTargets,callbacks:{
      onEncounter:(boss)=>{this.runTracker.startBoss();this.bossUI.show(boss);this.recordCollectionDiscovery(boss.data.id,boss.data.name,{complete:false,increment:false});this.pickupPrompt.showMessage(`${boss.data.name} · 처치해야 다음 구역으로 이동합니다`)},
      onHealth:(boss)=>this.bossUI.update(boss),onWeakHit:()=>{this.runTracker.stats.bossWeakHits++;this.bossUI.weakHit()},onDefeated:()=>this.runTracker.finishBossFight(),
      onPhase:(phase)=>this.pickupPrompt.showMessage(`${this.bossManager?.boss?.data?.name||'BOSS'} · PHASE ${phase}`),
      onAttack:(damage,source,attack)=>this.damagePlayer(damage,source,attack),onSlow:(duration)=>this.applyBossSlow(duration),
      onSupport:(phase)=>this.waveManager?.summonBossSupport(phase),onImpact:()=>this.cameraShake(.025),
      onProjectileBurst:(origin,phase)=>this.fireBossSporeBurst(origin,phase),onHazard:(origin,radius,damage)=>this.triggerBossHazard(origin,radius,damage),
      onSound:(id,position)=>this.audioManager.playGenerated(id,{volume:1.2,position,listenerPosition:this.controller.position}),
      onDeath:(boss)=>this.handleBossDeath(boss),
    }})
    this.environmentManager=new EnvironmentHazardManager({scene:this.scene,raycastTargets:this.map.raycastTargets,enemyManager:this.enemyManager,bossManager:this.bossManager,player:this.controller,onPlayerDamage:(damage,source)=>this.damagePlayer(damage,source),onDiscover:(hazard)=>this.recordCollectionDiscovery(`hazard:${hazard.id}`,hazard.name,{increment:false}),onKill:(hazardId)=>{const stats=this.runTracker.stats;stats.environmentKills=(stats.environmentKills||0)+1;stats.environmentKillsByType=stats.environmentKillsByType||{};stats.environmentKillsByType[hazardId]=(stats.environmentKillsByType[hazardId]||0)+1}})
    this.environmentManager.setWave(this.waveManager.currentIndex+1)
    this.weaponManager = new WeaponManager({
      camera: this.camera, domElement: this.renderer.domElement, scene: this.scene,
      raycastTargets: this.map.raycastTargets, player: this.controller, hud: this.hud,
      settingsManager, savedState: saveData,
      audioManager,
      onCombatEvent: (event) => { this.runTracker.recordWeapon(event);this.recordWeaponMastery(event);this.handleClassCombatEvent(event);this.skillEffects?.recordDamage(event.targetEntity,event.targetDamage) },
      getTargetDamageMultiplier: (target) => (1+(this.masteryManager?.getRewardValue('enemyDamage',target?.type?.id)||0))*(this.skillEffects?.hasBuff('tactical_scan')?1.15:1),
      getWeaponDamageMultiplier: (weaponId) => (1+(this.masteryManager?.getRewardValue('weaponDamage',weaponId)||0))*(this.classManager.currentClassId===CLASS_IDS.TACTICAL_OPERATOR&&this.classManager.ability.focusRemaining>0?1.18+(this.upgradeManager.getLevel('weakpoint_analysis')*.03):1),
      getClassState:()=>({classId:this.classManager.currentClassId,levels:this.upgradeManager.levels}),
      getPassiveValue:(effect)=>this.getPassiveValue(effect),
      getSkillBuff:(id)=>this.skillEffects?.hasBuff(id),
    })
    this.swordCombat=new SwordCombatManager({camera:this.camera,player:this.controller,domElement:this.renderer.domElement,scene:this.scene,collision:this.collision,getTargets:()=>[...this.enemyManager.enemies,...(this.bossManager.active?[this.bossManager.boss]:[])].filter(x=>!x.dead),getLevels:()=>this.upgradeManager.levels,onDamage:(damage,killed,kind,target,critical=false)=>{this.runTracker.stats.totalDamage+=damage;this.skillEffects?.recordDamage(target,damage,{sword:true});this.hud.showHitMarker(false,damage,killed,critical);this.audioManager.playGenerated(kind==='combo3'||kind==='ultimate'?'playerHeavyHit':'hitmarker',{cooldown:.04});const stat=kind==='ultimate'?'ultimateKills':kind==='dash'?'dashKills':kind==='wave'?'waveKills':'swordKills';this.classManager.record(stat,killed?1:0);if(killed&&kind!=='ultimate')this.swordCombat.addEnergy(target?.type?.id==='normal'?5:10)},onGauge:g=>{this.classManager.ability.gauge=g},onParry:()=>this.classManager.record('parrySuccess',1),onMessage:t=>this.pickupPrompt.showMessage(t)})
    this.rangerCombat=new RangerCombatManager({camera:this.camera,domElement:this.renderer.domElement,scene:this.scene,collision:this.collision,getTargets:()=>[...this.enemyManager.enemies,...(this.bossManager.active?[this.bossManager.boss]:[])].filter(x=>!x.dead),getLevels:()=>this.upgradeManager.levels,getSkillBuff:id=>this.skillEffects?.hasBuff(id),onDamage:(damage,killed,headshot,special)=>{this.runTracker.stats.totalDamage+=damage;this.classManager.record(headshot?'headshots':special?'specialArrowKills':'bowKills',killed?1:0)},onGauge:n=>this.classManager.addGauge(n),onMessage:t=>this.pickupPrompt.showMessage(t)})
    this.engineerCombat=new EngineerCombatManager({scene:this.scene,camera:this.camera,collision:this.collision,getTargets:()=>[...this.enemyManager.enemies,...(this.bossManager.active?[this.bossManager.boss]:[])].filter(x=>!x.dead),getLevels:()=>this.upgradeManager.levels,spendPower:n=>this.classManager.spendPower(n),addPower:n=>this.classManager.addPower(n),getSkillBuff:id=>this.skillEffects?.hasBuff(id),onDamage:(kind,damage,killed)=>{this.runTracker.stats.totalDamage+=damage;if(killed)this.classManager.record(`${kind}Kills`)},onMessage:t=>this.pickupPrompt.showMessage(t)})
    this.classNPC=new ClassNPCManager({scene:this.scene,player:this.controller,collision:this.collision,container,onPrompt:t=>this.hud.setClassObjective(t||(this.classManager.classEventUnlocked?'전직 NPC를 찾으십시오.':'')),onInteract:()=>this.openClassSelection()})
    this.classSelectionUI=new ClassSelectionUI(container,{onClose:()=>this.closeClassSelection(),onConfirm:id=>this.selectClass(id)})
    this.heldItemView = new HeldItemView(this.camera)
    this.skillEffects=new SkillEffectManager({scene:this.scene,camera:this.camera,player:this.controller,collision:this.collision,enemyManager:this.enemyManager,bossManager:this.bossManager,onDamage:(id,damage,killed,target)=>{this.runTracker.recordSkillDamage(id,damage,killed);if(target===this.bossManager?.boss)this.runTracker.stats.bossDamage+=damage},onMessage:text=>this.pickupPrompt.showMessage(text),spendPower:n=>this.classManager.currentClassId===CLASS_IDS.ENGINEER&&this.classManager.spendPower(n),addGauge:n=>{if(this.classManager.currentClassId===CLASS_IDS.SWORD_MASTER)this.swordCombat.addEnergy(n)},healPlayer:(percent,cap,already)=>{const max=this.playerStats.maxHealth,limit=max*cap,amount=Math.min(max*percent,Math.max(0,limit-already),Math.max(0,max-this.playerStats.health));this.playerStats.health+=amount;this.hud.updateStats(this.playerStats);return amount},aimTarget:(range)=>{const origin=this.camera.getWorldPosition(new THREE.Vector3()),dir=new THREE.Vector3();this.camera.getWorldDirection(dir);return[...this.enemyManager.enemies,...(this.bossManager.active?[this.bossManager.boss]:[])].filter(t=>!t.dead).map(t=>{const off=t.root.position.clone().sub(origin),forward=off.dot(dir),side=off.clone().addScaledVector(dir,-forward).length();return{t,forward,side}}).filter(x=>x.forward>0&&x.forward<=range&&x.side<1.5).sort((a,b)=>a.side-b.side)[0]?.t||null},requestSupply:(position)=>!this.bossManager.active&&this.supplyManager?.debugForce(this.waveManager.currentIndex+1,{categoryWeights:{weapon:20,skill:40,passive:10}})})
    this.throwableManager = new ThrowableManager(this.scene,this.camera,(skill,item,position)=>this.skillEffects.activate(skill,position),this.collision)
    this.workbenchUI = new WorkbenchUI(container, this.inventoryManager, { onClose: () => this.closeWorkbench(), onUpgrade: (uid,mode) => this.upgradeAtWorkbench(uid,mode), onCraft: () => this.craftAmmo(), onFuse: (uid) => this.fuseAtWorkbench(uid), onDismantle: (uid) => this.dismantleAtWorkbench(uid),skillInventory:this.skillInventory,onSkillUpgrade:id=>this.upgradeSkillAtWorkbench(id),getClassId:()=>this.classManager.currentClassId })
    this.supplyManager = new SupplyManager(this.scene, this.controller, this.inventoryManager, { onPrompt: (text) => this.pickupPrompt.setPrompt(text), onMessage: (text) => this.pickupPrompt.showMessage(text), onWorkbench: () => this.openWorkbench(), onSupply: (definition) => this.runTracker.recordSupply(definition),onSkillPickup:(id,count)=>this.acquireSkill(id,count),getClassId:()=>this.classManager.currentClassId })
    this.applyUpgradeState(false)
    this.applyClassState()
    this.inventoryManager.selectHotbar(this.inventoryManager.selectedHotbarIndex)
    this.pauseMenu = new PauseMenu(container, {
      continue: () => this.requestPointerLock(),
      save: () => this.manualSave(),
      settings: () => this.onSettings(),
      collection: () => { this.pauseMenu.hide(); this.onCollection?.() },
      'save-exit': () => { this.manualSave(); this.onExit() },
      'exit-without-save': () => this.onExit(),
    })
    this.levelUpScreen = new LevelUpScreen(container, (id) => this.selectUpgrade(id))
    this.clock = new THREE.Clock()
    this.fpsFrames = 0
    this.fpsElapsed = 0
    this.applySettings(settingsManager.getAll())
    this.unsubscribeSettings = settingsManager.subscribe(({ settings }) => this.applySettings(settings))

    this.onResize = () => this.resize()
    this.onPointerLockChange = () => this.handlePointerLockChange()
    this.onCanvasClick = () => { this.audioManager.unlock(); this.requestPointerLock() }
    this.onGameKeyDown = (event) => this.handleGameKeyDown(event)
    this.onGameWheel = (event) => this.handleGameWheel(event)
    window.addEventListener('resize', this.onResize)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    this.renderer.domElement.addEventListener('click', this.onCanvasClick)
    document.addEventListener('keydown', this.onGameKeyDown)
    document.addEventListener('wheel', this.onGameWheel, { passive: false })
  }

  start() {
    this.saveManager.setSnapshotProvider(() => this.getSaveSnapshot())
    this.waveManager.start()
    this.clock.start()
    const animate = (time = 0) => {
      if (this.disposed) return
      this.animationId = requestAnimationFrame(animate)
      const fpsSetting = this.settingsManager.get('display', 'maxFps')
      const interval = fpsSetting === 'unlimited' ? 0 : 1000 / Number(fpsSetting)
      if (time - this.lastFrameTime < interval) return
      this.lastFrameTime = time - ((time - this.lastFrameTime) % Math.max(interval, 1))

      const delta = Math.min(this.clock.getDelta(), 0.05)
      const shadowlessActive=Boolean(this.skillEffects?.hasBuff('shadowless_stance'));if(shadowlessActive!==Boolean(this.shadowlessActive)){this.shadowlessActive=shadowlessActive;this.applyUpgradeState(false)}
      if(this.bossSlowTimer>0){this.bossSlowTimer=Math.max(0,this.bossSlowTimer-delta);if(this.bossSlowTimer===0)this.applyUpgradeState(false)}
      this.controller.update(delta)
      this.footsteps.update(delta)
      this.weaponManager.update(delta)
      this.swordCombat.update(delta)
      this.swordCombat.applyForwardSwing()
      this.rangerCombat.update(delta)
      this.engineerCombat.update(delta)
      this.runTracker.tick(delta,this.weaponManager.weapon.stats.id==='pistol'?'basic_pistol':this.weaponManager.weapon.stats.id,this.controller.enabled&&!this.isSafeZone&&!this.isRunEnded)
      this.heldItemView.update(delta,this.controller.getMovementState())
      if (this.controller.enabled && !this.isLevelUp && !this.isGameOver) {
        this.map.update(delta)
        if (this.isSafeZone) this.safeZoneManager.update(delta)
        else {
          this.enemyManager.update(delta)
          this.bossManager.update(delta)
          this.environmentManager.update(delta)
          this.throwableManager.update(delta)
          this.skillInventory.update(delta)
          this.skillEffects.update(delta)
          this.classManager.update(delta)
          this.classNPC.update(this.camera)
          this.hud.updateClass({classId:this.classManager.currentClassId,gauge:this.classManager.currentClassId===CLASS_IDS.SWORD_MASTER?this.swordCombat.energy:this.classManager.currentClassId===CLASS_IDS.ENGINEER?this.classManager.ability.power:this.classManager.ability.gauge,focusRemaining:this.classManager.ability.focusRemaining,...this.swordCombat.getState(),ranger:this.rangerCombat.getState(),engineer:this.engineerCombat.getState()})
          this.xpManager.update(delta)
          this.lootManager.update(delta)
          this.goldManager.update(delta)
          this.waveManager.update(delta)
          const wave=this.waveManager.currentIndex+1,isBoss=getWaveData(wave).isBossWave
          {const mods=this.waveEventManager.getSupplyModifiers();if(this.classManager.currentClassId===CLASS_IDS.SWORD_MASTER){mods.categoryWeights={weapon:45,skill:35,passive:20};mods.swordOnly=true}else if(this.classManager.currentClassId===CLASS_IDS.RANGER)mods.categoryWeights={weapon:0,skill:60,passive:40};this.supplyManager.update(delta,wave,!isBoss,mods)}
        }
        this.updateLowHealthFeedback(delta)
      }
      this.updateFps(delta)
      this.renderer.render(this.scene, this.camera)
    }
    animate()
    if(import.meta.env.DEV){globalThis.rpsDev={jumpWave:(wave)=>this.waveManager.debugJumpToWave(wave),clearEnemies:()=>this.enemyManager.clearAllEnemies(),invincible:(enabled=true)=>{this.devInvincible=enabled},giveItem:(id,count=1)=>this.inventoryManager.addItem(id,count),bossHealth:(ratio=.05)=>{if(this.bossManager.boss)this.bossManager.boss.health=this.bossManager.boss.maxHealth*Math.max(0,Math.min(1,ratio))},forceSupply:()=>this.supplyManager.debugForce(this.waveManager.currentIndex+1,this.waveEventManager.getSupplyModifiers()),supplyChance100:()=>{this.supplyManager.failedChecks=99;this.supplyManager.checkTimer=0},removeSupplies:()=>this.supplyManager.clearUnopened(),forceEvent:(id)=>this.waveEventManager.force(id,this.waveManager.currentIndex+1),endEvent:()=>this.waveEventManager.endWave(false),eventState:()=>this.waveEventManager.debug(),supplyState:()=>this.supplyManager.debugState(),unlockMaps:()=>this.mapProgressManager?.devUnlockAll(),resetMaps:()=>this.mapProgressManager?.reset()};const flow=new URLSearchParams(location.search).get('runFlowTest');if(flow&&!sessionStorage.getItem(`rpsRunTest:${flow}`)){sessionStorage.setItem(`rpsRunTest:${flow}`,'1');setTimeout(()=>{if(this.disposed)return;this.controller.setEnabled(true);if(flow==='defeat')this.damagePlayer(9999);if(flow==='map20'){this.devInvincible=true;const fight=(wave,next)=>{this.waveManager.debugJumpToWave(wave);setTimeout(()=>{this.bossManager.boss?.takeDamage(999999,false);if(next)setTimeout(next,1800)},400)};fight(10,()=>fight(15,()=>fight(20)))}},350)}}
  }

  installClassDevTools(){if(!import.meta.env.DEV)return;Object.assign(globalThis.rpsDev||{}, {setLevel5:()=>{this.playerLevel.level=5;this.playerLevel.currentXP=0;this.playerLevel.requiredXP=this.playerLevel.requirementForLevel(5);this.hud.updateLevel(this.playerLevel.getState());this.classManager.unlock(5);this.trySpawnClassNPC()},spawnClassNPC:()=>{this.classManager.classEventUnlocked=true;this.classManager.generateOffer();return this.trySpawnClassNPC()},regenerateClassOffer:()=>this.classManager.generateOffer(Math.random,true),setClassOffer:(a,b)=>this.classManager.setOffer([a,b]),classOffer:()=>[...this.classManager.offeredClassIds],forceClass:id=>{if(this.classManager.classEventCompleted)this.classManager.reset();this.classManager.classEventUnlocked=true;this.classManager.setOffer([id,this.classManager.availableClassIds.find(x=>x!==id)]);this.selectClass(id)},resetClass:()=>{this.classManager.reset();this.classNPC.remove();this.applyClassState()},maxClassGauge:()=>{if(this.classManager.currentClassId===CLASS_IDS.SWORD_MASTER)this.swordCombat.energy=100;else if(this.classManager.currentClassId===CLASS_IDS.ENGINEER)this.classManager.ability.power=100;else this.classManager.addGauge(100)},addSpecialArrows:(n=3)=>this.rangerCombat.addCharges(n),placeTurret:()=>this.engineerCombat.placeTurret(),placeMine:()=>this.engineerCombat.placeMine(),classState:()=>({state:this.classManager.getState(),sword:this.swordCombat.getState(),ranger:this.rangerCombat.getState(),engineer:this.engineerCombat.getState()}),classUpgradePool:()=>this.upgradeManager.getAvailable(this.getUpgradeContext()).map(x=>x.id)})}

  installSkillDevTools(){if(!import.meta.env.DEV)return;Object.assign(globalThis.rpsDev||{},{giveSkill:(id,count=1)=>this.acquireSkill(id,count),resetSkillCooldowns:()=>this.skillInventory.clearRuntime(),clearSkillEffects:()=>this.skillEffects.clear(),skillCandidates:()=>skillCandidatesForClass(this.classManager.currentClassId).map(s=>s.skillId),allSkillData:()=>Object.values(SKILL_DATA).map(s=>({id:s.skillId,classRestriction:s.classRestriction,damage:s.damage||s.tickDamage,radius:s.radius,duration:s.duration,cooldown:s.cooldown})),skillEffects:()=>this.skillEffects.effects.map(e=>({id:e.skill.skillId,kind:e.kind,time:e.time}))})}

  requestPointerLock() {
    this.installClassDevTools()
    this.installSkillDevTools()
    if (!this.disposed && !this.isInventoryOpen && !this.isShopOpen && !this.isWorkbenchOpen && !this.isClassOpen && !this.isVictory && document.pointerLockElement !== this.renderer.domElement) this.renderer.domElement.requestPointerLock()
  }

  handlePointerLockChange() {
    const locked = document.pointerLockElement === this.renderer.domElement
    const canMove = locked && !this.isInventoryOpen && !this.isShopOpen && !this.isWorkbenchOpen && !this.isClassOpen && !this.isLevelUp && !this.isGameOver && !this.isVictory
    this.controller.setEnabled(canMove)
    this.footsteps.setEnabled(canMove)
    this.weaponManager.setEnabled(canMove&&!this.isSafeZone&&!this.holdingBasicSword&&![CLASS_IDS.SWORD_MASTER,CLASS_IDS.RANGER].includes(this.classManager.currentClassId))
    this.hud.setPlaying(canMove)
    if (canMove) {
      const isResuming = this.hasLockedOnce
      this.hasLockedOnce = true
      this.pauseMenu.hide()
      if (isResuming) this.onResume()
    } else if (this.hasLockedOnce && !this.disposed && !this.isInventoryOpen && !this.isShopOpen && !this.isClassOpen && !this.isLevelUp && !this.isGameOver && !this.isVictory) {
      this.audioManager.pause()
      this.pauseMenu.show()
      this.onPause()
    }
  }

  handleGameKeyDown(event) {
    if (this.isShopOpen && event.code === 'Escape') { event.preventDefault(); event.stopPropagation(); this.shopUI.close(); this.closeShop(); return }
    if (this.isWorkbenchOpen && event.code === 'Escape') { event.preventDefault(); event.stopPropagation(); this.closeWorkbench(); return }
    if (event.code === 'KeyI' && !event.repeat && !this.isLevelUp && !this.isGameOver && !this.isVictory) {
      event.preventDefault(); event.stopPropagation()
      // 첫 Pointer Lock 전에는 열 수 있지만, ESC 일시정지 메뉴 위에는 열리지 않습니다.
      if (this.isInventoryOpen) this.closeInventory(); else if (this.controller.enabled || !this.hasLockedOnce) this.openInventory()
      return
    }
    if (this.isInventoryOpen && event.code === 'Escape') {
      event.preventDefault(); event.stopPropagation(); this.closeInventory(); return
    }
    if (!this.controller.enabled) return
    if (event.code === 'KeyE' && !event.repeat) {
      if(this.classNPC.interact())return
      if (this.isSafeZone) this.safeZoneManager.interact()
      else if (!this.supplyManager.interact()) this.lootManager.pickupNearest()
    }
    if (event.code === 'KeyQ' && !event.repeat) {
      if (!this.inventoryManager.useSelectedHotbar()) this.pickupPrompt.showMessage('선택한 슬롯에 사용할 아이템이 없습니다')
      return
    }
    if(event.code==='KeyG'&&!event.repeat){this.useSelectedSkill();return}
    if(event.code==='KeyZ'&&!event.repeat){this.skillInventory.cycle(-1);this.showSelectedSkill();return}
    if(event.code==='KeyX'&&!event.repeat){this.skillInventory.cycle(1);this.showSelectedSkill();return}
    if (/^Digit[1-9]$/.test(event.code) && !event.repeat) this.inventoryManager.selectHotbar(Number(event.code.at(-1)) - 1)
  }

  handleGameWheel(event) {
    if (!this.controller.enabled || this.isInventoryOpen || event.deltaY === 0) return
    event.preventDefault()
    this.inventoryManager.selectHotbar(this.inventoryManager.selectedHotbarIndex + (event.deltaY > 0 ? 1 : -1))
  }

  openInventory() {
    if (this.isInventoryOpen) return
    this.isInventoryOpen = true
    this.controller.setEnabled(false); this.weaponManager.setEnabled(false); this.footsteps.setEnabled(false)
    this.pickupPrompt.setPrompt(''); this.inventoryUI.open(); this.hud.setPlaying(false)
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock()
  }

  closeInventory() {
    if (!this.isInventoryOpen) return
    this.inventoryUI.close(); this.isInventoryOpen = false
    this.pickupPrompt.showMessage('화면을 클릭해 게임 재개')
  }

  handleHeldItemSelection(item){const classId=this.classManager?.currentClassId,swordClass=classId===CLASS_IDS.SWORD_MASTER,rangerClass=classId===CLASS_IDS.RANGER,swordItem=item?.weaponData?.family==='MeleeSword',bowItem=item?.weaponData?.family==='RangedBow',basicSword=classId===CLASS_IDS.UNCLASSED&&swordItem,activeSword=(swordClass&&swordItem)||basicSword,activeBow=rangerClass&&bowItem;this.holdingBasicSword=basicSword;if(swordClass||rangerClass||basicSword){this.weaponManager?.setEnabled(false);this.weaponManager?.view.setVisible(false);this.hud.setWeaponVisible(false);this.swordCombat?.setEnabled(activeSword);this.rangerCombat?.setEnabled(activeBow);if(activeSword){this.heldItemView?.setItem(null);if(this.heldItemView)this.heldItemView.root.visible=false;this.swordCombat?.setSword(item.id,item.extraData?.upgradeLevel||0);this.swordCombat?.setBasicOnly(!swordClass)}else if(activeBow){this.heldItemView?.setItem(null);if(this.heldItemView)this.heldItemView.root.visible=false}else this.heldItemView?.setItem(item);return}this.swordCombat?.setEnabled(false);this.rangerCombat?.setEnabled(false);this.weaponManager?.setHeldItem(item);this.heldItemView?.setItem(item);this.useHint?.update(item)}

  useItem(item) {
    if(item.consumableData?.shopPortal){if(!this.waveManager.enterRestArea()){this.pickupPrompt.showMessage('보스를 처치한 뒤 사용할 수 있습니다');return false}this.heldItemView.playUse('use');this.pickupPrompt.showMessage('상점 이동 장치 사용 · 전투 일시정지');return true}
    const heal = item.consumableData?.healAmount
    if(item.consumableData?.skill){const skill=getSkillData(item.id);if(!skill)return false;this.runTracker.recordSkillUse(item.id);this.heldItemView.playUse('throw');this.throwableManager.throw(skill,item);this.pickupPrompt.showMessage(`${item.name} 투척`);return true}
    if(item.consumableData?.ammo){const added=this.weaponManager.craftAmmo(item.consumableData.ammo);if(added<=0){this.pickupPrompt.showMessage('탄약이 가득 찼거나 기본 권총을 사용 중입니다');return false}this.heldItemView.playUse('use');this.pickupPrompt.showMessage(`AR 예비 탄약 +${added}`);return true}
    if (!heal || this.playerStats.health >= this.playerStats.maxHealth) {
      this.pickupPrompt.showMessage('체력이 이미 가득 찼습니다'); return false
    }
    this.playerStats.health = Math.min(this.playerStats.maxHealth, this.playerStats.health + heal)
    this.heldItemView.playUse('use')
    this.audioManager.playGenerated('heal', { cooldown: .2 })
    this.hud.updateStats(this.playerStats); this.pickupPrompt.showMessage(`${item.name} 사용`); return true
  }

  acquireSkill(id,count=1){const definition=getSkillData(id);if(!definition||!classSkillAllowed(definition,this.classManager.currentClassId)){this.pickupPrompt?.showMessage('현재 전직으로 획득할 수 없는 스킬입니다');return false}const result=this.skillInventory.add(id,count);if(result.accepted){const data=this.skillInventory.getViewState().slots.find(x=>x?.skillId===id);this.recordCollectionDiscovery(id,data?.displayName);this.pickupPrompt?.showMessage(`${data?.displayName||id} 획득 · ×${data?.currentStack||result.added}`);return true}return false}
  showSelectedSkill(){const state=this.skillInventory.getViewState(),skill=state.slots[state.selected];this.pickupPrompt.showMessage(skill?`${skill.displayName} 선택 · ×${skill.currentStack}`:'선택할 스킬이 없습니다')}
  useSelectedSkill(){const state=this.skillInventory.getViewState(),current=state.slots[state.selected];if(!current){this.pickupPrompt.showMessage('보유한 액티브 스킬이 없습니다');return false}if(current.cooldownRemaining>0){this.pickupPrompt.showMessage(`쿨다운 ${current.cooldownRemaining.toFixed(1)}초`);return false}if(!classSkillAllowed(current,this.classManager.currentClassId)){this.pickupPrompt.showMessage('현재 전직으로 사용할 수 없는 스킬입니다');return false}const grenade=current.deploymentType==='throw',self=current.deploymentType==='self',direction=new THREE.Vector3();this.camera.getWorldDirection(direction);direction.y=0;const desired=self?this.controller.position.clone():this.controller.position.clone().addScaledVector(direction.normalize(),Math.min(4,current.maxRange||4)),position=self?desired:this.collision.findNearestFree(desired,.5);if(!position){this.pickupPrompt.showMessage('이 곳에는 설치할 수 없습니다');return false}let activated=true;if(grenade){this.heldItemView.playUse('throw');this.throwableManager.throw(current)}else activated=this.skillEffects.activate(current,position);if(!activated){this.pickupPrompt.showMessage('지금은 이 스킬을 사용할 수 없습니다');return false}const skill=this.skillInventory.consume();if(!skill)return false;this.runTracker.recordSkillUse(skill.skillId);this.handleMasteryRewards(this.masteryManager?.addProgress('skills',skill.skillId,1)||[]);this.pickupPrompt.showMessage(`${skill.displayName} 사용`);return true}

  recordCollectionDiscovery(id,name,options={}){if(this.collectionManager?.record(id,options)){this.runTracker.recordCollection(id,name,options.type);this.pickupPrompt?.showMessage(`새 도감 발견 · ${name||id}`)}}
  recordWeaponMastery(event){if(!event?.weaponId)return;const rewards=this.masteryManager?.addProgress('weapons',event.weaponId,event.kills||0,{shots:event.fired||0,hits:event.hits||0,damage:event.damage||0,headshots:event.headshots||0})||[];this.handleMasteryRewards(rewards)}
  handleMasteryRewards(rewards){if(!rewards.length)return;rewards.forEach(reward=>this.runTracker.recordMastery(reward));const reward=rewards[rewards.length-1];this.pickupPrompt?.showMessage(`MASTERY ACHIEVED · ${reward.description}`);this.masteryManager?.markNotified(rewards.map(x=>x.key))}
  useSkill(skill,item,position=null){const level=item?.extraData?.upgradeLevel||0,scale=1+level*.08,radius=skill.radius*scale,center=position?.clone()||this.controller.position.clone();let hits=0;const targets=[...this.enemyManager.enemies,...(this.bossManager?.active?[this.bossManager.boss]:[])];targets.forEach(enemy=>{if(enemy.dead)return;const distance=enemy.root.position.distanceTo(center);if(distance>radius)return;if(skill.skill==='gravity'&&enemy!==this.bossManager?.boss){const pull=center.clone().sub(enemy.root.position);pull.y=0;if(pull.lengthSq()>0)enemy.root.position.addScaledVector(pull.normalize(),Math.min(3,distance*.25))}const dealt=Math.round(skill.damage*scale*(1-distance/(radius*1.5))),killed=enemy.takeDamage(dealt,false);this.runTracker.recordSkillDamage(item?.id||skill.skill,dealt,killed);if(enemy===this.bossManager?.boss)this.runTracker.stats.bossDamage+=dealt;hits++});this.pickupPrompt.showMessage(`${hits}마리에게 범위 피해`)}

  startBossWave(data){this.bossManager.spawn(data.bossId)}
  handleNewEnemyWave(ids,wave){const labels={bomber:'폭발 감염체',bulwark:'방패 감염체',leaper:'도약 감염체',caller:'감염 사제'};const fresh=ids.filter(id=>labels[id]&&!this.collectionManager?.get(id).discovered);fresh.forEach(id=>this.recordCollectionDiscovery(id,labels[id],{complete:false,increment:false,type:'enemy'}));if(fresh.length)this.pickupPrompt.showMessage(`NEW ENEMY DETECTED · ${fresh.map(id=>labels[id]).join(' / ')}`)}
  handlePreparation({type,nextWave}){this.playerStats.health=Math.min(this.playerStats.maxHealth,this.playerStats.health+Math.round(this.playerStats.maxHealth*(type==='mid' ? .3 : .2)));this.weaponManager.craftAmmo(type==='mid'?45:60);this.hud.updateStats(this.playerStats);this.supplyManager.forcePreparationDrop?.(nextWave);this.pickupPrompt.showMessage(type==='mid'?'MID-BOSS DEFEATED · WAVE 6 정비':'FINAL PREPARATION · 보급과 작업대를 이용하세요')}
  handleRestArea({clearedWave,nextWave}){this.playerStats.health=Math.min(this.playerStats.maxHealth,this.playerStats.health+Math.round(this.playerStats.maxHealth*.35));this.weaponManager.craftAmmo(55);this.hud.updateStats(this.playerStats);this.supplyManager.forcePreparationDrop?.(nextWave);this.enterSafeZone(false);this.pickupPrompt.showMessage(`REST AREA · WAVE ${clearedWave} CLEARED · 상점과 작업대를 이용하세요`)}
  fireBossSporeBurst(origin,phase=1){const base=this.controller.position.clone().sub(origin).normalize();for(let i=-2;i<=2;i++){const direction=base.clone().applyAxisAngle(new THREE.Vector3(0,1,0),i*.12);this.enemyManager.projectiles.spawn(origin.clone().add(new THREE.Vector3(0,3,0)),direction,{speed:7+phase,damage:16+phase*3,life:6,color:0xcf4b9a})}}
  triggerBossHazard(origin,radius,damage){const distance=Math.hypot(this.controller.position.x-origin.x,this.controller.position.z-origin.z);if(distance<radius)this.damagePlayer(Math.round(damage*.7),origin);this.pickupPrompt.showMessage('감염 장판 발생 · 이동하세요')}
  applyBossSlow(duration){this.bossSlowTimer=Math.max(this.bossSlowTimer,duration);this.controller.setMoveSpeedMultiplier((1+(this.upgradeManager.levels.mobility||0)*.08)*.72);this.pickupPrompt.showMessage('포효 충격 · 이동 속도 감소')}
  cameraShake(amount=.02){this.controller.addRecoil(amount,(Math.random()-.5)*amount*1.5)}
  handleBossDeath(boss){const id=boss?.data?.id||'brute',final=id==='map1_overlord';this.runTracker.recordBossKill(id,final);this.mapProgressManager?.recordBoss(this.mapData.mapId,id);const gold=final?900:id==='stalker_queen'?420:220,parts=final?12:id==='stalker_queen'?6:4;this.currencyManager.addGold(gold);this.inventoryManager.addItem('universal_parts',parts);const rewards=final?['hive_breaker','sentinel_dmr','chain_reaction_ar']:['twin_pulse_ar','large_health_potion','shrapnel_grenade'];this.inventoryManager.addItem(rewards[Math.floor(Math.random()*rewards.length)],1);if(!final)this.inventoryManager.addItem('shop_access_pass',1);this.collectionManager?.record(id,{complete:true,kill:true,increment:false});this.handleMasteryRewards(this.masteryManager?.addProgress('bosses',id,1)||[]);this.pickupPrompt.showMessage(final?`MAP BOSS DEFEATED · ${gold} GOLD · 만능 부품 ×${parts}`:`MID-BOSS DEFEATED · 상점 이동 장치 지급 · 아이템을 사용하면 상점으로 이동합니다`);this.bossUI.hide();this.bossManager.clear();this.waveManager.completeBossWave(id)}

  openWorkbench(){if(this.isWorkbenchOpen||this.isGameOver||this.isVictory)return;this.runTracker.recordWorkbench();this.isWorkbenchOpen=true;this.controller.setEnabled(false);this.weaponManager.setEnabled(false);this.footsteps.setEnabled(false);this.workbenchUI.open();this.hud.setPlaying(false);if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock()}
  closeWorkbench(){if(!this.isWorkbenchOpen)return;this.isWorkbenchOpen=false;this.workbenchUI.close();this.requestPointerLock()}
  upgradeAtWorkbench(uid,mode='normal'){const item=this.inventoryManager.findByUniqueId(uid);if(!item||!['weapon','skill','passive'].includes(item.type))return;const key=mode==='special'?'specialLevel':'upgradeLevel',level=item.extraData[key]||0,max=RARITY_DATA[item.rarity]?.maxUpgrade||2;if(level>=max){this.pickupPrompt.showMessage('이미 최대 강화입니다');return}const cost=WORKBENCH_RECIPES.upgradeBase[level]||16;if(!this.inventoryManager.consumeItems(['universal_parts','weapon_parts'],cost)){this.pickupPrompt.showMessage('만능 부품이 부족합니다');return}item.extraData[key]=level+1;this.collectionManager?.record(item.id,{upgrade:item.extraData[key]});if(item.weaponData?.family==='MeleeSword')this.swordCombat.setSword(item.id,item.extraData.upgradeLevel||0);else if(item.weaponData?.family==='RangedBow')this.rangerCombat.setBowUpgrade(item.extraData.upgradeLevel||0);else if(item.type==='weapon'&&this.inventoryManager.hotbar[this.inventoryManager.selectedHotbarIndex].item===item)this.weaponManager.equipWeapon(item);this.inventoryManager.emitChange();this.pickupPrompt.showMessage(`${item.name} ${mode==='special'?'고유 능력':'일반'} +${level+1} 강화 완료`)}
  fuseAtWorkbench(uid){const item=this.inventoryManager.findByUniqueId(uid),order=['common','rare','epic','legendary','mythic'];if(!item||item.type!=='weapon'||item.id==='basic_pistol')return;const index=order.indexOf(item.rarity);if(index<0||index>=order.length-1){this.pickupPrompt.showMessage('더 이상 승급할 수 없습니다');return}const duplicate=[...this.inventoryManager.hotbar,...this.inventoryManager.inventory].find(slot=>slot.item&&slot.item!==item&&slot.item.id===item.id&&slot.item.rarity===item.rarity);if(!duplicate){this.pickupPrompt.showMessage('같은 등급의 동일 무기가 하나 더 필요합니다');return}const donor=duplicate.item;duplicate.item=null;item.rarity=order[index+1];item.extraData.upgradeLevel=Math.max(item.extraData.upgradeLevel||0,donor.extraData?.upgradeLevel||0);item.extraData.specialLevel=Math.max(item.extraData.specialLevel||0,donor.extraData?.specialLevel||0);this.inventoryManager.emitChange();if(this.inventoryManager.hotbar[this.inventoryManager.selectedHotbarIndex].item===item)this.weaponManager.equipWeapon(item);this.pickupPrompt.showMessage(`${item.name} ${item.rarity.toUpperCase()} 승급 완료`)}
  dismantleAtWorkbench(uid){const item=this.inventoryManager.findByUniqueId(uid);if(!item||item.id==='basic_pistol'||!['weapon','skill'].includes(item.type))return;const yields={common:1,rare:2,epic:4,legendary:7,mythic:10},amount=yields[item.rarity]||1;this.inventoryManager.removeOneByUniqueId(uid);this.inventoryManager.addItem('weapon_parts',amount);this.pickupPrompt.showMessage(`${item.name} 분해 · 일반 부품 +${amount}`)}
  craftAmmo(){if(this.weaponManager.weapon.reserveAmmo===Infinity){this.pickupPrompt.showMessage('기본 권총은 탄약 제작이 필요 없습니다');return}if(!this.inventoryManager.consumeItems(['universal_parts','weapon_parts'],WORKBENCH_RECIPES.ammo.parts)){this.pickupPrompt.showMessage('만능 부품이 부족합니다');return}const bonus=this.inventoryManager.findItem('parts_recycler')?10:0,added=this.weaponManager.craftAmmo(WORKBENCH_RECIPES.ammo.amount+bonus);if(added<=0){this.inventoryManager.addItem('universal_parts',1);this.pickupPrompt.showMessage('탄약이 이미 가득 찼습니다');return}this.runTracker.recordAmmoCrafted(added);this.pickupPrompt.showMessage(`AR 예비 탄약 +${added}`)}

  damagePlayer(damage, sourcePosition = null, attack = {}) {
    damage=this.swordCombat?.interceptDamage(damage,attack)??damage
    if(this.classManager.currentClassId===CLASS_IDS.RANGER)this.classManager.ability.gauge=Math.max(0,this.classManager.ability.gauge-damage*.35)
    if(damage<=0)return
    if (this.devInvincible || !this.controller.enabled || this.isLevelUp || this.isGameOver || this.isVictory || this.playerStats.health <= 0) return
    const barrier=this.skillEffects?.getDamageReduction?.()||0,shadowless=this.skillEffects?.hasBuff('shadowless_stance') ? .2 : 0,finalDamage = Math.max(0, Math.round(damage * (1 - this.damageReduction)*(1-barrier)*(1-shadowless)))
    this.runTracker.recordDamageTaken(finalDamage)
    if (this.playerStats.health - finalDamage <= 0 && this.inventoryManager.findItem('undying_contract')) {
      this.inventoryManager.consumeOne('undying_contract'); this.playerStats.health = Math.min(this.playerStats.maxHealth, 40); this.hud.updateStats(this.playerStats); this.pickupPrompt.showMessage('불사의 계약이 치명상을 막았습니다'); return
    }
    this.playerStats.health = Math.max(0, this.playerStats.health - finalDamage)
    const emergency=this.inventoryManager.findItem('emergency_device')?.item
    if(emergency&&this.playerStats.health/this.playerStats.maxHealth<=.3&&!emergency.extraData.used){emergency.extraData.used=true;this.playerStats.health=Math.min(this.playerStats.maxHealth,this.playerStats.health+35);this.pickupPrompt.showMessage('응급 반응 장치 발동 · 체력 +35')}
    this.hud.updateStats(this.playerStats)
    let damageAngle = 0
    if (sourcePosition) {
      damageAngle = Math.atan2(sourcePosition.x - this.controller.position.x, sourcePosition.z - this.controller.position.z) - this.controller.yaw
      while (damageAngle > Math.PI) damageAngle -= Math.PI * 2
      while (damageAngle < -Math.PI) damageAngle += Math.PI * 2
    }
    this.hud.showDamage({ angle: damageAngle, intensity: .7 + finalDamage / 35 })
    // 근접 공격의 방향감만 느껴질 정도로 아주 약한 카메라 흔들림을 줍니다.
    const shake = COMBAT_FEEDBACK.cameraShake * (.65 + finalDamage / 30)
    this.controller.addRecoil(shake, (sourcePosition ? Math.sign(Math.sin(damageAngle)) : -1 + Math.random() * 2) * shake)
    this.audioManager.playGenerated(finalDamage >= 22 ? 'playerHeavyHit' : 'playerHit', { cooldown: COMBAT_FEEDBACK.damageSoundCooldown })
    if (this.playerStats.health <= 0) {
      this.endRun('defeat')
    }
  }

  updateLowHealthFeedback(delta) {
    if (this.playerStats.health / this.playerStats.maxHealth > COMBAT_FEEDBACK.lowHealthThreshold) { this.lowHealthPulseTimer = 0; return }
    this.lowHealthPulseTimer -= delta
    if (this.lowHealthPulseTimer <= 0) { this.lowHealthPulseTimer = 1.45; this.audioManager.playGenerated('heartbeat', { cooldown: 1.2 }) }
  }

  handleLevelUp(levels) {
    if (this.disposed || this.isGameOver) return
    if(this.classManager.unlock(Math.max(...levels))){this.trySpawnClassNPC();this.pickupPrompt.showMessage('CLASS EVENT AVAILABLE · 전직을 인도할 생존자가 나타났습니다');this.hud.setClassObjective('전직 NPC를 찾으십시오.')}
    this.pendingLevelUps += levels.length
    if (this.isLevelUp) return
    this.isLevelUp = true
    this.controller.setEnabled(false); this.weaponManager.setEnabled(false); this.footsteps.setEnabled(false)
    this.audioManager.play('levelUp')
    this.showNextUpgradeChoices()
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock()
  }

  showNextUpgradeChoices() {
    const choices = this.upgradeManager.getChoices(3, Math.random, this.getUpgradeContext())
    if (!choices.length) { this.pendingLevelUps = 0; this.finishLevelUp(); return }
    this.levelUpScreen.show(this.playerLevel.level, choices, (id) => this.upgradeManager.getLevel(id))
  }

  getUpgradeContext() {
    const ownedWeaponIds = new Set(), weaponCategories = new Set(['Pistol']), specialEffects = new Set()
    ;[...this.inventoryManager.hotbar, ...this.inventoryManager.inventory].forEach((slot) => {
      const item = slot.item, weaponId = item?.weaponData?.weaponId
      if (!weaponId) return
      ownedWeaponIds.add(weaponId)
      const weapon = getSupplyWeapon(weaponId)
      if (weapon?.family) weaponCategories.add(weapon.family)
      weapon?.effects?.forEach((effect) => specialEffects.add(effect))
    })
    return { ownedWeaponIds, weaponCategories, specialEffects,currentClassId:this.classManager.currentClassId }
  }

  selectUpgrade(id) {
    if (!this.isLevelUp || !this.upgradeManager.select(id)) return
    this.runTracker.recordLevelChoice(id,getUpgrade(id)?.name||id)
    this.runTracker.recordLevel(this.playerLevel.level)
    this.applyUpgradeState(id === 'vitality')
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1)
    if (this.pendingLevelUps > 0) this.showNextUpgradeChoices()
    else this.finishLevelUp()
  }

  finishLevelUp() {
    if (!this.isLevelUp || this.disposed) return
    this.isLevelUp = false
    this.levelUpScreen.hide()
    this.requestPointerLock()
  }

  applyWaveEventModifiers(modifiers={}) {
    this.enemyManager?.setEventModifiers(modifiers)
    this.weaponManager?.setEventModifiers(modifiers)
    const blackout=Boolean(modifiers.blackout)
    this.scene.background.setHex(blackout?0x020606:0x101716);this.scene.fog.color.setHex(blackout?0x020606:0x101716);this.scene.fog.near=blackout?10:28;this.scene.fog.far=blackout?46:78
    this.scene.traverse(object=>{if(!object.isLight)return;if(object.userData.eventBaseIntensity==null)object.userData.eventBaseIntensity=object.intensity;object.intensity=object.userData.eventBaseIntensity*(blackout?.32:1)})
  }

  applyUpgradeState(healHealthIncrease = false) {
    const levels = this.upgradeManager.levels
    const oldMax = this.playerStats.maxHealth
    this.playerStats.maxHealth = 100 + (levels.vitality || 0) * 20
    if (healHealthIncrease) this.playerStats.health = Math.min(this.playerStats.maxHealth, this.playerStats.health + Math.max(0, this.playerStats.maxHealth - oldMax))
    else this.playerStats.health = Math.min(this.playerStats.health, this.playerStats.maxHealth)
    this.controller.setMoveSpeedMultiplier((1 + (levels.mobility || 0) * .08)*(this.skillEffects?.hasBuff('shadowless_stance')?1.35:1))
    this.damageReduction = Math.min(.6, (levels.defense || 0) * .08)
    this.killHealing = (levels.recoveryInstinct || 0) * 2
    this.xpMultiplier = 1 + (levels.growthAcceleration || 0) * .1
    this.applyInventoryPassives(this.inventoryManager?.getViewState())
    this.weaponManager?.applyUpgrades(levels)
    this.hud.updateStats(this.playerStats)
  }

  applyInventoryPassives(state){
    const items=state?[...state.hotbar,...state.inventory].map(slot=>slot.item).filter(Boolean):[]
    const magnet=items.find(item=>item.id==='magnet_core')
    const bonus=magnet?.passiveData?.effect==='pickupRadius'?Number(magnet.passiveData.value)||0:0
    this.goldPickupRadius=GOLD_DROP_SETTINGS.pickupRadius*(1+bonus)
    this.goldMagnetSpeed=GOLD_DROP_SETTINGS.magnetSpeed*(1+bonus*.5)
  }

  getPassiveValue(effect){const slots=this.inventoryManager?[...this.inventoryManager.hotbar,...this.inventoryManager.inventory]:[];return slots.reduce((value,slot)=>slot.item?.passiveData?.effect===effect?Math.max(value,Number(slot.item.passiveData.value)||0):value,0)}

  healOnKill() {
    if (this.killHealing <= 0) return
    this.playerStats.health = Math.min(this.playerStats.maxHealth, this.playerStats.health + this.killHealing)
    this.hud.updateStats(this.playerStats)
  }

  handleStageComplete(stage) {
    if (this.restoreSafeZone) { this.restoreSafeZone = false; this.enterSafeZone(false); return }
    this.mapProgressManager?.completeMap(this.mapData.mapId,{time:this.runTracker.stats.elapsed,kills:this.runTracker.stats.totalKills})
    this.showVictory(stage)
  }

  showVictory(stage) {
    if (this.isVictory || this.disposed) return
    this.endRun('victory')
  }

  endRun(result) {
    if(this.isRunEnded||this.disposed)return
    this.isRunEnded=true;this.isGameOver=result==='defeat';this.isVictory=result==='victory'
    this.runTracker.reachWave(this.waveManager.currentIndex+1);this.runTracker.recordLevel(this.playerLevel.level)
    this.controller.setEnabled(false);this.weaponManager.setEnabled(false);this.footsteps.setEnabled(false)
    this.skillEffects.clear();this.skillInventory.clearRuntime()
    this.inventoryUI.close();this.levelUpScreen.hide();this.shopUI.close();this.workbenchUI.close();this.pauseMenu.hide();this.bossUI.hide();this.waveUI.showCountdown(null)
    this.isInventoryOpen=false;this.isLevelUp=false;this.isShopOpen=false;this.isWorkbenchOpen=false
    this.pickupPrompt.setPrompt('');this.hud.setPlaying(false);this.audioManager.pause()
    this.saveManager.setSnapshotProvider(null)
    const resultData=this.runTracker.finish(result)
    this.saveManager.deleteSave()
    this.runResultScreen.show(resultData)
    if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock()
  }

  enterSafeZone(requestLock = true) {
    if (this.disposed) return
    this.waveEventManager?.endWave(false);this.supplyManager?.clearUnopened();if(!this.classManager.classEventCompleted)this.classNPC.remove()
    this.isVictory = false; this.isSafeZone = true; this.safeZoneManager.enter()
    this.pickupPrompt.showMessage('SAFE ZONE · 상인에게 다가가 E로 상호작용')
    if (requestLock) this.requestPointerLock()
  }

  getShopContext() {
    return { gold: this.currencyManager.getGold(), wave:this.waveManager.currentIndex+1,currentClassId:this.classManager.currentClassId, health: this.playerStats.health, maxHealth: this.playerStats.maxHealth, getUpgradeLevel: (id) => this.upgradeManager.getLevel(id) }
  }

  openShop(data) {
    if(this.classManager.currentClassId===CLASS_IDS.SWORD_MASTER&&data.id==='weapon')data={...data,name:'검 상인',subtitle:'소드마스터 전용 검',items:[{id:'twin_moon_blade',name:'쌍월검',price:360,minWave:5},{id:'thunder_edge',name:'뇌광검',price:620,minWave:10},{id:'blood_moon',name:'혈월',price:900,minWave:15},{id:'void_rend',name:'공허참',price:1350,minWave:20}]}
    if(this.classManager.currentClassId===CLASS_IDS.SWORD_MASTER&&data.id==='upgrade')data={...data,name:'검술 강화사',subtitle:'검·검기·돌진·패링 강화',items:[{id:'sword_training',name:'검 기본 강화',basePrice:125},{id:'sword_wave_amp',name:'검기 강화',basePrice:145},{id:'dash_mastery',name:'돌진 베기 강화',basePrice:155},{id:'parry_counter',name:'패링 강화',basePrice:160},{id:'ultimate_training',name:'필살기 강화',basePrice:210},{id:'vitality',name:'최대 체력',basePrice:205}]}
    if(this.classManager.currentClassId===CLASS_IDS.RANGER&&data.id==='weapon')data={...data,name:'사냥꾼 보급관',subtitle:'레인저 활 전투용 스킬',items:[]}
    if(data.id==='weapon'){const prices={rare:260,epic:430,legendary:680,mythic:920},skills=skillCandidatesForClass(this.classManager.currentClassId).slice((this.waveManager.currentIndex*3)%10).slice(0,3).map(skill=>({id:skill.skillId,name:skill.displayName,description:skill.description,cooldown:skill.cooldown,price:prices[skill.rarity]||300,minWave:1,skill:true}));data={...data,items:[...data.items,...skills]}}
    if (!this.isSafeZone || this.isShopOpen || !this.shopUI.open(data, this.getShopContext())) return
    this.isShopOpen = true; this.controller.setEnabled(false); this.footsteps.setEnabled(false); this.weaponManager.setEnabled(false); this.pickupPrompt.setPrompt('')
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock()
  }

  closeShop() {
    if (!this.isShopOpen) return
    this.isShopOpen = false; this.shopUI.close(); this.requestPointerLock()
  }

  handleShopAction(action, { id, price }) {
    if (!this.isShopOpen) return
    if(action==='weapon'){if(!this.currencyManager.spendGold(price)){this.pickupPrompt.showMessage('골드가 부족합니다');return}if(this.inventoryManager.addItem(id,1)>0){this.currencyManager.addGold(price);this.pickupPrompt.showMessage('인벤토리 공간이 부족합니다');return}this.pickupPrompt.showMessage(`${id} 구매 완료`)}else if(action==='skill'){if(!this.currencyManager.spendGold(price)){this.pickupPrompt.showMessage('골드가 부족합니다');return}if(!this.acquireSkill(id,1)){this.currencyManager.addGold(price);return}this.pickupPrompt.showMessage(`${getSkillData(id)?.displayName||id} 구매 완료`)} else if (action === 'upgrade' || action === 'maxHealth') {
      const upgradeId = action === 'maxHealth' ? 'vitality' : id
      if (this.upgradeManager.getLevel(upgradeId) >= 5) return
      if (!this.currencyManager.spendGold(price)) { this.pickupPrompt.showMessage('골드가 부족합니다'); return }
      this.upgradeManager.select(upgradeId); this.applyUpgradeState(upgradeId === 'vitality'); this.pickupPrompt.showMessage('강화 완료')
    } else if (action === 'heal') {
      if (this.playerStats.health >= this.playerStats.maxHealth) { this.pickupPrompt.showMessage('체력이 이미 가득 찼습니다'); return }
      if (!this.currencyManager.spendGold(price)) { this.pickupPrompt.showMessage('골드가 부족합니다'); return }
      this.playerStats.health = this.playerStats.maxHealth; this.hud.updateStats(this.playerStats); this.pickupPrompt.showMessage('체력을 모두 회복했습니다')
    } else if (action === 'portalYes') { this.beginStageTransition(); return }
    this.shopUI.refresh(this.getShopContext())
  }

  beginStageTransition() {
    const nextStage = Math.floor((this.waveManager.currentIndex + 1) / 5) + 1
    this.shopUI.showLoading(nextStage); clearTimeout(this.stageTransitionTimer)
    this.stageTransitionTimer = setTimeout(() => {
      if (this.disposed) return
      this.shopUI.close(); this.isShopOpen = false; this.isSafeZone = false; this.safeZoneManager.leave()
      const preferred = new THREE.Vector3(0, this.controller.standingEyeHeight, 12)
      const safeSpawn = this.collision.findNearestFree(preferred, this.controller.standingEyeHeight)
        || new THREE.Vector3(0, this.controller.standingEyeHeight, 0)
      this.controller.teleport(safeSpawn)
      this.waveManager.continueFromRest(); this.pickupPrompt.showMessage(`WAVE ${this.waveManager.currentIndex+2} · 전투 구간 시작`)
    }, 1100)
  }

  showPauseMenu() { this.pauseMenu.show() }
  hidePauseMenu() { this.pauseMenu.hide() }

  manualSave() {
    if (this.saveManager.save(this.getSaveSnapshot())) this.hud.showSaved()
  }

  getSaveSnapshot() {
    return {
      ...this.controller.getState(),
      ...this.weaponManager.getSaveState(),
      playerHealth: this.playerStats.health,
      maxHealth: this.playerStats.maxHealth,
      ...this.playerLevel.getState(),
      ...this.enemyManager.getStats(),
      ...this.inventoryManager.getSaveState(),
      ...this.skillInventory.getSaveState(),
      ...this.classManager.getSaveState(),
      ...this.currencyManager.getSaveState(),
      ...this.upgradeManager.getSaveState(),
      ...this.waveManager.getSaveState(),
      ...this.runTracker.getSaveState(),
      safeZoneActive: this.isSafeZone,
      playTime: this.previousPlayTime + (performance.now() - this.playStartedAt) / 1000,
    }
  }

  updateFps(delta) {
    this.fpsFrames += 1
    this.fpsElapsed += delta
    if (this.fpsElapsed >= 0.5) {
      this.hud.setFps(Math.round(this.fpsFrames / this.fpsElapsed))
      this.fpsFrames = 0
      this.fpsElapsed = 0
    }
  }

  applySettings(settings) {
    const { display, controls, gameplay } = settings
    this.camera.fov = display.fov
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(devicePixelRatio * Number(display.resolutionScale) / 100, 2.5))
    this.renderer.setSize(innerWidth, innerHeight)
    this.renderer.domElement.style.filter = `brightness(${display.brightness}%)`
    this.renderer.shadowMap.enabled = display.shadows !== 'off'
    this.controller.applySettings(controls)
    this.hud.applySettings(gameplay)
  }

  resize() {
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(innerWidth, innerHeight)
  }

  upgradeSkillAtWorkbench(id){const skill=this.skillInventory.getViewState().slots.find(s=>s?.skillId===id);if(!skill||skill.upgradeLevel>=5)return;const cost=WORKBENCH_RECIPES.upgradeBase[skill.upgradeLevel]||16;if(!this.inventoryManager.consumeItems(['universal_parts','weapon_parts'],cost)){this.pickupPrompt.showMessage('만능 부품이 부족합니다');return}this.skillInventory.upgrade(id);this.collectionManager?.record(id,{upgrade:skill.upgradeLevel+1,increment:false});this.pickupPrompt.showMessage(`${skill.displayName} +${skill.upgradeLevel+1} 강화 완료`)}

  trySpawnClassNPC(){if(!this.classManager.classEventUnlocked||this.classManager.classEventCompleted||this.isSafeZone||this.bossManager?.active||this.isRunEnded)return false;return this.classNPC.spawn()}
  openClassSelection(){if(this.isClassOpen||this.classManager.classEventCompleted)return;this.isClassOpen=true;this.controller.setEnabled(false);this.weaponManager.setEnabled(false);this.footsteps.setEnabled(false);this.classSelectionUI.open(this.classManager.generateOffer());this.hud.setPlaying(false);if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock()}
  closeClassSelection(){if(!this.isClassOpen)return;this.isClassOpen=false;this.classSelectionUI.hide();this.requestPointerLock()}
  selectClass(id){if(!this.classManager.select(id,this.playerLevel.level))return;if(id===CLASS_IDS.SWORD_MASTER){this.swordCombat.setBasicOnly(false);if(!this.inventoryManager.findItem('survivor_long_sword'))this.inventoryManager.addItem('survivor_long_sword',1)}if(id===CLASS_IDS.RANGER){this.inventoryManager.removeWhere(item=>(item.type==='weapon'&&item.weaponData?.family!=='RangedBow')||item.id==='pistol_ammo');this.lootManager.removeWhere?.(drop=>drop.definition?.type==='weapon'||drop.itemId==='pistol_ammo');if(!this.inventoryManager.findItem('survivor_composite_bow'))this.inventoryManager.addItem('survivor_composite_bow',1)}this.recordCollectionDiscovery(`class:${id}`,CLASS_DEFINITIONS[id].displayName,{increment:true});this.applyClassState();this.classNPC.remove();this.hud.setClassObjective('');this.isClassOpen=false;this.classSelectionUI.hide();this.pickupPrompt.showMessage(`CLASS ACQUIRED · ${CLASS_DEFINITIONS[id].displayName}`);this.requestPointerLock()}
  applyClassState(){const id=this.classManager.currentClassId,sword=id===CLASS_IDS.SWORD_MASTER,ranger=id===CLASS_IDS.RANGER,engineer=id===CLASS_IDS.ENGINEER,held=this.inventoryManager.hotbar[this.inventoryManager.selectedHotbarIndex]?.item,swordHeld=sword&&held?.weaponData?.family==='MeleeSword',bowHeld=ranger&&held?.weaponData?.family==='RangedBow',gunEnabled=!sword&&!ranger;if(swordHeld&&this.swordCombat){this.swordCombat.energy=this.classManager.ability.gauge;this.swordCombat.setSword(held.id,held.extraData?.upgradeLevel||0);this.swordCombat.setBasicOnly(false)}this.swordCombat?.setEnabled(swordHeld);this.rangerCombat?.setEnabled(bowHeld);this.engineerCombat?.setEnabled(engineer);this.weaponManager?.setEnabled(gunEnabled&&this.controller.enabled);this.weaponManager?.view.setVisible(gunEnabled);this.hud.setWeaponVisible(gunEnabled);this.hud.updateClass({classId:id,gauge:engineer?this.classManager.ability.power:this.classManager.ability.gauge,focusRemaining:this.classManager.ability.focusRemaining,...this.swordCombat?.getState(),ranger:this.rangerCombat?.getState(),engineer:this.engineerCombat?.getState()});if(!this.classManager.classEventCompleted&&this.playerLevel?.level>=5){this.classManager.unlock(this.playerLevel.level);setTimeout(()=>this.trySpawnClassNPC(),0)}}
  handleClassCombatEvent(event){if(this.classManager.currentClassId!==CLASS_IDS.TACTICAL_OPERATOR)return;if(event.headshots){this.classManager.addGauge(event.headshots*(12+this.upgradeManager.getLevel('weakpoint_analysis')*2));this.classManager.record('weakpointHits',event.headshots)}if(event.hits)this.classManager.addGauge(event.hits*2);if(event.kills&&this.classManager.ability.focusRemaining>0)this.classManager.record('focusKills',event.kills)}

  dispose() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.animationId)
    this.saveManager.setSnapshotProvider(null)
    this.audioManager.stopAll()
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock()
    window.removeEventListener('resize', this.onResize)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    this.renderer.domElement.removeEventListener('click', this.onCanvasClick)
    document.removeEventListener('keydown', this.onGameKeyDown)
    document.removeEventListener('wheel', this.onGameWheel)
    this.unsubscribeSettings?.()
    this.controller.dispose()
    this.inputGuard.dispose()
    this.footsteps.dispose()
    this.throwableManager.dispose()
    this.skillEffects.dispose()
    this.swordCombat.dispose()
    this.rangerCombat.dispose()
    this.engineerCombat.dispose()
    this.classNPC.dispose()
    this.classSelectionUI.dispose()
    this.heldItemView.dispose()
    this.weaponManager.dispose()
    this.enemyManager.dispose()
    this.xpManager.dispose()
    this.lootManager.dispose()
    this.goldManager.dispose()
    this.waveUI.dispose()
    this.bossManager.dispose()
    this.environmentManager.dispose()
    this.bossUI.dispose()
    this.waveEventUI.dispose()
    this.runResultScreen.dispose()
    clearTimeout(this.stageTransitionTimer)
    this.safeZoneManager.dispose()
    this.shopUI.dispose()
    this.supplyManager.dispose()
    this.workbenchUI.dispose()
    this.inventoryUI.dispose()
    this.hotbarUI.dispose()
    this.useHint.dispose()
    this.pickupPrompt.dispose()
    this.levelUpScreen.dispose()
    this.pauseMenu.dispose()
    this.hud.dispose()
    this.map.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

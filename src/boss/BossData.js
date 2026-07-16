export const BOSS_DATA = Object.freeze({
  brute: Object.freeze({
    id: 'brute', name: 'THE BRUTE', maxHealth: 3500, moveSpeed: 2.65,
    basicDamage: 42, slamDamage: 68, shockwaveDamage: 56, chargeDamage: 62,
    size: 2.25, spawnPoint: Object.freeze({ x: 0, y: 0, z: -31 }),
    supportInterval: 13, supportLimit: 8, coreMultiplier: 1.35, coreStaggerDamage: 650,
  }),
  hive_tyrant:Object.freeze({id:'hive_tyrant',name:'THE HIVE TYRANT',maxHealth:7200,moveSpeed:2.15,basicDamage:44,slamDamage:62,shockwaveDamage:52,chargeDamage:58,size:2.65,spawnPoint:Object.freeze({x:0,y:0,z:-33}),supportInterval:18,supportLimit:7,coreMultiplier:1.7,coreStaggerDamage:900}),
  stalker_queen:Object.freeze({id:'stalker_queen',name:'THE STALKER QUEEN',maxHealth:6100,moveSpeed:3.8,basicDamage:38,slamDamage:52,shockwaveDamage:44,chargeDamage:61,size:1.85,spawnPoint:Object.freeze({x:0,y:0,z:-32}),supportInterval:14,supportLimit:8,coreMultiplier:1.55,coreStaggerDamage:720}),
  map1_overlord:Object.freeze({id:'map1_overlord',name:'THE PLAGUE OVERLORD',maxHealth:11800,moveSpeed:2.45,basicDamage:52,slamDamage:76,shockwaveDamage:68,chargeDamage:74,size:3,spawnPoint:Object.freeze({x:0,y:0,z:-34}),supportInterval:12,supportLimit:10,coreMultiplier:1.8,coreStaggerDamage:1150}),
})

export const BOSS_PATTERNS = Object.freeze([
  Object.freeze({ id:'basic', phases:[1,2], min:0, max:4.1, cooldown:1.55, weight:5, telegraph:.45, recovery:.42, radius:4.1 }),
  Object.freeze({ id:'slam', phases:[1,2], min:0, max:7.5, cooldown:4.7, weight:4, telegraph:.82, recovery:.68, radius:5.8 }),
  Object.freeze({ id:'charge', phases:[1,2], min:4, max:42, cooldown:5.2, weight:6, telegraph:.62, recovery:.62, radius:1.7 }),
  Object.freeze({ id:'roar', phases:[1,2], min:0, max:26, cooldown:10, weight:3, telegraph:.68, recovery:.72, radius:10 }),
  Object.freeze({ id:'shockwave', phases:[2], min:1.5, max:16, cooldown:6.5, weight:5, telegraph:.82, recovery:.82, radius:9.5 }),
])

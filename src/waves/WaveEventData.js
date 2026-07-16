const event=(data)=>Object.freeze({minimumWave:1,maximumWave:19,weight:10,allowedOnBossWave:false,requiredFeatures:[],incompatibleEvents:[],modifiers:{},completionReward:null,visualProfile:{color:'#75e6b0'},audioProfile:'event',...data})
export const WAVE_EVENTS=Object.freeze([
  event({eventId:'supply_surge',displayName:'SUPPLY SURGE',description:'보급 확률 +25%p · 판정 간격 35% 감소 · 미개봉 최대 2개',minimumWave:2,weight:12,modifiers:{supplyChanceBonus:.25,supplyIntervalMultiplier:.65,maxUnopened:2,supplyLifetimeMultiplier:1.35,guaranteedSupply:true,eliteChanceBonus:.05}}),
  event({eventId:'blackout',displayName:'BLACKOUT',description:'조명 감소 · 적 처치 골드 +30%',minimumWave:3,weight:9,modifiers:{blackout:true,goldMultiplier:1.3},visualProfile:{color:'#8197b8'}}),
  event({eventId:'gold_rush',displayName:'GOLD RUSH',description:'해당 웨이브 골드 ×1.85 · 적 이동 속도 +10%',minimumWave:2,weight:11,modifiers:{goldMultiplier:1.85,enemySpeedMultiplier:1.1},visualProfile:{color:'#efc963'}}),
  event({eventId:'elite_invasion',displayName:'ELITE INVASION',description:'엘리트 출현 증가 · 엘리트 골드와 부품 확률 증가',minimumWave:6,weight:9,modifiers:{eliteChanceBonus:.22,eliteGoldMultiplier:1.5,partsChanceBonus:.03,rarityBoost:1},visualProfile:{color:'#d68bff'}}),
  event({eventId:'toxic_storm',displayName:'TOXIC STORM',description:'독성 감염체 출현 증가 · 완료 시 추가 골드',minimumWave:11,weight:7,requiredFeatures:['toxic'],modifiers:{toxicWeightBonus:30},completionReward:{gold:75},visualProfile:{color:'#b3ef53'}}),
  event({eventId:'weapon_overdrive',displayName:'WEAPON OVERDRIVE',description:'발사 속도 +20% · 재장전 속도 +20%',minimumWave:4,weight:10,modifiers:{fireRateMultiplier:1.2,reloadMultiplier:.8},visualProfile:{color:'#65bfff'}}),
  event({eventId:'ammo_rain',displayName:'AMMO RAIN',description:'탄약 팩 드롭 증가 · 보급 무기 확률 증가',minimumWave:3,weight:10,modifiers:{ammoChanceBonus:.15,categoryWeights:{weapon:70,skill:20,passive:10}},visualProfile:{color:'#e1a65d'}}),
  event({eventId:'salvage_hunt',displayName:'SALVAGE HUNT',description:'일반 부품 드롭 확률 증가',minimumWave:5,weight:10,modifiers:{partsChanceBonus:.04,eliteChanceBonus:.06},completionReward:{parts:1},visualProfile:{color:'#8ed6b2'}}),
  event({eventId:'hunted_target',displayName:'HUNTED TARGET',description:'표식 엘리트를 처치하면 보급과 골드 보상',minimumWave:6,weight:8,requiresObjective:true,modifiers:{spawnHuntedTarget:true},completionReward:{gold:120,supply:true},visualProfile:{color:'#ff6f78'}}),
])
export const EVENT_CHANCES=Object.freeze({early:.1,second:.3,third:.5,late:.7})
export function eventChance(wave){return wave<=4?EVENT_CHANCES.early:wave<=9?EVENT_CHANCES.second:wave<=14?EVENT_CHANCES.third:EVENT_CHANCES.late}

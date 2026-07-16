const tier=(requiredValue,rewardType,rewardValue,description)=>({requiredValue,rewardType,rewardValue,description})
const enemyRewards={
  normal:[tier(25,'revealStats',true,'정확한 체력과 공격력 정보 공개'),tier(100,'enemyXp',.1,'일반 좀비 처치 경험치 +10%'),tier(300,'enemyGold',.1,'일반 좀비 골드 +10%'),tier(750,'enemyDamage',.05,'일반 좀비에게 주는 피해 +5%'),tier(1500,'cosmetic','normal_mastery','일반 좀비 마스터 테두리 해금')],
  runner:[tier(10,'revealStats',true,'이동 속도와 공격 속도 정보 공개'),tier(40,'enemyXp',.1,'러너 처치 경험치 +10%'),tier(120,'enemyDamage',.05,'러너에게 주는 피해 +5%'),tier(300,'cosmetic','runner_trail','러너 처치 이동 궤적 해금'),tier(600,'cosmetic','runner_badge','러너 전용 배지 해금')],
  enhanced:[tier(10,'revealStats',true,'정확한 체력과 공격력 정보 공개'),tier(40,'enemyXp',.1,'강화 좀비 경험치 +10%'),tier(120,'enemyGold',.1,'강화 좀비 골드 +10%'),tier(300,'enemyDamage',.05,'강화 좀비에게 주는 피해 +5%'),tier(600,'cosmetic','enhanced_mastery','강화 좀비 마스터 테두리 해금')],
  tank:[tier(10,'revealStats',true,'약점과 방어 정보 공개'),tier(40,'enemyXp',.1,'탱커 경험치 +10%'),tier(120,'enemyDamage',.05,'탱커에게 주는 피해 +5%'),tier(300,'cosmetic','tank_headshot','탱커 헤드샷 효과 해금'),tier(600,'cosmetic','tank_drop','탱커 추가 부품 연출 해금')],
  ranged:[tier(10,'revealStats',true,'투사체 속도와 공격 주기 정보 공개'),tier(40,'enemyXp',.1,'원거리 좀비 경험치 +10%'),tier(120,'enemyDamage',.05,'원거리 좀비에게 주는 피해 +5%'),tier(300,'incomingDamage',.03,'원거리 투사체 피해 3% 감소'),tier(600,'cosmetic','ranged_ammo','원거리 좀비 탄약 연출 해금')],
}
const pistol=[tier(50,'revealStats',true,'권총 상세 수치 완전 공개'),tier(200,'weaponDamage',.03,'기본 권총 피해 +3%'),tier(500,'weaponReload',.05,'기본 권총 재장전 속도 +5%'),tier(1000,'cosmetic','pistol_vampire','헤드샷 처치 회복 연출 해금'),tier(2500,'cosmetic','pistol_skin','권총 마스터 스킨 해금')]
const ar=[tier(50,'revealStats',true,'반동과 탄 퍼짐 수치 공개'),tier(250,'arReserve',10,'모든 AR 최대 예비 탄약 +10'),tier(750,'arReload',.03,'모든 AR 재장전 시간 3% 감소'),tier(1500,'arRecoil',.03,'모든 AR 반동 3% 감소'),tier(3000,'cosmetic','ar_mastery','AR 마스터 외형 해금')]

const lateEnemy=[tier(10,'revealStats',true,'상세 정보 공개'),tier(50,'enemyXp',.1,'처치 경험치 +10%'),tier(150,'enemyDamage',.05,'대상 피해 +5%'),tier(400,'cosmetic','late_enemy_badge','후반 감염체 숙련 배지')]

export const MASTERY_DEFINITIONS=Object.freeze([
  {masteryId:'boss:brute',targetCategory:'bosses',targetId:'brute',enabled:true,progressType:'kills',tiers:[tier(1,'revealStats',true,'THE BRUTE 전체 정보 해금'),tier(3,'enemyDamage',.03,'THE BRUTE에게 주는 피해 +3%'),tier(5,'enemyGold',.1,'THE BRUTE 보상 골드 +10%'),tier(10,'cosmetic','brute_slayer','BRUTE SLAYER 칭호 해금')],hiddenUntilDiscovered:true,showInCollection:true},
  ...Object.entries(enemyRewards).map(([id,tiers])=>({masteryId:`enemy:${id}`,targetCategory:'enemies',targetId:id,enabled:true,progressType:'kills',tiers,hiddenUntilDiscovered:true,showInCollection:true})),
  ...['toxic','juggernaut','host','parasite'].map(id=>({masteryId:`enemy:${id}`,targetCategory:'enemies',targetId:id,enabled:true,progressType:'kills',tiers:lateEnemy,hiddenUntilDiscovered:true,showInCollection:true})),
  {masteryId:'weapon:basic_pistol',targetCategory:'weapons',targetId:'basic_pistol',enabled:true,progressType:'kills',tiers:pistol,hiddenUntilDiscovered:false,showInCollection:true},
  ...['rust_ar','twin_pulse_ar','breach_ar','chain_reaction_ar','phantom_storm_ar'].map(id=>({masteryId:`weapon:${id}`,targetCategory:'weapons',targetId:id,enabled:true,progressType:'kills',tiers:ar,hiddenUntilDiscovered:true,showInCollection:true})),
  ...['frag_grenade','shrapnel_grenade','shock_grenade','gravity_grenade','time_collapse_device','auto_turret','decoy_device'].map(id=>({masteryId:`skill:${id}`,targetCategory:'skills',targetId:id,enabled:true,progressType:'uses',tiers:[tier(25,'revealStats',true,'정확한 스킬 수치 공개'),tier(100,'skillDamage',.03,'해당 스킬 피해 +3%'),tier(250,'cosmetic',`${id}_badge`,'전용 스킬 배지 해금')],hiddenUntilDiscovered:true,showInCollection:true})),
])
export const getMasteryDefinition=(category,id)=>MASTERY_DEFINITIONS.find(x=>x.targetCategory===category&&x.targetId===id)

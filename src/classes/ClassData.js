export const CLASS_IDS=Object.freeze({UNCLASSED:'unclassed',SWORD_MASTER:'sword_master',TACTICAL_OPERATOR:'tactical_operator',RANGER:'ranger',ENGINEER:'engineer'})
export const CLASS_EVENT=Object.freeze({eventId:'first_class',requiredLevel:5,offerCount:2})
const def=data=>Object.freeze({enabled:true,implemented:true,offerWeight:1,minimumLevel:5,incompatibleClasses:[],advantages:[],disadvantages:[],lootChange:'공용 보급 유지',workbenchChange:'전직 전용 강화',...data})
export const CLASS_DEFINITIONS=Object.freeze({
  sword_master:def({classId:'sword_master',displayName:'소드마스터',coreWeapon:'생존자의 장검',icon:'⚔',style:'범위형 3단 콤보·검기·돌진·패링',gains:['LMB 범위 3단 콤보','RMB 관통 검기','SHIFT 돌진 베기','Q 패링','R 참월 필살기'],losses:['모든 총기','탄약과 재장전'],advantages:['탄약 불필요','근거리 다중 타격','검기로 원거리 대응'],disadvantages:['패링 불가 광역 공격에 취약'],recommendation:'공격 범위와 패링 타이밍을 활용하는 근접 플레이',lootChange:'총기 보급을 전용 검 보급으로 전환'}),
  tactical_operator:def({classId:'tactical_operator',displayName:'특수전 요원',coreWeapon:'기존 총기',icon:'⌖',style:'약점 분석과 정밀 사격',gains:['전술 재장전','약점 표식','집중 사격'],losses:['검과 근접 전용 능력'],advantages:['안전한 원거리 전투'],disadvantages:['탄약 의존'],recommendation:'기존 FPS 사격 유지'}),
  ranger:def({classId:'ranger',displayName:'레인저',coreWeapon:'생존자의 복합궁',icon:'➳',style:'차징 화살과 약점 사격',gains:['무한 기본 화살','관통 화살','회피 사격','폭발·독·속박 화살'],losses:['모든 총기와 총기 탄약'],advantages:['강한 약점 피해','무한 기본 화살'],disadvantages:['느린 차징','연속 근접전에 취약'],recommendation:'정밀한 원거리 사냥',lootChange:'활 유물과 특수 화살',workbenchChange:'활·특수 화살 강화'}),
  engineer:def({classId:'engineer',displayName:'엔지니어',coreWeapon:'총기 + 공병 도구',icon:'⚙',style:'포탑·지뢰·드론 전장 제어',gains:['전력 자원','자동 포탑','충격 지뢰','공격 드론','긴급 수리와 과충전'],losses:['정밀 사격 전용 효과'],advantages:['지속 자동 화력','경로 제어'],disadvantages:['전력 의존','설치 위치 제한'],recommendation:'전술적 배치와 자원 관리',lootChange:'엔지니어 모듈과 배터리',workbenchChange:'총기 + 설치물 강화'}),
})
export const CLASS_UPGRADE_IDS=Object.freeze({
  sword_master:['sword_training','combo_training','wide_sword_path','sword_wave_amp','sword_wave_training','dash_mastery','instant_slash','parry_counter','blade_energy','sword_wind','ultimate_training'],
  tactical_operator:['tactical_reload','weakpoint_analysis','focus_retention','swap_shot','ammo_saver'],
  ranger:['bow_training','fast_draw','eagle_eye','piercing_expert','explosive_arrow_upgrade','hunter_footwork'],
  engineer:['turret_power','turret_speed','durable_build','double_deploy','shock_amplifier','combat_drone'],
})

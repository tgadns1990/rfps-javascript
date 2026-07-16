export const SHOP_DATA=Object.freeze({
  weapon:Object.freeze({id:'weapon',name:'무기 상인',subtitle:'휴식 구간마다 현장 무기를 다시 조달합니다.',icon:'▰',color:0x477f9b,items:[{id:'vector_smg',name:'Vector SMG',price:290,supported:true,minWave:5},{id:'rust_ar',name:'Rust AR',price:390,supported:true,minWave:5},{id:'pump_shotgun',name:'Pump Shotgun',price:590,supported:true,minWave:10},{id:'sentinel_dmr',name:'Sentinel DMR',price:820,supported:true,minWave:15}]}),
  upgrade:Object.freeze({id:'upgrade',name:'강화 기술자',subtitle:'전투 능력을 영구 개선합니다.',icon:'⚙',color:0x76549a,items:[{id:'firepower',name:'공격력',basePrice:125},{id:'rapidFire',name:'발사 속도',basePrice:140},{id:'fastReload',name:'재장전',basePrice:110},{id:'vitality',name:'최대 체력',basePrice:205},{id:'mobility',name:'이동 속도',basePrice:150}]}),
  doctor:Object.freeze({id:'doctor',name:'의무관',subtitle:'체력을 회복하고 생존력을 강화합니다.',icon:'✚',color:0x579376,items:[{id:'fullHeal',name:'체력 모두 회복',price:60},{id:'maxHealth',name:'최대 체력 +20',price:205}]}),
  portal:Object.freeze({id:'portal',name:'다음 구간 출구',subtitle:'준비를 마치고 다음 전투 구간을 시작합니다.',icon:'⌁',color:0x4aa6a0,items:[]}),
})

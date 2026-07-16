const RECORD_KEY='rogueFpsRunRecordsV1'
const blankRecords=()=>({highestWave:0,longestSurvival:0,mostKills:0,mostDamage:0,mostHeadshots:0,highestLevel:1,fastestBossKill:null,totalRuns:0,totalWins:0,totalBossKills:0})
const blankStats=()=>({startTime:new Date().toISOString(),endTime:null,elapsed:0,highestWave:1,result:null,totalKills:0,killsByType:{},bossKilled:false,totalDamage:0,damageTaken:0,headshots:0,headshotKills:0,shots:0,hits:0,weapons:{},skills:{},xpGained:0,goldGained:0,partsGained:0,supplyChests:0,supplyItems:[],ammoUsed:0,ammoCrafted:0,workbenchUses:0,highestLevel:1,levelUpChoices:[],collections:[],masteries:[],bossDamage:0,bossWeakHits:0,bossFightTime:0,bossStarted:false})

export class RunTracker{
  constructor(saved={},storage=globalThis.localStorage){this.storage=storage;this.finished=false;this.stats={...blankStats(),...(saved.runStats||{}),killsByType:{...(saved.runStats?.killsByType||{})},weapons:{...(saved.runStats?.weapons||{})},skills:{...(saved.runStats?.skills||{})},supplyItems:[...(saved.runStats?.supplyItems||[])],levelUpChoices:[...(saved.runStats?.levelUpChoices||[])],collections:[...(saved.runStats?.collections||[])],masteries:[...(saved.runStats?.masteries||[])]}}
  weapon(id){return this.stats.weapons[id]||(this.stats.weapons[id]={time:0,kills:0,damage:0,shots:0,hits:0,headshots:0})}
  skill(id){return this.stats.skills[id]||(this.stats.skills[id]={uses:0,kills:0,damage:0})}
  tick(dt,weaponId,active=true){if(this.finished||!active)return;this.stats.elapsed+=dt;if(weaponId)this.weapon(weaponId).time+=dt;if(this.stats.bossStarted)this.stats.bossFightTime+=dt}
  reachWave(wave){this.stats.highestWave=Math.max(this.stats.highestWave,Number(wave)||1)}
  recordWeapon(e){if(this.finished||!e?.weaponId)return;const w=this.weapon(e.weaponId);w.shots+=e.fired||0;w.hits+=e.hits||0;w.damage+=e.damage||0;w.kills+=e.kills||0;w.headshots+=e.headshots||0;this.stats.shots+=e.fired||0;this.stats.hits+=e.hits||0;this.stats.totalDamage+=e.damage||0;this.stats.headshots+=e.headshots||0;this.stats.ammoUsed+=e.ammoUsed||0;this.stats.bossDamage+=e.bossDamage||0;this.stats.bossWeakHits+=e.bossWeakHits||0}
  recordEnemyKill(typeId,headshot=false){if(this.finished)return;this.stats.totalKills++;this.stats.killsByType[typeId]=(this.stats.killsByType[typeId]||0)+1;if(headshot)this.stats.headshotKills++}
  recordSkillUse(id){this.skill(id).uses++}
  recordSkillDamage(id,damage,killed=false){const s=this.skill(id);s.damage+=damage;this.stats.totalDamage+=damage;if(killed)s.kills++}
  recordDamageTaken(amount){this.stats.damageTaken+=Math.max(0,amount||0)}
  recordXP(amount){this.stats.xpGained+=Math.max(0,Math.round(amount||0))}
  recordGold(amount){if(amount>0)this.stats.goldGained+=Math.floor(amount)}
  recordItem(definition,count=1,source='loot'){if(!definition)return;if(definition.id==='universal_parts'||definition.id==='weapon_parts')this.stats.partsGained+=count;if(source==='supply')this.stats.supplyItems.push({id:definition.id,name:definition.name,rarity:definition.rarity})}
  recordSupply(definition){this.stats.supplyChests++;if(definition)this.stats.supplyItems.push({id:definition.id,name:definition.name,rarity:definition.rarity})}
  recordAmmoCrafted(amount){this.stats.ammoCrafted+=Math.max(0,amount||0)}
  recordWorkbench(){this.stats.workbenchUses++}
  recordLevel(level){this.stats.highestLevel=Math.max(this.stats.highestLevel,level||1)}
  recordLevelChoice(id,name){this.stats.levelUpChoices.push({id,name:name||id})}
  recordCollection(id,name,type){if(!this.stats.collections.some(x=>x.id===id))this.stats.collections.push({id,name:name||id,type:type||'entry'})}
  recordMastery(reward){if(!reward||this.stats.masteries.some(x=>x.key===reward.key))return;this.stats.masteries.push({key:reward.key,targetId:reward.targetId,tier:reward.tier,description:reward.description,rewardType:reward.rewardType,rewardValue:reward.rewardValue})}
  startBoss(){if(!this.stats.bossStarted){this.stats.bossStarted=true;this.stats.bossFightTime=0}}
  finishBossFight(){this.stats.bossStarted=false}
  recordBossKill(id='brute',isFinal=false){if(this.finished||this.stats.bossesKilled?.[id])return;this.stats.bossesKilled={...(this.stats.bossesKilled||{}),[id]:true};this.stats.bossKills=(this.stats.bossKills||0)+1;this.stats.bossKilled=this.stats.bossKilled||isFinal;this.stats.totalKills++;this.stats.killsByType[id]=(this.stats.killsByType[id]||0)+1}
  getSaveState(){return{runStats:JSON.parse(JSON.stringify(this.stats))}}
  loadRecords(){try{return{...blankRecords(),...(JSON.parse(this.storage?.getItem(RECORD_KEY)||'null')||{})}}catch{return blankRecords()}}
  finish(result){if(this.finished)return this.result;this.finished=true;this.stats.result=result;this.stats.endTime=new Date().toISOString();const old=this.loadRecords(),next={...old,totalRuns:old.totalRuns+1,totalWins:old.totalWins+(result==='victory'?1:0),totalBossKills:old.totalBossKills+(this.stats.bossKilled?1:0)},records=[];const compare=(key,value,label,lower=false)=>{const previous=old[key];const won=lower?(value>0&&(previous==null||value<previous)):value>previous;if(won){next[key]=value;records.push({key,label,value})}};compare('highestWave',this.stats.highestWave,'최고 도달 웨이브');compare('longestSurvival',this.stats.elapsed,'최고 생존 시간');compare('mostKills',this.stats.totalKills,'한 런 최고 처치 수');compare('mostDamage',Math.round(this.stats.totalDamage),'한 런 최고 피해량');compare('mostHeadshots',this.stats.headshots,'한 런 최고 헤드샷');compare('highestLevel',this.stats.highestLevel,'최고 플레이어 레벨');if(this.stats.bossKilled)compare('fastestBossKill',this.stats.bossFightTime,'가장 빠른 보스 처치',true);try{this.storage?.setItem(RECORD_KEY,JSON.stringify(next))}catch{}this.result={stats:JSON.parse(JSON.stringify(this.stats)),records,allRecords:next};return this.result}
}

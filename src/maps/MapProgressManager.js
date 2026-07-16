import { MAP_DATA } from './MapData.js'
const KEY='rogueFpsMapProgressV1'
const blankRecord=()=>({cleared:false,highestWave:0,highestKills:0,fastestClear:null,clearCount:0,bossKills:{}})
export class MapProgressManager{
  constructor(storage=globalThis.localStorage){this.storage=storage;this.data=this.load()}
  defaults(){return{version:1,lastSelectedMapId:'map_01',unlockedMapIds:MAP_DATA.filter(x=>x.unlockedByDefault).map(x=>x.mapId),maps:Object.fromEntries(MAP_DATA.map(x=>[x.mapId,blankRecord()]))}}
  load(){const base=this.defaults();try{const saved=JSON.parse(this.storage?.getItem(KEY)||'null')||{};return{...base,...saved,unlockedMapIds:[...new Set([...base.unlockedMapIds,...(saved.unlockedMapIds||[])])],maps:Object.fromEntries(MAP_DATA.map(x=>[x.mapId,{...blankRecord(),...(saved.maps?.[x.mapId]||{})}]))}}catch{return base}}
  save(){try{this.storage?.setItem(KEY,JSON.stringify(this.data));return true}catch{return false}}
  getRecord(id){return this.data.maps[id]||blankRecord()}
  isUnlocked(map){if(map.unlockedByDefault)return true;return this.data.unlockedMapIds.includes(map.mapId)}
  canPlay(map){return this.isUnlocked(map)&&map.implemented&&!map.comingSoon}
  select(id){this.data.lastSelectedMapId=id;this.save()}
  recordWave(id,wave,kills=0){const r=this.getRecord(id);r.highestWave=Math.max(r.highestWave,wave||0);r.highestKills=Math.max(r.highestKills,kills||0);this.data.maps[id]=r;this.save()}
  recordBoss(id,bossId){const r=this.getRecord(id);r.bossKills[bossId]=(r.bossKills[bossId]||0)+1;this.save()}
  completeMap(id,{time=0,kills=0}={}){const r=this.getRecord(id),first=!r.cleared;r.cleared=true;r.clearCount++;r.highestWave=Math.max(r.highestWave,20);r.highestKills=Math.max(r.highestKills,kills);if(time>0&&(r.fastestClear==null||time<r.fastestClear))r.fastestClear=time;if(id==='map_01'&&!this.data.unlockedMapIds.includes('map_02'))this.data.unlockedMapIds.push('map_02');this.save();return first}
  reset(){this.data=this.defaults();this.save()}
  devUnlockAll(){this.data.unlockedMapIds=MAP_DATA.map(x=>x.mapId);this.save()}
}

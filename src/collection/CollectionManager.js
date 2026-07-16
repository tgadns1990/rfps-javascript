const KEY='rogueFpsCollectionV1'
export class CollectionManager{
  constructor(storage=globalThis.localStorage){this.storage=storage;this.data=this.load();this.listeners=new Set()}
  load(){try{return{version:1,entries:{},...(JSON.parse(this.storage?.getItem(KEY)||'null')||{})}}catch{return{version:1,entries:{}}}}
  save(){try{this.storage?.setItem(KEY,JSON.stringify(this.data))}catch{}this.listeners.forEach(fn=>fn(this.data))}
  record(id,{complete=true,kill=false,upgrade=0,increment=true}={}){if(!id)return false;const old=this.data.entries[id]||{},first=!old.discovered;this.data.entries[id]={discovered:true,complete:old.complete||complete,count:(old.count||0)+(increment&&!kill?1:0),kills:(old.kills||0)+(kill?1:0),firstDiscoveredAt:old.firstDiscoveredAt||new Date().toISOString(),highestUpgrade:Math.max(old.highestUpgrade||0,upgrade),favorite:Boolean(old.favorite)};this.save();return first}
  get(id){return this.data.entries[id]||{discovered:false,complete:false,count:0,kills:0,highestUpgrade:0,favorite:false}}
  toggleFavorite(id){const state=this.data.entries[id];if(!state?.discovered)return;state.favorite=!state.favorite;this.save()}
  subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn)}
}

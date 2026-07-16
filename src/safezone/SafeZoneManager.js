import * as THREE from 'three'
import { SHOP_DATA } from '../shops/ShopData.js'
import { InteractableNPC } from './InteractableNPC.js'
export class SafeZoneManager{
  constructor(scene,player,callbacks={}){this.player=player;this.onPrompt=callbacks.onPrompt;this.onInteract=callbacks.onInteract;this.active=false;this.nearest=null;this.npcs=[new InteractableNPC(scene,SHOP_DATA.weapon,new THREE.Vector3(-6,0,75)),new InteractableNPC(scene,SHOP_DATA.upgrade,new THREE.Vector3(-2,0,75)),new InteractableNPC(scene,SHOP_DATA.doctor,new THREE.Vector3(2,0,75)),new InteractableNPC(scene,SHOP_DATA.portal,new THREE.Vector3(6,0,75))]}
  enter(){this.active=true;this.npcs.forEach(npc=>npc.setActive(true));this.player.position.set(0,this.player.standingEyeHeight,69);this.player.verticalVelocity=0;this.player.syncCamera()}
  leave(){this.active=false;this.nearest=null;this.npcs.forEach(npc=>npc.setActive(false));this.onPrompt?.('')}
  update(dt){if(!this.active)return;this.nearest=null;let distance=Infinity;this.npcs.forEach(npc=>{npc.update(dt);const current=npc.distanceTo(this.player.position);if(current<npc.interactionRadius&&current<distance){distance=current;this.nearest=npc}});this.onPrompt?.(this.nearest?`E - ${this.nearest.data.name}`:'')}
  interact(){if(!this.active||!this.nearest)return false;this.onInteract?.(this.nearest);return true}
  dispose(){this.npcs.forEach(npc=>npc.dispose());this.npcs=[]}
}

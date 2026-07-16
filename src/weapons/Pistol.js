import { Weapon } from './Weapon.js'

// 권총의 밸런스를 바꾸려면 이 객체의 숫자만 수정하면 됩니다.
export const PISTOL_STATS = Object.freeze({
  id: 'pistol', name: 'Pistol', magazineSize: 12, startingReserve: 0, infiniteReserve: true,
  damage: 25, headshotMultiplier: 2, fireInterval: 0.22,
  reloadTime: 1.5, range: 100,
  // 탄 퍼짐과 ADS 관련 수치는 이곳에서 한 번에 조정합니다.
  accuracy: {
    baseSpreadDegrees: 0.35,
    multipliers: {
      adsCrouching: 0.7,
      adsStanding: 1.2,
      adsMoving: 1.65,
      crouching: 2.2,
      standing: 3.2,
      walking: 4.8,
      sprinting: 7.5,
      airborne: 11,
    },
    transitionSpeed: 12,
    adsCrosshairScale: 0.35,
  },
  adsFovMultiplier: 0.75,
  // reload 파일 안에 슬라이드 소리가 포함되어 있다면 false로 바꿀 수 있습니다.
  playSlideAfterReload: true,
  recoil: { cameraPitch: 0.018, cameraYaw: 0.006, crouchMultiplier: 0.8, adsMultiplier: 0.75 },
})

export class Pistol extends Weapon {
  constructor(savedState = {}) { super({ ...PISTOL_STATS, damage: PISTOL_STATS.damage * (savedState.damageMultiplier || 1) }, savedState) }
}

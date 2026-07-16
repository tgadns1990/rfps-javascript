// 현재 프로젝트에 실제로 존재하는 파일만 등록합니다.
// files 배열은 다른 무기에서 여러 변형을 쓰고 싶을 때 확장할 수 있지만,
// 권총은 모든 이벤트가 단일 파일과 1:1로 연결됩니다.
export const audioManifest = Object.freeze({
  pistolShot: {
    files: ['/audio/weapons/pistol-shot.mp3'], group: 'weapon', volume: 0.8, maxVoices: 5,
  },
  pistolReload: {
    files: ['/audio/weapons/pistol-reload.mp3'], group: 'weapon', volume: 0.45, maxVoices: 1,
  },
  pistolSlide: {
    files: ['/audio/weapons/pistol-slide.mp3'], group: 'weapon', volume: 0.12, maxVoices: 1,
  },
  pistolDry: {
    files: ['/audio/weapons/pistol-dry.mp3'], group: 'weapon', volume: 0.45, cooldown: 0.2, maxVoices: 1,
  },
  concreteWalk: {
    files: ['/audio/footsteps/concrete-walk-01.ogg', '/audio/footsteps/concrete-walk-02.ogg', '/audio/footsteps/concrete-walk-03.ogg', '/audio/footsteps/concrete-walk-04.ogg'],
    group: 'sfx', volume: 0.08, pitch: [0.96, 1.04], maxVoices: 2,
    forceMono: true, highShelf: { frequency: 3200, gain: -4 },
  },
  concreteRun: {
    files: ['/audio/footsteps/concrete-run-01.mp3', '/audio/footsteps/concrete-run-02.mp3'],
    group: 'sfx', volume: 0.55, pitch: [0.96, 1.04], maxVoices: 1,
    forceMono: true, highShelf: { frequency: 3200, gain: -4 },
  },
  concreteLand: {
    files: ['/audio/footsteps/concrete-run-01.mp3'], group: 'sfx', volume: 0.32, pitch: [0.82, 0.88], maxVoices: 1,
    forceMono: true, highShelf: { frequency: 3200, gain: -4 },
  },
})

export const defaultGroupVolumes = Object.freeze({ master: 0.8, music: 0.8, sfx: 0.8, weapon: 0.75, enemy: 0.8, ui: 0.65 })

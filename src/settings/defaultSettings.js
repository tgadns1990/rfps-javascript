// 게임에서 사용하는 모든 설정의 기본값입니다.
// 새 옵션을 추가할 때 이 객체에 먼저 넣으면 저장과 초기화가 자동으로 동작합니다.
export const defaultSettings = Object.freeze({
  display: {
    fullscreen: false,
    maxFps: '60',
    resolutionScale: '100',
    graphicsQuality: 'high',
    shadows: 'high',
    antialiasing: true,
    fov: 75,
    brightness: 100,
    screenShake: 50,
  },
  controls: {
    mouseSensitivity: 0.6,
    aimSensitivity: 0.7,
    verticalSensitivity: 1,
    invertY: false,
    sprintMode: 'hold',
    aimMode: 'hold',
    crouchMode: 'hold',
  },
  audio: {
    master: 80,
    music: 60,
    effects: 80,
    weapons: 75,
    enemies: 80,
    ui: 65,
    muted: false,
  },
  gameplay: {
    showCrosshair: true,
    crosshairSize: 18,
    crosshairOpacity: 90,
    hitIndicator: true,
    damageNumbers: true,
    enemyHealthBars: true,
    autoReload: true,
    tutorialTips: true,
    showFps: false,
  },
})

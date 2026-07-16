import './style.css'
import { GameState, GameStateManager } from './core/GameStateManager.js'
import { SaveManager } from './save/SaveManager.js'
import { SettingsManager } from './settings/SettingsManager.js'
import { SettingsMenu } from './ui/SettingsMenu.js'
import { LoadingScreen } from './ui/LoadingScreen.js'
import { AudioManager } from './audio/AudioManager.js'
import { CollectionManager } from './collection/CollectionManager.js'
import { CollectionUI } from './ui/CollectionUI.js'
import { MasteryManager } from './mastery/MasteryManager.js'
import { MapProgressManager } from './maps/MapProgressManager.js'
import { MapSelectUI } from './ui/MapSelectUI.js'

const app = document.querySelector('#app')
app.innerHTML = `
  <div class="menu-background" aria-hidden="true"><div class="world">
    <div class="fog fog--one"></div><div class="fog fog--two"></div><div class="horizon"></div><div class="grid"></div>
  </div><div class="noise"></div></div>

  <main class="screen">
    <section id="main-menu" class="panel panel--main" aria-labelledby="game-title">
      <p class="eyebrow">ENTER THE UNKNOWN</p><h1 id="game-title">Rps</h1>
      <p class="subtitle">ROGUELIKE FIRST PERSON SHOOTER</p>
      <nav class="menu" aria-label="메인 메뉴">
        <button id="new-game-button" class="menu-button menu-button--primary" type="button">새 게임</button>
        <button id="continue-button" class="menu-button" type="button">이어하기</button>
        <p id="save-summary" class="save-summary"></p>
        <button id="settings-button" class="menu-button" type="button">설정</button>
        <button id="controls-button" class="menu-button" type="button">조작법</button>
        <button id="collection-button" class="menu-button" type="button">COLLECTION · 도감</button>
      </nav><p class="version">BUILD 0.2 // NO RETURN</p>
    </section>

    <section id="settings-screen" class="panel sub-panel settings-panel" aria-labelledby="settings-title" hidden>
      <p class="section-number">01 / SYSTEM</p><h2 id="settings-title">설정</h2><div id="settings-menu"></div>
    </section>

    <section id="controls-screen" class="panel sub-panel" aria-labelledby="controls-title" hidden>
      <p class="section-number">02 / FIELD MANUAL</p><h2 id="controls-title">조작법</h2>
      <dl class="controls-list">
        <div><dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>이동</dd></div>
        <div><dt><kbd>SHIFT</kbd></dt><dd>달리기</dd></div><div><dt><kbd>SPACE</kbd></dt><dd>점프</dd></div>
        <div><dt><span class="mouse-icon">＋</span></dt><dd>마우스 조준</dd></div>
        <div><dt><span class="mouse-icon mouse-icon--click">L</span></dt><dd>좌클릭 발사</dd></div>
        <div><dt><kbd>R</kbd></dt><dd>재장전</dd></div>
      </dl><button class="menu-button controls-back" type="button">← 뒤로 가기</button>
    </section>
  </main>
  <section id="map-select-root" hidden></section>
  <section id="loading-root" hidden></section>
  <section id="game-screen" aria-label="FPS 테스트 화면" hidden></section>`

const screen = document.querySelector('.screen')
const background = document.querySelector('.menu-background')
const mainMenu = document.querySelector('#main-menu')
const settingsScreen = document.querySelector('#settings-screen')
const controlsScreen = document.querySelector('#controls-screen')
const gameScreen = document.querySelector('#game-screen')
const mapSelectRoot=document.querySelector('#map-select-root')
const settingsManager = new SettingsManager()
const audioManager = new AudioManager(settingsManager)
// 개발 중 브라우저 콘솔에서 rpsAudio.test('pistolShot')으로 개별 소리를 확인할 수 있습니다.
window.rpsAudio = audioManager
const saveManager = new SaveManager()
const collectionManager = new CollectionManager()
const masteryManager = new MasteryManager()
const mapProgressManager=new MapProgressManager()
const collectionUI = new CollectionUI(app, collectionManager, masteryManager)
collectionManager.record('basic_pistol', { increment: false })
const stateManager = new GameStateManager()
const loadingScreen = new LoadingScreen(document.querySelector('#loading-root'))
new SettingsMenu(document.querySelector('#settings-menu'), settingsManager)
const mapSelectUI=new MapSelectUI(mapSelectRoot,mapProgressManager,{onBack:()=>stateManager.transition(GameState.MAIN_MENU),onPlay:(map)=>startSelectedMap(map)})
let game = null
let gameModulePromise = null
let settingsOrigin = GameState.MAIN_MENU

function setOnlyMenuPanel(panel) {
  ;[mainMenu, settingsScreen, controlsScreen].forEach((item) => { item.hidden = item !== panel })
}

function startSelectedMap(map){
  saveManager.deleteSave()
  const saveData={...saveManager.createNewGame(),mapId:map.mapId}
  saveManager.write(saveData);mapProgressManager.select(map.mapId)
  audioManager.unlock();audioManager.preload()
  stateManager.transition(GameState.LOADING,{saveData,map})
}

function updateContinueButton() {
  const data = saveManager.load()
  const button = document.querySelector('#continue-button')
  const summary = document.querySelector('#save-summary')
  button.disabled = !data
  if (!data) {
    summary.textContent = '저장된 진행 상황 없음'
    return
  }
  const date = new Date(data.savedAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })
  const minutes = Math.floor(data.playTime / 60)
  summary.textContent = `${date} · 플레이 ${minutes}분`
}

function destroyGame() {
  game?.dispose()
  game = null
  gameScreen.hidden = true
  updateContinueButton()
}

function restartGame(){
  saveManager.deleteSave()
  const saveData=saveManager.createNewGame()
  stateManager.transition(GameState.MAIN_MENU)
  audioManager.unlock();audioManager.preload()
  stateManager.transition(GameState.LOADING,{saveData})
}

// 실제 DOM 전환은 상태 변경 구독자 한 곳에서만 처리합니다.
stateManager.subscribe(async ({ to, detail }) => {
  if (to === GameState.MAIN_MENU) {
    loadingScreen.hide()
    mapSelectRoot.hidden=true
    destroyGame()
    screen.hidden = false
    screen.classList.remove('game-settings-overlay')
    background.hidden = false
    setOnlyMenuPanel(mainMenu)
    document.querySelector('#new-game-button').focus()
  }

  if(to===GameState.MAP_SELECT){
    loadingScreen.hide();destroyGame();screen.hidden=true;background.hidden=false;mapSelectRoot.hidden=false;mapSelectUI.render()
    if(document.pointerLockElement)document.exitPointerLock()
  }

  if (to === GameState.SETTINGS) {
    settingsOrigin = detail.origin || GameState.MAIN_MENU
    screen.hidden = false
    background.hidden = settingsOrigin === GameState.PAUSED
    screen.classList.toggle('game-settings-overlay', settingsOrigin === GameState.PAUSED)
    setOnlyMenuPanel(settingsScreen)
    game?.hidePauseMenu()
  }

  if (to === GameState.CONTROLS) {
    screen.hidden = false
    background.hidden = false
    setOnlyMenuPanel(controlsScreen)
  }

  if (to === GameState.LOADING) {
    mapSelectRoot.hidden=true
    screen.hidden = true
    background.hidden = true
    gameScreen.hidden = true
    loadingScreen.show(() => stateManager.transition(GameState.PLAYING, detail))
  }

  if (to === GameState.PLAYING) {
    loadingScreen.hide()
    screen.hidden = true
    background.hidden = true
    gameScreen.hidden = false
    if (!game) {
      gameModulePromise ||= import('./game/Game.js')
      const { Game } = await gameModulePromise
      if (stateManager.state !== GameState.PLAYING || game) return
      game = new Game(gameScreen, {
        settingsManager, saveManager, audioManager, collectionManager, masteryManager, mapProgressManager, mapData:detail.map, saveData: detail.saveData,
        onPause: () => stateManager.transition(GameState.PAUSED),
        onResume: () => stateManager.transition(GameState.PLAYING),
        onSettings: () => stateManager.transition(GameState.SETTINGS, { origin: GameState.PAUSED }),
        onCollection: (options={}) => {
          if (!options.fromResult) game?.hidePauseMenu()
          collectionUI.open({ newIds: options.newIds || [], onClose: () => { if (!game?.isRunEnded) game?.showPauseMenu() } })
        },
        onRestart: () => restartGame(),
        onExit: () => stateManager.transition(GameState.MAP_SELECT),
      })
      game.start()
    }
  }

  if (to === GameState.PAUSED) {
    screen.hidden = true
    screen.classList.remove('game-settings-overlay')
    game?.showPauseMenu()
  }
})

document.querySelector('#new-game-button').textContent='START'
document.querySelector('#new-game-button').addEventListener('click',(event)=>{event.stopImmediatePropagation();stateManager.transition(GameState.MAP_SELECT)},{capture:true})
document.querySelector('#new-game-button').addEventListener('click', () => {
  if (saveManager.hasSave() && !window.confirm('기존 진행 상황을 삭제하고 새 게임을 시작하시겠습니까?')) return
  saveManager.deleteSave()
  const saveData = saveManager.createNewGame()
  audioManager.unlock(); audioManager.preload()
  stateManager.transition(GameState.LOADING, { saveData })
})

document.querySelector('#continue-button').addEventListener('click', () => {
  const saveData = saveManager.load()
  if (saveData) { audioManager.unlock(); audioManager.preload(); stateManager.transition(GameState.LOADING, { saveData }) }
})
document.querySelector('#settings-button').addEventListener('click', () => stateManager.transition(GameState.SETTINGS, { origin: GameState.MAIN_MENU }))
document.querySelector('#controls-button').addEventListener('click', () => stateManager.transition(GameState.CONTROLS))
document.querySelector('#collection-button').addEventListener('click', () => collectionUI.open())
document.querySelector('.controls-back').addEventListener('click', () => stateManager.transition(GameState.MAIN_MENU))
document.querySelector('#settings-menu').addEventListener('settings-back', () => {
  if (settingsOrigin === GameState.PAUSED) stateManager.transition(GameState.PAUSED)
  else stateManager.transition(GameState.MAIN_MENU)
})

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  if (stateManager.state === GameState.SETTINGS) {
    stateManager.transition(settingsOrigin === GameState.PAUSED ? GameState.PAUSED : GameState.MAIN_MENU)
  } else if (stateManager.state === GameState.CONTROLS) stateManager.transition(GameState.MAIN_MENU)
})

updateContinueButton()
if(import.meta.env.DEV){const flow=new URLSearchParams(location.search).get('runFlowTest');if(flow){const saveData=saveManager.createNewGame();audioManager.unlock();audioManager.preload();stateManager.transition(GameState.LOADING,{saveData})}}

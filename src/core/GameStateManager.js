export const GameState = Object.freeze({
  MAIN_MENU: 'MAIN_MENU',
  MAP_SELECT: 'MAP_SELECT',
  SETTINGS: 'SETTINGS',
  CONTROLS: 'CONTROLS',
  LOADING: 'LOADING',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
})

// 화면 상태 변경을 한 곳에서 관리하는 작은 상태 관리자입니다.
export class GameStateManager {
  constructor(initialState = GameState.MAIN_MENU) {
    this.state = initialState
    this.previousState = null
    this.listeners = new Set()
  }

  transition(nextState, detail = {}) {
    if (!Object.values(GameState).includes(nextState)) return
    const from = this.state
    this.previousState = from
    this.state = nextState
    this.listeners.forEach((listener) => listener({ from, to: nextState, detail }))
  }

  subscribe(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

const optionLabels = {
  maxFps: { 30: '30', 60: '60', 120: '120', 144: '144', unlimited: '제한 없음' },
  resolutionScale: { 50: '50%', 75: '75%', 100: '100%', 125: '125%' },
  graphicsQuality: { low: '낮음', medium: '중간', high: '높음' },
  shadows: { off: '끄기', low: '낮음', high: '높음' },
  sprintMode: { hold: '누르고 있기', toggle: '전환' },
  aimMode: { hold: '누르고 있기', toggle: '전환' },
  crouchMode: { hold: '누르고 있기', toggle: '전환' },
}

const definitions = {
  display: {
    label: '화면',
    fields: [
      ['fullscreen', '전체 화면', 'toggle'],
      ['maxFps', '최대 FPS', 'select', ['30', '60', '120', '144', 'unlimited']],
      ['resolutionScale', '해상도 스케일', 'select', ['50', '75', '100', '125']],
      ['graphicsQuality', '그래픽 품질', 'select', ['low', 'medium', 'high']],
      ['shadows', '그림자', 'select', ['off', 'low', 'high']],
      ['antialiasing', '안티앨리어싱', 'toggle'],
      ['fov', 'FOV', 'range', 60, 110, 1, ''],
      ['brightness', '밝기', 'range', 50, 150, 1, '%'],
      ['screenShake', '화면 흔들림', 'range', 0, 100, 1, '%'],
    ],
  },
  controls: {
    label: '조작',
    fields: [
      ['mouseSensitivity', '마우스 감도', 'range', 0.1, 2, 0.1, ''],
      ['aimSensitivity', '조준 감도 배율', 'range', 0.1, 1, 0.1, ''],
      ['verticalSensitivity', '수직 감도 배율', 'range', 0.1, 2, 0.1, ''],
      ['invertY', '마우스 Y축 반전', 'toggle'],
      ['sprintMode', '달리기 방식', 'select', ['hold', 'toggle']],
      ['aimMode', '조준 방식', 'select', ['hold', 'toggle']],
      ['crouchMode', '앉기 방식', 'select', ['hold', 'toggle']],
    ],
  },
  audio: {
    label: '오디오',
    fields: [
      ['master', '마스터', 'range', 0, 100, 1, '%'], ['music', '음악', 'range', 0, 100, 1, '%'],
      ['effects', '효과음', 'range', 0, 100, 1, '%'], ['weapons', '총기', 'range', 0, 100, 1, '%'],
      ['enemies', '적 효과음', 'range', 0, 100, 1, '%'], ['ui', 'UI 효과음', 'range', 0, 100, 1, '%'],
      ['muted', '전체 음소거', 'toggle'],
    ],
  },
  gameplay: {
    label: '게임플레이',
    fields: [
      ['showCrosshair', '조준점 표시', 'toggle'],
      ['crosshairSize', '조준점 크기', 'range', 8, 40, 1, 'px'],
      ['crosshairOpacity', '조준점 투명도', 'range', 0, 100, 1, '%'],
      ['hitIndicator', '피격 표시', 'toggle'], ['damageNumbers', '데미지 숫자', 'toggle'],
      ['enemyHealthBars', '적 체력바', 'toggle'], ['autoReload', '자동 재장전', 'toggle'],
      ['tutorialTips', '튜토리얼 팁', 'toggle'],
      ['showFps', '현재 FPS 표시', 'toggle'],
    ],
  },
}

export class SettingsMenu {
  constructor(container, manager) {
    this.container = container
    this.manager = manager
    this.activeTab = 'display'
    this.onInput = (event) => this.handleInput(event)
    this.onClick = (event) => this.handleClick(event)
    container.addEventListener('input', this.onInput)
    container.addEventListener('change', this.onInput)
    container.addEventListener('click', this.onClick)
    this.render()
  }

  render() {
    const tabs = Object.entries(definitions).map(([id, tab]) =>
      `<button class="settings-tab ${id === this.activeTab ? 'is-active' : ''}" data-tab="${id}" type="button">${tab.label}</button>`,
    ).join('')

    this.container.innerHTML = `
      <div class="settings-tabs" role="tablist" aria-label="설정 종류">${tabs}</div>
      <div class="settings-fields">${this.renderFields()}</div>
      <div class="settings-actions">
        <button class="settings-reset" type="button">기본값으로 초기화</button>
        <button class="menu-button settings-back" type="button">← 뒤로 가기</button>
      </div>`
  }

  renderFields() {
    return definitions[this.activeTab].fields.map((field) => this.renderField(field)).join('')
  }

  renderField([key, label, type, ...options]) {
    const value = this.manager.get(this.activeTab, key)
    let control = ''
    if (type === 'toggle') {
      control = `<button class="setting-toggle ${value ? 'is-on' : ''}" data-key="${key}" type="button" role="switch" aria-checked="${value}"><span>${value ? '켜기' : '끄기'}</span></button>`
    } else if (type === 'select') {
      control = `<select data-key="${key}">${options[0].map((item) => `<option value="${item}" ${String(value) === item ? 'selected' : ''}>${optionLabels[key][item]}</option>`).join('')}</select>`
    } else {
      const [min, max, step, suffix] = options
      control = `<div class="setting-range"><input data-key="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output>${this.formatValue(value, step, suffix)}</output></div>`
    }
    return `<div class="settings-row"><label>${label}</label>${control}</div>`
  }

  formatValue(value, step, suffix) {
    return `${Number(step) < 1 ? Number(value).toFixed(1) : value}${suffix}`
  }

  handleInput(event) {
    const input = event.target.closest('input, select')
    if (!input?.dataset.key) return
    const numeric = input.type === 'range'
    this.manager.set(this.activeTab, input.dataset.key, numeric ? Number(input.value) : input.value)
    if (numeric) input.nextElementSibling.textContent = this.formatValue(input.value, input.step, definitions[this.activeTab].fields.find((field) => field[0] === input.dataset.key)[6])
  }

  async handleClick(event) {
    const tab = event.target.closest('[data-tab]')
    if (tab) {
      this.activeTab = tab.dataset.tab
      this.render()
      return
    }
    const toggle = event.target.closest('.setting-toggle')
    if (toggle) {
      const key = toggle.dataset.key
      const value = !this.manager.get(this.activeTab, key)
      this.manager.set(this.activeTab, key, value)
      if (key === 'fullscreen') await this.setFullscreen(value)
      this.render()
      return
    }
    if (event.target.closest('.settings-reset')) {
      this.manager.reset()
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
      this.render()
      return
    }
    if (event.target.closest('.settings-back')) this.container.dispatchEvent(new CustomEvent('settings-back', { bubbles: true }))
  }

  async setFullscreen(enabled) {
    try {
      if (enabled && !document.fullscreenElement) await document.documentElement.requestFullscreen()
      if (!enabled && document.fullscreenElement) await document.exitFullscreen()
    } catch {
      // 브라우저가 전체 화면을 거부하면 표시값도 실제 상태로 되돌립니다.
      this.manager.set('display', 'fullscreen', Boolean(document.fullscreenElement))
    }
  }
}

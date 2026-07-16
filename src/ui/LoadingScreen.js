const tips = [
  '헤드샷은 더 큰 피해를 줍니다.',
  '달리는 동안에는 정확도가 감소합니다.',
  '재장전할 때 주변을 확인하세요.',
  '레벨업 보상은 신중하게 선택하세요.',
]

export class LoadingScreen {
  constructor(container) {
    this.container = container
    this.timer = null
  }

  show(onComplete) {
    const tip = tips[Math.floor(Math.random() * tips.length)]
    this.container.innerHTML = `
      <section class="loading-screen" aria-live="polite">
        <div class="loading-orbit" aria-hidden="true"></div>
        <p class="eyebrow">ENTER THE UNKNOWN</p><h1>Rps</h1>
        <p class="loading-label">LOADING <output>0%</output></p>
        <div class="loading-progress"><span></span></div>
        <p class="loading-tip"><b>TIP</b> ${tip}</p>
      </section>`
    this.container.hidden = false

    const startedAt = performance.now()
    const output = this.container.querySelector('output')
    const bar = this.container.querySelector('.loading-progress span')
    const update = (now) => {
      const elapsed = now - startedAt
      // 에셋이 적은 현재 단계에서는 최소 0.8초 동안 자연스럽게 진행합니다.
      const progress = Math.min(100, Math.round((elapsed / 800) * 100))
      output.value = `${progress}%`
      bar.style.width = `${progress}%`
      if (progress < 100) this.timer = requestAnimationFrame(update)
      else this.timer = setTimeout(onComplete, 120)
    }
    this.timer = requestAnimationFrame(update)
  }

  hide() {
    cancelAnimationFrame(this.timer)
    clearTimeout(this.timer)
    this.container.hidden = true
    this.container.innerHTML = ''
  }
}

import { STEPS, STEP_COUNT } from './steps.js'
import { loadVessels } from './models.js'
import { Stage } from './stage.js'

const els = {
  app: document.getElementById('app'),
  canvas: document.getElementById('scene'),
  stage: document.getElementById('stage'),
  stageFallback: document.getElementById('stage-fallback'),
  cover: document.getElementById('cover'),
  steps: document.getElementById('steps'),
  stepNumber: document.getElementById('step-number'),
  stepKicker: document.getElementById('step-kicker'),
  stepTitle: document.getElementById('step-title'),
  stepBody: document.getElementById('step-body'),
  stepTipText: document.getElementById('step-tip-text'),
  counterNow: document.getElementById('counter-now'),
  rail: document.getElementById('rail'),
  hud: document.getElementById('hud'),
  prev: document.getElementById('prev'),
  next: document.getElementById('next'),
  progress: document.getElementById('progress'),
  live: document.getElementById('live'),
  start: document.getElementById('start'),
  loader: document.getElementById('loader'),
  loaderLabel: document.getElementById('loader-label'),
  loaderBar: document.getElementById('loader-bar'),
  loaderPct: document.getElementById('loader-pct'),
  toast: document.getElementById('toast'),
  toastText: document.getElementById('toast-text'),
  toastClose: document.getElementById('toast-close'),
  credits: document.getElementById('credits'),
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const PAD = (value) => String(value).padStart(2, '0')

let stage = null
let current = 0
let lastNav = 0
let panelTimer = 0
let toastTimer = 0

/* ------------------------------------------------------------------ rail */

function buildRail() {
  const fragment = document.createDocumentFragment()
  STEPS.forEach((step, index) => {
    if (index === 0) return
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.step = String(index)
    button.setAttribute('aria-label', `Ir al paso ${index}: ${step.title}`)
    button.innerHTML = `
      <span class="rail__label">${escapeHtml(step.label)}</span>
      <span class="rail__num">${PAD(index)}</span>
      <span class="rail__tick" aria-hidden="true"></span>
    `
    button.addEventListener('click', () => goTo(index))
    fragment.append(button)
  })
  els.rail.append(fragment)
}

/* --------------------------------------------------------- render / state */

function setStepUI(index, { instant = false } = {}) {
  const onCover = index === 0
  document.body.dataset.view = onCover ? 'cover' : 'step'

  els.cover.hidden = !onCover
  els.steps.hidden = onCover
  els.hud.hidden = onCover
  els.counterNow.textContent = onCover ? '00' : PAD(index)

  for (const button of els.rail.querySelectorAll('button')) {
    const isCurrent = Number(button.dataset.step) === index
    if (isCurrent) button.setAttribute('aria-current', 'step')
    else button.removeAttribute('aria-current')
  }

  const progress = onCover ? 0 : (index / STEP_COUNT) * 100
  els.progress.style.width = `${progress}%`

  if (onCover) {
    els.live.textContent = ''
    updateHash(0)
    return
  }

  const step = STEPS[index]
  els.next.querySelector('.btn__label').textContent =
    index === STEP_COUNT ? 'Volver al inicio' : 'Siguiente'
  els.next.setAttribute(
    'aria-label',
    index === STEP_COUNT ? 'Volver a la portada' : 'Ir al paso siguiente',
  )

  const paint = () => {
    els.stepNumber.textContent = PAD(index)
    els.stepKicker.textContent = step.kicker
    els.stepTitle.textContent = step.title
    els.stepBody.textContent = step.body
    els.stepTipText.textContent = step.tip
    els.steps.dataset.step = step.id
  }

  window.clearTimeout(panelTimer)
  if (instant || prefersReducedMotion.matches) {
    els.steps.classList.remove('is-changing')
    paint()
  } else {
    els.steps.classList.add('is-changing')
    panelTimer = window.setTimeout(() => {
      paint()
      els.steps.classList.remove('is-changing')
    }, 170)
  }

  els.live.textContent = `Paso ${index} de ${STEP_COUNT}: ${step.title}`
  updateHash(index)
}

function updateHash(index) {
  const nextHash = index === 0 ? ' ' : `#paso-${index}`
  const currentHash = window.location.hash
  if (index === 0 && (currentHash === '' || currentHash === '#')) return
  if (currentHash === nextHash) return
  try {
    history.replaceState(null, '', index === 0 ? window.location.pathname + window.location.search : nextHash)
  } catch {
    /* file:// puede bloquear replaceState; no es crítico */
  }
}

function goTo(index, { instant = false } = {}) {
  const target = Math.max(0, Math.min(STEP_COUNT, index))
  if (target === current && !instant) return

  current = target
  lastNav = performance.now()
  setStepUI(target, { instant })
  stage?.setStep(target, { immediate: instant })
}

/* ---------------------------------------------------------------- loader */

function setLoading(progress) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100)
  els.loaderBar.style.width = `${pct}%`
  els.loaderPct.textContent = `${pct}%`
  els.loaderLabel.textContent =
    pct >= 100 ? 'Preparando la mesa' : 'Cargando mate y termo'
}

function finishLoading() {
  setLoading(1)
  window.setTimeout(() => {
    els.loader.classList.add('is-done')
    els.loader.setAttribute('aria-hidden', 'true')
    window.setTimeout(() => {
      els.loader.hidden = true
    }, 560)
  }, 220)
}

function showToast(message, duration = 9000) {
  els.toastText.textContent = message
  els.toast.hidden = false
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    els.toast.hidden = true
  }, duration)
}

/* ------------------------------------------------------------------- boot */

function readHashStep() {
  const match = /#paso-(\d)/.exec(window.location.hash)
  if (!match) return 0
  const index = Number(match[1])
  return Number.isFinite(index) ? Math.max(0, Math.min(STEP_COUNT, index)) : 0
}

async function boot() {
  buildRail()

  current = readHashStep()
  setStepUI(current, { instant: true })

  try {
    stage = new Stage(els.canvas)
    stage.setStep(current, { immediate: true })
    stage.start()
  } catch (error) {
    console.warn('[mate] WebGL no disponible:', error)
    els.canvas.hidden = true
    els.stageFallback.hidden = false
    finishLoading()
    showToast('No pudimos iniciar la escena 3D. El manual funciona igual paso a paso.')
    return
  }

  const handleContextLost = (event) => {
    event.preventDefault()
    stage?.stop()
    els.canvas.hidden = true
    els.stageFallback.hidden = false
    showToast('La escena 3D se interrumpió. Podés seguir leyendo y navegando los pasos.')
  }
  els.canvas.addEventListener('webglcontextlost', handleContextLost, false)
  window.addEventListener('webglcontextlost', handleContextLost, false)

  setLoading(0.04)

  try {
    const { mate, termo, failures } = await loadVessels({ onProgress: setLoading })
    stage.setData({ mate, termo })
    stage.setStep(current, { immediate: true })
    finishLoading()

    if (failures.length > 0) {
      const names = failures.map((failure) => failure.file).join(' y ')
      showToast(
        `No encontramos ${names} en /models. Mostramos una vista esquemática para que el manual siga funcionando.`,
      )
      console.warn('[mate] Archivos faltantes:', failures)
    }
  } catch (error) {
    console.error('[mate] Error inesperado al cargar los modelos:', error)
    finishLoading()
    showToast('Hubo un problema al cargar los modelos 3D. El manual sigue disponible.')
  }
}

/* ------------------------------------------------------------- navegación */

els.start.addEventListener('click', () => goTo(1))

els.next.addEventListener('click', () => {
  if (current >= STEP_COUNT) goTo(0)
  else goTo(current + 1)
})

els.prev.addEventListener('click', () => goTo(current - 1))

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const tag = event.target?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

  if (event.key === 'ArrowRight' || event.key === 'PageDown') {
    event.preventDefault()
    if (current < STEP_COUNT) goTo(current + 1)
  } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
    event.preventDefault()
    if (current > 0) goTo(current - 1)
  } else if (event.key === 'Home' && current !== 0) {
    event.preventDefault()
    goTo(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    goTo(STEP_COUNT)
  }
})

/* Rueda: solo desktop, con umbral y enfriamiento para no saltar pasos. */
let wheelAccumulator = 0
window.addEventListener(
  'wheel',
  (event) => {
    if (window.innerWidth < 900) return
    if (document.documentElement.scrollHeight > window.innerHeight + 4) return
    if (Math.abs(event.deltaY) < 4) return
    const now = performance.now()
    wheelAccumulator += event.deltaY
    if (now - lastNav < 750) return
    if (Math.abs(wheelAccumulator) < 28) return

    const direction = Math.sign(wheelAccumulator)
    wheelAccumulator = 0
    if (direction > 0 && current < STEP_COUNT) goTo(current + 1)
    else if (direction < 0 && current > 0) goTo(current - 1)
  },
  { passive: true },
)

/* Swipe horizontal en mobile sobre la escena. */
let touchStart = null
els.stage.addEventListener(
  'touchstart',
  (event) => {
    if (event.touches.length !== 1) return
    const touch = event.touches[0]
    touchStart = { x: touch.clientX, y: touch.clientY, time: performance.now() }
  },
  { passive: true },
)
els.stage.addEventListener(
  'touchend',
  (event) => {
    if (!touchStart) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - touchStart.x
    const dy = touch.clientY - touchStart.y
    const elapsed = performance.now() - touchStart.time
    touchStart = null
    if (elapsed > 900) return
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    if (dx < 0 && current < STEP_COUNT) goTo(current + 1)
    else if (dx > 0 && current > 0) goTo(current - 1)
  },
  { passive: true },
)

els.credits.addEventListener('click', () => {
  showToast(
    'Modelos 3D: «Mate argentino» de fer... (CC BY 4.0) y «Modified Thermos» de Console Art Cybernetic, vía Sketchfab. Escena, agua y tipografía armadas para este manual.',
    14000,
  )
})

els.toastClose.addEventListener('click', () => {
  els.toast.hidden = true
  window.clearTimeout(toastTimer)
})

window.addEventListener('hashchange', () => {
  const index = readHashStep()
  if (index !== current) goTo(index, { instant: false })
})


/* Debug útil y no invasivo para QA visual */
window.__mateManual = {
  goTo,
  get current() {
    return current
  },
  get stage() {
    return stage
  },
}

boot()

/* ------------------------------------------------------------------ utils */

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

import { loadVessels } from './models.js'
import { Stage } from './stage.js'

const els = {
  app: document.getElementById('app'),
  canvas: document.getElementById('scene'),
  stage: document.getElementById('stage'),
  stageFallback: document.getElementById('stage-fallback'),
  story: document.getElementById('story'),
  loader: document.getElementById('loader'),
  loaderLabel: document.getElementById('loader-label'),
  loaderBar: document.getElementById('loader-bar'),
  loaderPct: document.getElementById('loader-pct'),
  toast: document.getElementById('toast'),
  toastText: document.getElementById('toast-text'),
  toastClose: document.getElementById('toast-close'),
  credits: document.getElementById('credits'),
}

const CHAPTERS = 7 // portada + 6 gestos
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

let stage = null
let scrollY = 0
let maxScroll = 0
let lastToast = 0
let toastTimer = 0
let hasRevealed = false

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
  const now = Date.now()
  if (now - lastToast < 4000) return // anti-spam
  lastToast = now
  els.toastText.textContent = message
  els.toast.hidden = false
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    els.toast.hidden = true
  }, duration)
}

function measureScroll() {
  const story = els.story
  const doc = document.documentElement
  const storyTop = story.offsetTop
  const storyHeight = story.offsetHeight
  const viewport = window.innerHeight
  maxScroll = storyTop + storyHeight - viewport
  if (maxScroll < 0) maxScroll = 0
}

function onScroll() {
  scrollY = window.scrollY
  const progress = maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0
  const phase = progress * (CHAPTERS - 1)

  // reveal body classes
  if (!hasRevealed && progress > 0.02) {
    hasRevealed = true
    document.body.classList.add('has-reveal')
  }
  document.body.classList.toggle('is-scrolled', progress > 0.08)

  // actualizar fase de la escena
  stage?.setPhase(phase)

  // visibilidad de capítulos (IntersectionObserver fallback simple)
  const chapters = document.querySelectorAll('[data-chapter]')
  chapters.forEach((chapter, index) => {
    const rect = chapter.getBoundingClientRect()
    const isVisible = rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.15
    chapter.classList.toggle('is-visible', isVisible)
  })
}

function onResize() {
  measureScroll()
  onScroll()
}

async function boot() {
  try {
    stage = new Stage(els.canvas)
    stage.setPhase(0, { immediate: true })
    stage.start()
  } catch (error) {
    console.warn('[mate] WebGL no disponible:', error)
    els.canvas.hidden = true
    els.stageFallback.hidden = false
    finishLoading()
    showToast('No pudimos iniciar la escena 3D. El manual sigue funcionando como texto.')
    return
  }

  window.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    els.canvas.hidden = true
    els.stageFallback.hidden = false
    showToast('La escena 3D se interrumpió. Podés seguir leyendo el manual.')
  })

  setLoading(0.04)

  try {
    const { mate, termo, failures } = await loadVessels({ onProgress: setLoading })
    stage.setData({ mate, termo })
    stage.setPhase(0, { immediate: true })
    finishLoading()

    if (failures.length > 0) {
      const names = failures.map((f) => f.file).join(' y ')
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

  // medición inicial + listener
  measureScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })

  // créditos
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
}

boot()

/* ------------------------------------------------------------------ utils */

/* nada más */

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
  start: document.getElementById('start'),
  restart: document.getElementById('restart'),
  prev: document.getElementById('prev'),
  next: document.getElementById('next'),
  dotRail: document.getElementById('dot-rail'),
}

const CHAPTERS = 7 // 7 vistas: 0..6
const CHAPTER_IDS = ['hero', 'yerba', 'montanita', 'agua', 'bombilla', 'cebar', 'compartir']

let stage = null
let scrollY = 0
let maxScroll = 0
let lastToast = 0
let toastTimer = 0
let rafId = null

function setLoading(progress) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100)
  els.loaderBar.style.width = `${pct}%`
  els.loaderPct.textContent = `${pct}%`
  els.loaderLabel.textContent =
    pct >= 100 ? 'Preparando la escena' : 'Cargando mate y termo'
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
  if (now - lastToast < 4000) return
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

function buildDotRail() {
  const frag = document.createDocumentFragment()
  CHAPTER_IDS.forEach((id, index) => {
    const btn = document.createElement('span')
    btn.className = 'dot-rail__dot'
    btn.dataset.index = String(index)
    btn.setAttribute('role', 'button')
    btn.setAttribute('tabindex', '0')
    btn.setAttribute('aria-label', `Ir a ${id}`)
    btn.addEventListener('click', () => scrollToChapter(index))
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        scrollToChapter(index)
      }
    })
    frag.appendChild(btn)
  })
  els.dotRail.appendChild(frag)
}

function scrollToChapter(index) {
  const chapter = document.getElementById(CHAPTER_IDS[index])
  if (!chapter) return
  const targetY = chapter.offsetTop
  window.scrollTo({ top: targetY, behavior: 'smooth' })
}

function updateDotRail(activeIndex) {
  const dots = els.dotRail.querySelectorAll('.dot-rail__dot')
  dots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === activeIndex)
    dot.setAttribute('aria-current', i === activeIndex ? 'true' : 'false')
  })
}

function updateBottomNav(activeIndex) {
  els.prev.disabled = activeIndex === 0
  els.next.disabled = activeIndex === CHAPTERS - 1
  els.prev.textContent = activeIndex === 0 ? '↑ Anterior' : '↑ Anterior'
  els.next.textContent = activeIndex === CHAPTERS - 1 ? 'Otra ronda ↓' : 'Seguí bajando ↓'
}

function onScroll() {
  scrollY = window.scrollY
  const progress = maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0
  const phase = progress * (CHAPTERS - 1)
  const activeIndex = Math.min(CHAPTERS - 1, Math.round(phase))

  // actualizar fase de la escena (continua)
  stage?.setPhase(phase)

  // visibilidad de capítulos (IntersectionObserver fallback simple)
  const chapters = document.querySelectorAll('[data-chapter]')
  chapters.forEach((chapter, index) => {
    const rect = chapter.getBoundingClientRect()
    const isVisible = rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.15
    chapter.classList.toggle('is-visible', isVisible)
  })

  // dot rail y bottom nav
  updateDotRail(activeIndex)
  updateBottomNav(activeIndex)

  // fondo oscuro en la última vista
  document.body.classList.toggle('is-dark', activeIndex === CHAPTERS - 1)

  // scroll hint
  document.body.classList.toggle('is-scrolled', progress > 0.05)
}

function onResize() {
  measureScroll()
  onScroll()
}

function handlePrev() {
  const active = Math.round(stage?.phaseTarget ?? 0)
  if (active > 0) scrollToChapter(active - 1)
}

function handleNext() {
  const active = Math.round(stage?.phaseTarget ?? 0)
  if (active < CHAPTERS - 1) {
    scrollToChapter(active + 1)
  } else {
    // otra ronda: volver al inicio
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

async function boot() {
  buildDotRail()

  try {
    stage = new Stage(els.canvas)
    stage.setPhase(0, { immediate: true })
    stage.start()
  } catch (error) {
    console.warn('[ritual] WebGL no disponible:', error)
    els.canvas.hidden = true
    els.stageFallback.hidden = false
    finishLoading()
    showToast('No pudimos iniciar la escena 3D. El ritual sigue funcionando como texto.')
    return
  }

  window.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    els.canvas.hidden = true
    els.stageFallback.hidden = false
    showToast('La escena 3D se interrumpió. Podés seguir leyendo el ritual.')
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
        `No encontramos ${names} en /models. Mostramos una vista esquemática para que el ritual siga funcionando.`,
      )
      console.warn('[ritual] Archivos faltantes:', failures)
    }
  } catch (error) {
    console.error('[ritual] Error inesperado al cargar los modelos:', error)
    finishLoading()
    showToast('Hubo un problema al cargar los modelos 3D. El ritual sigue disponible.')
  }

  measureScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })

  // botones
  els.start.addEventListener('click', () => scrollToChapter(1))
  els.restart.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
  els.prev.addEventListener('click', handlePrev)
  els.next.addEventListener('click', handleNext)

  // teclado: flechas arriba/abajo
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault()
      handleNext()
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault()
      handlePrev()
    } else if (e.key === 'Home') {
      e.preventDefault()
      scrollToChapter(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      scrollToChapter(CHAPTERS - 1)
    }
  }, { passive: false })

  // toast close
  els.toastClose.addEventListener('click', () => {
    els.toast.hidden = true
    window.clearTimeout(toastTimer)
  })

  // initial
  onScroll()
  window.__mateManual = { stage }
}

boot()

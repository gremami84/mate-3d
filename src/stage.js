import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { WaterJet } from './water.js'

/**
 * Coreografía continua. Cada pose es un hito del scroll (portada + 6 gestos);
 * entre hitos se interpola con una curva suave, así el movimiento acompaña
 * al scroll en lugar de saltar.
 *
 * Un solo mate en toda la escena. El termo entra, se inclina y se retira.
 */
const POSES_DESKTOP = [
  {
    camera: { pos: [0.15, 1.55, 3.8], look: [0.05, 0.7, 0] },
    mate: { pos: [-0.5, 0, 0.25], rot: [0, -0.3, 0] },
    termo: { pos: [0.8, 0, -0.6], rot: [0, 0.24, 0] },
  },
  {
    camera: { pos: [0.55, 1.3, 3.15], look: [0.1, 0.56, 0] },
    mate: { pos: [-0.12, 0, 0.22], rot: [0, 0.12, 0] },
    termo: { pos: [0.64, 0, -1.35], rot: [0, 0.25, 0] },
  },
  {
    camera: { pos: [-0.62, 1.45, 3.25], look: [0.1, 0.6, 0] },
    mate: { pos: [-0.1, 0, 0.18], rot: [0, -0.55, 0.12] },
    termo: { pos: [0.85, 0, -1.2], rot: [0, 0.2, 0] },
  },
  {
    camera: { pos: [0.55, 1.85, 4.0], look: [0.15, 0.75, 0] },
    mate: { pos: [0.25, 0, 0.15], rot: [0, 0.2, -0.08] },
    // el termo queda arriba y a la izquierda, con el pico fuera de la boca
    termo: { pos: [-0.55, 0.55, 0.1], rot: [0, 0.02, -1.02] },
  },
  {
    camera: { pos: [-0.65, 1.2, 3.35], look: [0.1, 0.6, 0] },
    mate: { pos: [0.05, 0, 0.2], rot: [0, 0.5, -0.12] },
    termo: { pos: [0.64, 0, -1.35], rot: [0, 0.2, 0] },
  },
  {
    camera: { pos: [-0.5, 1.7, 3.95], look: [0.1, 0.78, 0] },
    mate: { pos: [0.3, 0, 0.1], rot: [0, -0.1, 0.06] },
    termo: { pos: [-0.62, 0.58, 0.08], rot: [0, 0, -1.05] },
  },
  {
    camera: { pos: [0.15, 1.5, 4.1], look: [0.15, 0.62, 0] },
    mate: { pos: [0.05, 0, 0.25], rot: [0, 0.3, 0] },
    termo: { pos: [1.0, 0, -1.6], rot: [0, 0.2, 0] },
  },
]

/**
 * Portrait: el encuadre es vertical y la hoja de papel tapa el 40 % inferior.
 * El termo se inclina hacia la cámara (eje X) para no cruzar el cuerpo por
 * delante de la boca del mate.
 */
const POSES_COMPACT = [
  {
    camera: { pos: [0.15, 1.3, 5.3], look: [0.0, 0.25, 0] },
    mate: { pos: [0.05, 0, 0.25], rot: [0, -0.12, 0] },
    termo: { pos: [-0.55, 0, -1.5], rot: [0, 0.12, 0] },
  },
  {
    camera: { pos: [0.3, 1.15, 4.8], look: [0.02, 0.18, 0.05] },
    mate: { pos: [-0.02, 0, 0.25], rot: [0, 0.06, 0] },
    termo: { pos: [-0.5, 0, -1.6], rot: [0, 0.15, 0] },
  },
  {
    camera: { pos: [-0.3, 1.25, 4.8], look: [0.02, 0.2, 0.05] },
    mate: { pos: [-0.02, 0, 0.22], rot: [0, -0.5, 0.16] },
    termo: { pos: [-0.55, 0, -1.5], rot: [0, 0.12, 0] },
  },
  {
    camera: { pos: [0.35, 1.5, 4.9], look: [0.08, 0.5, 0.05] },
    mate: { pos: [0.2, 0, 0.3], rot: [0, 0.15, -0.05] },
    termo: { pos: [-0.2, 0.7, -0.4], rot: [1.0, 0, -0.12] },
  },
  {
    camera: { pos: [-0.35, 1.0, 4.6], look: [0.0, 0.15, 0.05] },
    mate: { pos: [0.0, 0, 0.25], rot: [0, 0.5, -0.1] },
    termo: { pos: [-0.55, 0, -1.5], rot: [0, 0.12, 0] },
  },
  {
    camera: { pos: [0.3, 1.45, 4.9], look: [0.05, 0.42, 0.05] },
    mate: { pos: [0.2, 0, 0.3], rot: [0, -0.05, 0.05] },
    termo: { pos: [-0.15, 0.72, -0.3], rot: [1.02, 0, -0.06] },
  },
  {
    camera: { pos: [0.15, 1.4, 5.2], look: [0.05, 0.3, 0] },
    mate: { pos: [0.05, 0, 0.3], rot: [0, 0.28, 0] },
    termo: { pos: [0.65, 0, -1.6], rot: [0, 0.2, 0] },
  },
]

const POSE_COUNT = POSES_DESKTOP.length

const damp = (current, target, lambda, dt) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))

const smoothstep = (edge0, edge1, value) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

const lerp = (a, b, t) => a + (b - a) * t

export class Stage {
  constructor(canvas) {
    this.canvas = canvas
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    this._onReducedMotionChange = (event) => {
      this.reducedMotion = event.matches
    }
    this.reducedMotionQuery.addEventListener?.('change', this._onReducedMotionChange)

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.02
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30)
    this.camera.position.set(0, 1.5, 3.8)

    this.clock = new THREE.Clock()
    this.elapsed = 0
    this.phase = 0
    this.phaseTarget = 0
    this.ready = false
    this.running = false
    this.visible = true
    this.compact = false
    this.framingOffset = -0.56
    this.distanceScale = 1

    this.mateState = { pos: new THREE.Vector3(), rot: new THREE.Vector3() }
    this.mateTarget = { pos: new THREE.Vector3(), rot: new THREE.Vector3() }
    this.thermoState = { pos: new THREE.Vector3(), rot: new THREE.Vector3() }
    this.thermoTarget = { pos: new THREE.Vector3(), rot: new THREE.Vector3() }
    this.lookCurrent = new THREE.Vector3(0.1, 0.7, 0)
    this.lookTarget = new THREE.Vector3(0.1, 0.7, 0)
    this.cameraBase = new THREE.Vector3(0.2, 1.5, 3.8)
    this.pointer = { x: 0, y: 0 }
    this.pointerSmooth = { x: 0, y: 0 }

    this._spout = new THREE.Vector3()
    this._mouth = new THREE.Vector3()

    this._buildLights()
    this._buildFloor()

    this.water = new WaterJet({ color: 0xb6cdb8 })
    this.scene.add(this.water.group)

    this._onResize = this._onResize.bind(this)
    this._onPointerMove = this._onPointerMove.bind(this)
    this._onPointerLeave = this._onPointerLeave.bind(this)
    this._loop = this._loop.bind(this)
    this._onVisibilityChange = this._onVisibilityChange.bind(this)

    this._observeSize()
    this._onResize()
    this.setPhase(0, { immediate: true })

    if (!this.reducedMotion) {
      window.addEventListener('pointermove', this._onPointerMove, { passive: true })
      window.addEventListener('pointerdown', this._onPointerMove, { passive: true })
      window.addEventListener('pointerleave', this._onPointerLeave)
    }
    document.addEventListener('visibilitychange', this._onVisibilityChange)
  }

  /* ---------------------------------------------------------------- setup */

  _buildLights() {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const envScene = new RoomEnvironment()
    const envTexture = pmrem.fromScene(envScene, 0.04).texture
    this.scene.environment = envTexture
    this.scene.environmentIntensity = 0.55
    pmrem.dispose()
    envScene.dispose?.()

    const hemi = new THREE.HemisphereLight(0xfff3df, 0xb49f80, 1.05)
    this.scene.add(hemi)

    const key = new THREE.DirectionalLight(0xfff2dc, 2.45)
    key.position.set(2.6, 5.2, 3.4)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -3.4
    key.shadow.camera.right = 3.4
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -1.4
    key.shadow.camera.near = 0.5
    key.shadow.camera.far = 14
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    key.shadow.radius = 4
    this.scene.add(key)

    const fill = new THREE.DirectionalLight(0xa9bfcc, 0.85)
    fill.position.set(-3.6, 2.4, 2.6)
    this.scene.add(fill)

    const rim = new THREE.DirectionalLight(0xffd6a8, 1.15)
    rim.position.set(-1.2, 2.2, -3.8)
    this.scene.add(rim)
  }

  _buildFloor() {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ color: 0x2c1e13, opacity: 0.17 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.002
    floor.receiveShadow = true
    this.scene.add(floor)
  }

  _observeSize() {
    const parent = this.canvas.parentElement ?? this.canvas
    this._resizeObserver = new ResizeObserver(() => this._onResize())
    this._resizeObserver.observe(parent)
    window.addEventListener('resize', this._onResize)
  }

  _onResize() {
    const parent = this.canvas.parentElement ?? this.canvas
    const width = Math.max(1, parent.clientWidth)
    const height = Math.max(1, parent.clientHeight)
    this.viewport = { width, height }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height, false)

    const aspect = width / height
    this.camera.aspect = aspect
    this.compact = aspect < 1.2
    this.camera.fov = this.compact ? 34 : 32

    if (this.compact) {
      this.framingOffset = 0
      this.distanceScale = 1
    } else if (aspect > 1.9) {
      // landscape de teléfono: el texto vive en la franja izquierda
      this.framingOffset = -0.95
      this.distanceScale = 1
    } else if (aspect < 1.45) {
      this.framingOffset = -0.62
      this.distanceScale = 1.18
    } else {
      this.framingOffset = -0.56
      this.distanceScale = 1
    }

    this.camera.updateProjectionMatrix()
    this.setPhase(this.phaseTarget, { immediate: true })
  }

  /* ---------------------------------------------------------------- data */

  setData({ mate, termo }) {
    this.mate = mate
    this.thermo = termo

    this.matePivot = mate.pivot
    this.thermoPivot = termo.pivot
    this.scene.add(this.matePivot, this.thermoPivot)

    this.shadowMate = this._buildContactShadow(this.matePivot, mate.radius ?? 0.36, 0.34)
    this.shadowThermo = this._buildContactShadow(
      this.thermoPivot,
      (termo.radius ?? 0.2) * 1.15,
      0.34,
    )

    this.ready = true
    this.setPhase(this.phaseTarget, { immediate: true })
  }

  _buildContactShadow(parent, radius, opacity) {
    if (!this._shadowTexture) this._shadowTexture = createShadowTexture()
    const size = Math.max(0.7, radius * 5.2)
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size * 0.8),
      new THREE.MeshBasicMaterial({
        map: this._shadowTexture,
        transparent: true,
        opacity,
        depthWrite: false,
        color: 0x3a2718,
      }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(parent.position.x, 0.003, parent.position.z)
    mesh.renderOrder = 2
    this.scene.add(mesh)
    return mesh
  }

  /* -------------------------------------------------------------- scroll */

  /**
   * Recibe la fase continua: 0 = portada, 6 = último gesto.
   */
  setPhase(phase, { immediate = false } = {}) {
    const poses = this.compact ? POSES_COMPACT : POSES_DESKTOP
    const clamped = Math.min(POSE_COUNT - 1, Math.max(0, phase))
    this.phaseTarget = clamped

    const index = Math.min(Math.floor(clamped), POSE_COUNT - 2)
    const raw = clamped - index
    const t = raw * raw * (3 - 2 * raw)
    const from = poses[index]
    const to = poses[index + 1]

    this.cameraBase.set(
      lerp(from.camera.pos[0], to.camera.pos[0], t),
      lerp(from.camera.pos[1], to.camera.pos[1], t),
      lerp(from.camera.pos[2], to.camera.pos[2], t),
    )
    this.lookTarget.set(
      lerp(from.camera.look[0], to.camera.look[0], t),
      lerp(from.camera.look[1], to.camera.look[1], t),
      lerp(from.camera.look[2], to.camera.look[2], t),
    )

    setPose(this.mateTarget, from.mate, to.mate, t)
    setPose(this.thermoTarget, from.termo, to.termo, t)

    this.water.setIntensity(waterAt(clamped))

    if (immediate) {
      this.phase = clamped
      this.mateState.pos.copy(this.mateTarget.pos)
      this.mateState.rot.copy(this.mateTarget.rot)
      this.thermoState.pos.copy(this.thermoTarget.pos)
      this.thermoState.rot.copy(this.thermoTarget.rot)
      this.lookCurrent.copy(this.lookTarget)
      this.camera.position.copy(this.cameraBase)
      this.camera.position.z = this.cameraBase.z * this.distanceScale
      this.camera.position.x = this.cameraBase.x + this.framingOffset
      this._applyTransforms()
    }
  }

  _applyTransforms() {
    if (!this.ready) return

    this.matePivot.position.copy(this.mateState.pos)
    this.matePivot.rotation.set(
      this.mateState.rot.x,
      this.mateState.rot.y,
      this.mateState.rot.z,
    )

    this.thermoPivot.position.copy(this.thermoState.pos)
    this.thermoPivot.rotation.set(
      this.thermoState.rot.x,
      this.thermoState.rot.y,
      this.thermoState.rot.z,
    )
  }

  /* ---------------------------------------------------------------- loop */

  start() {
    if (this.running) return
    this.running = true
    this.clock.start()
    this._frame = requestAnimationFrame(this._loop)
  }

  stop() {
    this.running = false
    if (this._frame) cancelAnimationFrame(this._frame)
  }

  _loop() {
    if (!this.running) return
    this._frame = requestAnimationFrame(this._loop)
    if (!this.visible) return

    const dt = Math.min(this.clock.getDelta(), 0.05)
    this.elapsed += dt * (this.reducedMotion ? 0.4 : 1)

    const smoothing = this.reducedMotion ? 1000 : 5.4
    const camSmoothing = this.reducedMotion ? 1000 : 4.4

    if (this.ready) {
      this.mateState.pos.lerp(this.mateTarget.pos, 1 - Math.exp(-smoothing * dt))
      this.mateState.rot.x = damp(this.mateState.rot.x, this.mateTarget.rot.x, smoothing, dt)
      this.mateState.rot.y = damp(this.mateState.rot.y, this.mateTarget.rot.y, smoothing, dt)
      this.mateState.rot.z = damp(this.mateState.rot.z, this.mateTarget.rot.z, smoothing, dt)

      this.thermoState.pos.lerp(this.thermoTarget.pos, 1 - Math.exp(-smoothing * dt))
      this.thermoState.rot.x = damp(
        this.thermoState.rot.x,
        this.thermoTarget.rot.x,
        smoothing,
        dt,
      )
      this.thermoState.rot.y = damp(
        this.thermoState.rot.y,
        this.thermoTarget.rot.y,
        smoothing,
        dt,
      )
      this.thermoState.rot.z = damp(
        this.thermoState.rot.z,
        this.thermoTarget.rot.z,
        smoothing,
        dt,
      )

      this._applyTransforms()
    }

    const targetX = this.cameraBase.x + this.framingOffset
    const targetY = this.cameraBase.y
    const targetZ = this.cameraBase.z * this.distanceScale
    const lookX = this.lookTarget.x + this.framingOffset
    const camLerp = 1 - Math.exp(-camSmoothing * dt)

    this.camera.position.x += (targetX - this.camera.position.x) * camLerp
    this.camera.position.y += (targetY - this.camera.position.y) * camLerp
    this.camera.position.z += (targetZ - this.camera.position.z) * camLerp
    this.lookCurrent.x += (lookX - this.lookCurrent.x) * camLerp
    this.lookCurrent.y += (this.lookTarget.y - this.lookCurrent.y) * camLerp
    this.lookCurrent.z += (this.lookTarget.z - this.lookCurrent.z) * camLerp

    // parallax muy contenido, sólo puntero fino y sin movimiento reducido
    if (!this.reducedMotion) {
      this.pointerSmooth.x = damp(this.pointerSmooth.x, this.pointer.x, 3.2, dt)
      this.pointerSmooth.y = damp(this.pointerSmooth.y, this.pointer.y, 3.2, dt)
    }
    this.camera.position.x += this.pointerSmooth.x * 0.07
    this.camera.position.y += this.pointerSmooth.y * 0.04

    this.camera.lookAt(this.lookCurrent)
    this.camera.fov += ((this.compact ? 34 : 32) - this.camera.fov) * camLerp
    this.camera.updateProjectionMatrix()

    if (this.ready) {
      this._updateShadows()
      this._updateWater(dt)
    }

    this.renderer.render(this.scene, this.camera)
  }

  _updateShadows() {
    const mate = this.matePivot
    this.shadowMate.position.x = mate.position.x
    this.shadowMate.position.z = mate.position.z

    const thermo = this.thermoPivot
    this.shadowThermo.position.x = thermo.position.x
    this.shadowThermo.position.z = thermo.position.z
    const lift = smoothstep(0, 0.6, thermo.position.y)
    this.shadowThermo.material.opacity = 0.3 * (1 - lift * 0.55)
    this.shadowThermo.scale.setScalar(1 + lift * 0.35)
  }

  _updateWater(dt) {
    this.matePivot.updateMatrixWorld(true)
    this.thermoPivot.updateMatrixWorld(true)

    this._spout.set(0, this.thermo.spout ?? this.thermo.height * 0.94, 0)
    this.thermoPivot.localToWorld(this._spout)
    this._mouth.set(0, this.mate.mouth ?? this.mate.height * 0.66, 0)
    this.matePivot.localToWorld(this._mouth)

    this.water.setEndpoints(this._spout, this._mouth)
    this.water.update(dt, this.elapsed)
  }

  /* --------------------------------------------------------- interacción */

  _onPointerMove(event) {
    if (event.pointerType === 'touch') return
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    this.pointer.y = (event.clientY / window.innerHeight) * 2 - 1
  }

  _onPointerLeave() {
    this.pointer.x = 0
    this.pointer.y = 0
  }

  _onVisibilityChange() {
    this.visible = !document.hidden
    if (this.visible) {
      this.clock.getDelta()
    }
  }

  dispose() {
    this.stop()
    this._resizeObserver?.disconnect()
    window.removeEventListener('resize', this._onResize)
    window.removeEventListener('pointermove', this._onPointerMove)
    window.removeEventListener('pointerdown', this._onPointerMove)
    window.removeEventListener('pointerleave', this._onPointerLeave)
    document.removeEventListener('visibilitychange', this._onVisibilityChange)
    this.reducedMotionQuery.removeEventListener?.('change', this._onReducedMotionChange)
    this.water.dispose()
    this.renderer.dispose()
  }
}

/* ------------------------------------------------------------------ utils */

function setPose(target, from, to, t) {
  target.pos.set(
    lerp(from.pos[0], to.pos[0], t),
    lerp(from.pos[1], to.pos[1], t),
    lerp(from.pos[2], to.pos[2], t),
  )
  target.rot.set(
    lerp(from.rot[0], to.rot[0], t),
    lerp(from.rot[1], to.rot[1], t),
    lerp(from.rot[2], to.rot[2], t),
  )
}

function waterAt(phase) {
  const first = 1 - Math.abs(phase - 3) / 0.55
  const second = 1 - Math.abs(phase - 5) / 0.45
  return Math.min(1, Math.max(0, smoothstep(0, 1, first), smoothstep(0, 1, second)))
}

let shadowTexture

function createShadowTexture() {
  if (shadowTexture) return shadowTexture
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(128, 128, 4, 128, 128, 126)
  gradient.addColorStop(0, 'rgba(0,0,0,0.85)')
  gradient.addColorStop(0.45, 'rgba(0,0,0,0.4)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  shadowTexture = texture
  return texture
}

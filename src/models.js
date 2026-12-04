import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MODELS = [
  {
    key: 'mate',
    file: 'mate.glb',
    height: 1.0,
    buildFallback: buildFallbackMate,
  },
  {
    key: 'termo',
    file: 'termo.glb',
    height: 1.42,
    buildFallback: buildFallbackThermos,
  },
]

/**
 * Carga los dos GLB, los normaliza (escala + centrado + base en y=0) y
 * devuelve un fallback procedural por cada archivo que no se pueda cargar.
 * Nunca rechaza: la escena siempre queda usable.
 */
export async function loadVessels({ onProgress } = {}) {
  const loader = new GLTFLoader()
  const ratio = { mate: 0, termo: 0 }
  const report = () => {
    const values = Object.values(ratio)
    onProgress?.(values.reduce((a, b) => a + b, 0) / values.length)
  }

  const loadOne = async (spec) => {
    const url = `${import.meta.env.BASE_URL}models/${spec.file}`
    const gltf = await loader.loadAsync(url, (event) => {
      if (!event.total) return
      ratio[spec.key] = Math.min(1, event.loaded / event.total)
      report()
    })
    ratio[spec.key] = 1
    report()

    const root = gltf.scene
    root.name = spec.key
    applyShadowsAndTextureSettings(root)
    const vessel = normalize(root, spec.height)
    vessel.source = 'glb'
    vessel.file = spec.file
    return vessel
  }

  const failures = []
  const results = await Promise.all(
    MODELS.map(async (spec) => {
      try {
        return await loadOne(spec)
      } catch (error) {
        failures.push({
          key: spec.key,
          file: spec.file,
          message: error?.message ?? String(error),
        })
        const vessel = spec.buildFallback()
        vessel.source = 'fallback'
        vessel.file = spec.file
        return vessel
      }
    }),
  )

  const [mate, termo] = results
  return { mate, termo, failures }
}

/** Escala a `targetHeight`, centra en X/Z y apoya la base en y = 0. */
function normalize(root, targetHeight) {
  const pivot = new THREE.Group()
  pivot.name = 'vessel-pivot'
  pivot.add(root)

  root.updateMatrixWorld(true)
  const initial = new THREE.Box3().setFromObject(root)
  const size = initial.getSize(new THREE.Vector3())
  if (!Number.isFinite(size.y) || size.y <= 0) {
    throw new Error('El modelo no tiene geometría medible')
  }

  const scale = targetHeight / size.y
  root.scale.multiplyScalar(scale)
  root.updateMatrixWorld(true)

  const scaled = new THREE.Box3().setFromObject(root)
  const center = scaled.getCenter(new THREE.Vector3())
  root.position.x -= center.x
  root.position.z -= center.z
  root.position.y -= scaled.min.y

  root.updateMatrixWorld(true)
  const finalBox = new THREE.Box3().setFromObject(root)

  return {
    pivot,
    height: finalBox.max.y - finalBox.min.y,
    // boca aproximada: la boca está a ~66% de la altura total (la bombilla
    // sobresale del mate, por eso no es el borde superior de la caja).
    mouth: 0.66 * targetHeight,
    spout: 0.94 * targetHeight,
    radius: Math.max(
      finalBox.max.x - finalBox.min.x,
      finalBox.max.z - finalBox.min.z,
    ) / 2,
  }
}

function applyShadowsAndTextureSettings(root) {
  root.traverse((child) => {
    if (!child.isMesh) return
    child.castShadow = true
    child.receiveShadow = true
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      if (!material) continue
      material.envMapIntensity = 0.75
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
        const texture = material[key]
        if (texture) texture.anisotropy = 8
      }
    }
  })
}

/* ==========================================================================
   Fallbacks procedurales — misma silueta, cero archivos
   ========================================================================== */

function buildFallbackMate() {
  const pivot = new THREE.Group()
  const body = new THREE.Group()

  const calabaza = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.22, 0.012),
        new THREE.Vector2(0.33, 0.09),
        new THREE.Vector2(0.38, 0.24),
        new THREE.Vector2(0.37, 0.4),
        new THREE.Vector2(0.34, 0.52),
        new THREE.Vector2(0.35, 0.56),
        new THREE.Vector2(0.33, 0.58),
        new THREE.Vector2(0.29, 0.55),
        new THREE.Vector2(0.29, 0.5),
      ],
      40,
    ),
    new THREE.MeshStandardMaterial({
      color: 0x6f4a30,
      roughness: 0.62,
      metalness: 0.05,
    }),
  )
  calabaza.castShadow = true
  calabaza.receiveShadow = true
  body.add(calabaza)

  const yerba = new THREE.Mesh(
    new THREE.CircleGeometry(0.29, 32),
    new THREE.MeshStandardMaterial({
      color: 0x55612f,
      roughness: 0.95,
    }),
  )
  yerba.rotation.x = -Math.PI / 2
  yerba.position.y = 0.44
  yerba.receiveShadow = true
  body.add(yerba)

  const bombilla = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.52, 12),
    new THREE.MeshStandardMaterial({
      color: 0xb9a37a,
      roughness: 0.28,
      metalness: 0.85,
    }),
  )
  bombilla.position.set(0.12, 0.62, 0.06)
  bombilla.rotation.z = 0.16
  bombilla.castShadow = true
  body.add(bombilla)

  const boquilla = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0x8d7a55, metalness: 0.7, roughness: 0.3 }),
  )
  boquilla.position.set(0.16, 0.9, 0.06)
  boquilla.rotation.z = 0.16
  boquilla.castShadow = true
  body.add(boquilla)

  pivot.add(body)
  return { pivot, height: 1.0, mouth: 0.62, spout: 0.95, radius: 0.38 }
}

function buildFallbackThermos() {
  const pivot = new THREE.Group()

  const cuerpo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.19, 1.08, 36),
    new THREE.MeshStandardMaterial({
      color: 0x2f4038,
      roughness: 0.42,
      metalness: 0.25,
    }),
  )
  cuerpo.position.y = 0.56
  cuerpo.castShadow = true
  cuerpo.receiveShadow = true
  pivot.add(cuerpo)

  const aro = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.09, 36),
    new THREE.MeshStandardMaterial({ color: 0xb8b0a2, metalness: 0.9, roughness: 0.25 }),
  )
  aro.position.y = 1.14
  aro.castShadow = true
  pivot.add(aro)

  const tapa = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.175, 0.22, 36),
    new THREE.MeshStandardMaterial({ color: 0x1f2a25, roughness: 0.5, metalness: 0.2 }),
  )
  tapa.position.y = 1.29
  tapa.castShadow = true
  pivot.add(tapa)

  const asa = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.025, 10, 24, Math.PI * 1.2),
    new THREE.MeshStandardMaterial({ color: 0x1f2a25, roughness: 0.55, metalness: 0.3 }),
  )
  asa.position.set(0.2, 0.86, 0)
  asa.rotation.set(Math.PI / 2, 0, -Math.PI / 2)
  asa.castShadow = true
  pivot.add(asa)

  return { pivot, height: 1.42, mouth: 0.85, spout: 1.38, radius: 0.19 }
}

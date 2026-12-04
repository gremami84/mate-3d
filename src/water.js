import * as THREE from 'three'

const SEGMENTS = 44
const RADIAL = 9

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = pow(
      1.0 - clamp(abs(dot(normalize(vWorldNormal), viewDir)), 0.0, 1.0),
      2.0
    );

    // vetas que viajan por el chorro: agua en movimiento, no una manguera
    float flow = fract(vUv.y * 3.2 - uTime * 1.7);
    float band = smoothstep(0.0, 0.24, flow) * smoothstep(1.0, 0.7, flow);

    vec3 color = mix(uColorB, uColorA, 0.32 + 0.45 * band + 0.4 * fresnel);
    color = mix(color, vec3(1.0), fresnel * 0.55);

    float alpha = uOpacity * clamp(0.34 + 0.55 * fresnel + 0.22 * band, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`

/**
 * Chorro generado por código: cinta cúbica entre la boca del termo y la
 * boca del mate, con gotas y ondas de impacto. Sin geometría importada.
 */
export class WaterJet {
  constructor({ color = 0xcfe3c8 } = {}) {
    this.group = new THREE.Group()
    this.group.name = 'water-jet'
    this.group.visible = false

    this.opacity = 0
    this.target = 0
    this.elapsed = 0
    this.segments = SEGMENTS
    this.radial = RADIAL

    this.start = new THREE.Vector3(0, 1, 0)
    this.end = new THREE.Vector3(0, 0.6, 0)
    this._curve = new THREE.CubicBezierCurve3(
      this.start.clone(),
      this.start.clone(),
      this.end.clone(),
      this.end.clone(),
    )

    this._tangent = new THREE.Vector3()
    this._right = new THREE.Vector3()
    this._up = new THREE.Vector3()
    this._point = new THREE.Vector3()
    this._normal = new THREE.Vector3()
    this._reference = new THREE.Vector3(0, 0, 1)

    this._buildRibbon()
    this._buildDroplets()
    this._buildSplash()

    this.uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color(0xeaf4e6) },
      uColorB: { value: new THREE.Color(color) },
    }

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    this.ribbon = new THREE.Mesh(this.geometry, this.material)
    this.ribbon.frustumCulled = false
    this.ribbon.renderOrder = 12
    this.group.add(this.ribbon)
  }

  _buildRibbon() {
    const count = (SEGMENTS + 1) * (RADIAL + 1)
    const positions = new Float32Array(count * 3)
    const normals = new Float32Array(count * 3)
    const uvs = new Float32Array(count * 2)
    const indices = []

    for (let i = 0; i <= SEGMENTS; i += 1) {
      for (let j = 0; j <= RADIAL; j += 1) {
        const index = i * (RADIAL + 1) + j
        uvs[index * 2] = j / RADIAL
        uvs[index * 2 + 1] = i / SEGMENTS
      }
    }
    for (let i = 0; i < SEGMENTS; i += 1) {
      for (let j = 0; j < RADIAL; j += 1) {
        const a = i * (RADIAL + 1) + j
        const b = a + RADIAL + 1
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }

    this.geometry = new THREE.BufferGeometry()
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    this.geometry.setIndex(indices)
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6)
  }

  _buildDroplets() {
    this.dropletCount = 42
    const positions = new Float32Array(this.dropletCount * 3)
    this.dropletSeeds = []
    for (let i = 0; i < this.dropletCount; i += 1) {
      this.dropletSeeds.push({
        phase: Math.random(),
        speed: 0.45 + Math.random() * 0.7,
        spread: (Math.random() - 0.5) * 0.09,
        depth: (Math.random() - 0.5) * 0.09,
        drift: (Math.random() - 0.5) * 0.05,
      })
      positions[i * 3 + 1] = -10
    }

    const sprite = createDropletSprite()
    this.droplets = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3),
      ),
      new THREE.PointsMaterial({
        map: sprite,
        color: 0xe7f3e2,
        size: 0.038,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        alphaTest: 0.01,
      }),
    )
    this.droplets.frustumCulled = false
    this.droplets.renderOrder = 13
    this.group.add(this.droplets)
  }

  _buildSplash() {
    this.rings = []
    for (let i = 0; i < 2; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.045, 0.058, 40),
        new THREE.MeshBasicMaterial({
          color: 0xf1f8ec,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      )
      ring.rotation.x = -Math.PI / 2
      ring.renderOrder = 14
      ring.scale.setScalar(0.5)
      this.rings.push(ring)
      this.group.add(ring)
    }
  }

  setEndpoints(start, end) {
    this.start.copy(start)
    this.end.copy(end)
    const drop = Math.max(0.12, start.y - end.y)
    this._curve.v0.copy(start)
    this._curve.v1.set(
      start.x - 0.015,
      start.y - drop * 0.42,
      start.z - 0.01,
    )
    this._curve.v2.set(
      end.x + 0.005,
      end.y + drop * 0.32,
      end.z + 0.005,
    )
    this._curve.v3.copy(end)
  }

  setIntensity(value) {
    this.target = THREE.MathUtils.clamp(value, 0, 1)
  }

  update(dt, elapsed) {
    const damping = 1 - Math.exp(-7 * dt)
    this.opacity += (this.target - this.opacity) * damping
    this.group.visible = this.opacity > 0.012
    if (!this.group.visible) return

    this.elapsed = elapsed
    this.uniforms.uTime.value = elapsed
    this.uniforms.uOpacity.value = this.opacity

    this._updateRibbon()
    this._updateDroplets(elapsed)
  }

  _updateRibbon() {
    const positions = this.geometry.attributes.position.array
    const normals = this.geometry.attributes.normal.array
    const curve = this._curve

    for (let i = 0; i <= SEGMENTS; i += 1) {
      const t = i / SEGMENTS
      curve.getPoint(t, this._point)
      curve.getTangent(t, this._tangent)
      this._right.crossVectors(this._tangent, this._reference)
      if (this._right.lengthSq() < 1e-6) this._right.set(1, 0, 0)
      this._right.normalize()
      this._up.crossVectors(this._right, this._tangent).normalize()

      // se afina al salir del termo y se ensancha al caer
      const width =
        0.0162 * (0.55 + 0.55 * Math.sin(Math.PI * t)) * (1 - 0.16 * t)

      for (let j = 0; j <= RADIAL; j += 1) {
        const angle = (j / RADIAL) * Math.PI * 2
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)
        const index = (i * (RADIAL + 1) + j) * 3

        this._normal
          .copy(this._right)
          .multiplyScalar(cos)
          .addScaledVector(this._up, sin)
          .normalize()

        positions[index] = this._point.x + this._normal.x * width
        positions[index + 1] = this._point.y + this._normal.y * width
        positions[index + 2] = this._point.z + this._normal.z * width

        normals[index] = this._normal.x
        normals[index + 1] = this._normal.y
        normals[index + 2] = this._normal.z
      }
    }

    this.geometry.attributes.position.needsUpdate = true
    this.geometry.attributes.normal.needsUpdate = true
  }

  _updateDroplets(elapsed) {
    const positions = this.droplets.geometry.attributes.position.array
    const curve = this._curve

    for (let i = 0; i < this.dropletCount; i += 1) {
      const seed = this.dropletSeeds[i]
      const t = (seed.phase + elapsed * seed.speed) % 1
      curve.getPoint(0.55 + t * 0.45, this._point)
      const fall = t * t * 0.14
      const index = i * 3

      positions[index] = this._point.x + seed.spread + seed.drift * t
      positions[index + 1] = this._point.y - fall + 0.01
      positions[index + 2] = this._point.z + seed.depth
    }
    this.droplets.geometry.attributes.position.needsUpdate = true
    this.droplets.material.opacity = 0.75 * this.opacity

    for (const ring of this.rings) {
      if (!ring.userData.phase) ring.userData.phase = Math.random()
      const raw = (elapsed * 0.9 + ring.userData.phase) % 1
      ring.position.set(this.end.x, this.end.y + 0.002, this.end.z)
      ring.scale.setScalar(0.45 + raw * 0.9)
      ring.material.opacity = (1 - raw) * 0.5 * this.opacity
    }
  }


  dispose() {
    this.geometry.dispose()
    this.material.dispose()
    this.droplets.geometry.dispose()
    this.droplets.material.map?.dispose()
    this.droplets.material.dispose()
    for (const ring of this.rings) {
      ring.geometry.dispose()
      ring.material.dispose()
    }
  }
}

function createDropletSprite() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.75)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

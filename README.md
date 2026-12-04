# ritual · Cómo cebar un buen mate

Landing page 3D de scroll continuo que reproduce la estética y el ritmo del video de referencia: header limpio, columna izquierda con textos exactos, controles `↑ Anterior` / `Seguí bajando ↓`, rail vertical de puntitos, transición de fondo estudio a verde salvia en la última vista, **un solo mate** y chorro de agua fino en las fases de agua tibia y cebado.

- **Stack:** Vite 7 + Three.js 0.181 (JavaScript, sin React).
- **Idioma:** español rioplatense.
- **Estética:** fondo estudio `#e8ecea` → verde salvia `#5c7c72`, tipografía editorial (Instrument Serif / Instrument Sans, auto-hospedadas), acento dorado mate `#c8964d`.

![Portada](docs/desktop-1440-0.png)

## Arranque

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
npm run check:contrast
```

Requiere Node 20 o superior (verificado con Node 24.21).

## Modelos 3D: rutas exactas

Los dos `.glb` quedaron **copiados** (los originales no se movieron) dentro de los activos públicos, con nombres limpios:

| Ruta final en el proyecto | Origen | Tamaño |
| --- | --- | --- |
| `public/models/mate.glb` | `imagenes 3d/mate_argentino_-_lowpoly_-_free_download.glb` | 5.34 MB |
| `public/models/termo.glb` | `imagenes 3d/modified_thermos.glb` | 2.70 MB |

En runtime se piden como `models/mate.glb` y `models/termo.glb` (resueltos con `import.meta.env.BASE_URL`, así el build funciona servido desde una subcarpeta). El build los copia a `dist/models/`.

Normalización automática en `src/models.js`: medición con `Box3`, escala a **1.0** y **1.42** unidades, centrado en X/Z, base en `y=0`.

Puntos de referencia:
- Boca del mate: `0.66 × altura` (ahí apunta el chorro)
- Pico del termo: `0.94 × altura` (de ahí sale el chorro)

## Scroll y coreografía

7 vistas (índice 0–6):

| Índice | Vista | Agua | Qué hace la escena |
| --- | --- | --- | --- |
| 0 | Portada | — | Mate y termo quietos, encuadre abierto. |
| 1 | Yerba | — | Primer plano mate, termo atrás. |
| 2 | Montañita | — | Mate inclinado, se ve el hueco. |
| 3 | Agua tibia | **sí** | Termo entra desde arriba-derecha, se inclina, chorro fino. |
| 4 | Bombilla | — | Cámara baja frontal, termo vuelve a atrás. |
| 5 | Cebar | **sí** | Termo entra de nuevo, inclina, chorro continuo. |
| 6 | Compartir | — | Mate centrado limpio, termo retirado. Fondo verde salvia. |

**Un solo mate** en toda la escena. El termo entra/sale según el tramo. Coreografías `POSES_DESKTOP` y `POSES_COMPACT` en `src/stage.js` con 7 hitos interpolados por `smoothstep`. Transiciones con amortiguación exponencial: sin saltos ni rebotes.

### Chorro de agua

No es un asset: está en `src/water.js`.

- Cinta cúbica (`CubicBezierCurve3`) entre pico del termo y boca del mate, geometría actualizada por frame.
- Shader con fresnel, vetas que viajan, 42 gotas (`Points` + sprite canvas) y ondas de impacto.
- Activo solo en tramos 3 y 5 (fases 3 y 5 ± 0.55); se apaga con fade al salir.

## Controles

- **Scroll vertical** (rueda, trackpad, barra, teclas `↑`/`↓`, `PageUp`/`PageDown`, `Home`/`End`, `Space`).
- **Botones fijos:** `↑ Anterior` (esquina inferior izq.) / `Seguí bajando ↓` (esquina inferior der.). En la última vista, el botón derecho dice `Otra ronda ↓` y vuelve al inicio.
- **Rail vertical de puntitos** a la derecha (desktop); oculto en mobile.
- **Deep links opcionales:** `#hero`, `#yerba`, `#montanita`, `#agua`, `#bombilla`, `#cebar`, `#compartir`.
- Parallax sutil del puntero en desktop; desactivado en mobile y con `prefers-reduced-motion`.

## Textos (exactos del brief)

| Vista | Título | Cuerpo |
| --- | --- | --- |
| Portada | **Cómo cebar un buen mate.** | *Un ritual, paso a paso.* + botón `Empezar` |
| 1 Yerba | **Primero, la yerba.** | Llená tres cuartas partes del mate. |
| 2 Montañita | **Hacé la montañita.** | Tapá, agitá e incliná el mate. Dejá un hueco a un lado. |
| 3 Agua tibia | **Un poco de agua tibia.** | Usá agua a unos 50 °C. Humedecé el hueco y dejá reposar. |
| 4 Bombilla | **Ahora, la bombilla.** | Colocala en la parte húmeda. Dejala quieta. |
| 5 Cebar | **Cebá. Sin apuro.** | Agua a 75–80 °C. Verté poco a poco en el mismo lugar. |
| 6 Compartir | **El mejor paso: compartirlo.** | Volvé a cebar y disfrutá la ronda. + botón `Otra ronda` |

Sin "Paso 1/2/3...", sin numeración, sin textos extra encima de la escena.

## Estados y robustez

- **Carga:** overlay con % real de bytes (`GLTFLoader.onProgress`).
- **Fallback por archivo:** si un `.glb` falta/corrupto (probado interceptando `termo.glb` con 404), se construye esquemático y toast avisa. Escena y scroll siguen.
- **Sin WebGL:** mensaje en escena; texto navegable.
- **Contexto WebGL perdido:** listener en `canvas`/`window`; fallback + toast.
- **`prefers-reduced-motion`:** cámara sin desplazamiento, parallax off, agua al 40 %, transiciones de texto anuladas.
- **Créditos:** no hay botón externo; los textos están en la página.

## Responsive

Verificado en **390, 768, 1440 px** y landscape **844×390**:

- **≥ 900 px:** escena fija full-screen; columna izquierda estrecha (32 rem / 42 vw); rail vertical a la derecha; botones abajo.
- **< 900 px:** escena fija arriba (50 svh); hoja de papel debajo; sin rail; botones a ancho completo.
- **Landscape mobile (alto ≤ 560 px):** split 44/56 con texto izq., escena der.; se ocultan datos secundarios.
- **Sin desborde horizontal** en ningún viewport.

![Mobile](docs/mobile-390-0.png)

## Accesibilidad

- Un `<h1>` (portada) y `<h2>` por capítulo; landmarks (`header`, `main`, `section`, `nav`).
- Foco visible con outline dorado; skip link.
- Canvas `aria-hidden`; todo el contenido existe como texto.
- Contraste WCAG AA: **10/10 pares** (`npm run check:contrast`).
- Áreas táctiles ≥ 48 px; sin dependencia de hover.
- Navegación completa por teclado (`Tab`, `Enter`, `Space`, flechas, `Home`/`End`).

## Estructura

```
index.html
public/models/{mate.glb, termo.glb}
src/
  main.js       scroll → fase, loader, toasts, nav, dot rail, teclado
  stage.js      escena Three, luces, coreografía, cámara, sombras, water
  water.js      chorro por shader + gotas + ondas
  models.js     carga GLB, normalización, fallbacks procedurales
  styles.css    composición responsive + reveal + dark mode
  tokens.css    color, tipografía, espacio, movimiento
  fonts.css     @font-face auto-hospedado (subset latin)
  assets/       fuentes woff2 + favicon
scripts/check-contrast.mjs
docs/           capturas QA
```

## Build

```
npm run build  →  0 errores, 12 módulos, 2.3 s
dist/index.html                     5.35 kB │ gzip 1.61 kB
dist/assets/index-*.css            13.69 kB │ gzip 3.62 kB
dist/assets/index-*.js            624.25 kB │ gzip 164.74 kB
dist/assets/instrument-*.woff2    21–30 kB
dist/models/mate.glb              5.34 MB
dist/models/termo.glb             2.70 MB
```

El chunk JS incluye Three.js completo (único "vendor"). Modelos servidos como estáticos.

## Pruebas realizadas

- `vite build` y `vite preview` (producción): sin errores, sin 4xx, sin pedidos externos.
- Scroll completo (arriba/abajo/arriba) en 1440, 390, 844×390: fase 0→6→0 sin errores; agua solo en tramos 3 y 5; visibilidad de yerba/bombilla en cada tramo.
- Navegación: botones `↑ Anterior` / `Seguí bajando ↓`, dot rail click, teclado (`↑`/`↓`, `Home`/`End`, `Space`), deep links.
- Fallback archivo ausente: interceptado `termo.glb` 404 → termo esquemático + toast + agua funciona.
- Pérdida WebGL simulada: fallback + toast + texto navegable.
- `prefers-reduced-motion`: cámara instantánea, agua ralentizada.
- Contraste WCAG AA: **10/10 pares**.
- Servidores cerrados: puertos 5177/4177 libres.

## Créditos

- "Mate argentino – lowpoly" de **fervinas**, **CC BY 4.0**.
- "Modified Thermos" de **Console Art Cybernetic**, **Sketchfab Standard**.
- Tipografías **Instrument Serif** e **Instrument Sans** (SIL OFL), auto-hospedadas.
- Escena, coreografía, chorro y tipografía armados para este manual.

Por consigna: sin teléfonos, WhatsApp, correos, formularios ni enlaces a redes sociales.

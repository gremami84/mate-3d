# Cómo cebar un buen mate — manual 3D interactivo (scroll continuo)

Experiencia web de una sola página: una naturaleza muerta en 3D del mate y el termo, con seis gestos guiados por **scroll vertical continuo**, sin botones de paso ni contadores.

- **Stack:** Vite 7 + Three.js 0.181 (JavaScript, sin React).
- **Idioma:** español rioplatense.
- **Estética:** papel hueso, tipografía editorial (Instrument Serif / Instrument Sans, auto-hospedadas), acento terracota.

![Portada](docs/desktop-1440-0.png)

## Arranque

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
npm run check:contrast
```

Requiere Node 20 o superior (se verificó con Node 24.21).

## Modelos 3D: rutas exactas

Los dos `.glb` quedaron **copiados** (los originales no se movieron) dentro de los activos públicos, con nombres limpios, sin espacios ni acentos:

| Ruta final en el proyecto | Origen | Tamaño |
| --- | --- | --- |
| `public/models/mate.glb` | `imagenes 3d/mate_argentino_-_lowpoly_-_free_download.glb` | 5.342.020 bytes (5,34 MB) |
| `public/models/termo.glb` | `imagenes 3d/modified_thermos.glb` | 2.699.284 bytes (2,70 MB) |

En runtime se piden como `models/mate.glb` y `models/termo.glb` (se resuelven con `import.meta.env.BASE_URL`, así el build funciona servido desde una subcarpeta). El build los copia a `dist/models/`.

Para cambiar un modelo, reemplazá el archivo manteniendo el mismo nombre, o editá el arreglo `MODELS` de `src/models.js` (clave, archivo y altura objetivo). No hace falta tocar la escena.

### Normalización aplicada

Los dos archivos venían en unidades arbitrarias y el mate, además, descentrado. Antes de mostrarlos se hace:

1. Medición con `Box3` sobre el mundo.
2. Escala uniforme por altura objetivo: **mate 1,0** y **termo 1,42** unidades de escena.
3. Centrado en X/Z.
4. Base apoyada en `y = 0`, para que las sombras y el piso invisible coincidan.

El mate original medía `0,0125 × 0,0200 × 0,0131` con centro en `(0,054, −0,002, 0,042)`; sin esta normalización aparecería microscópico y fuera de cámara. El termo medía `0,143 × 0,306 × 0,101`. Ambos ya venían con el eje Y hacia arriba: no se rotan.

Puntos de referencia calculados sobre el modelo normalizado:

- boca del mate: `0,66 × altura` (ahí apunta el chorro);
- boca del termo: `0,94 × altura` (de ahí sale el chorro).

## Scroll y coreografía

Siete "capítulos" (portada + 6 gestos). El progreso del scroll (0–1) se mapea a una **fase continua** (0–6) que interpola cámara, mate y termo.

| Tramo (fase) | Gesto | Agua | Qué hace la escena |
| --- | --- | --- | --- |
| 0 – 1 | Portada | — | Mate y termo enfrentados; el texto entra desde la izquierda. |
| 1 – 2 | Primero, la yerba | — | Primer plano del mate; el termo retrocede al fondo. |
| 2 – 3 | Hacé la montañita | — | El mate se inclina y gira; cámara desde la izquierda. |
| 3 – 4 | Un poco de agua tibia | **sí** | El termo se eleva, se inclina y cae el primer chorro. |
| 4 – 5 | Ahora, la bombilla | — | Cámara baja frontal; el termo vuelve a apoyarse detrás. |
| 5 – 6 | Cebá. Sin apuro | **sí** | Tercera posición de cebado, chorro continuo sobre la bombilla. |
| 6 | El mejor paso: compartirlo | — | Mate centrado, termo retirado al fondo. |

**Un solo mate** en toda la escena. El termo entra, se inclina y se retira según el tramo. La coreografía completa (cámara, posiciones y rotaciones interpoladas) vive en `POSES_DESKTOP` y `POSES_COMPACT` al principio de `src/stage.js`. Las transiciones usan amortiguación exponencial: no hay saltos ni rebotes.

### El chorro de agua

No es un asset: está construido en `src/water.js`.

- Cinta cúbica (`CubicBezierCurve3`) entre la boca del termo y la boca del mate, con geometría actualizada por frame.
- Shader propio con fresnel, vetas que viajan (bandas de flujo) y transparencia.
- 42 gotas (`Points` con sprite circular generado en canvas) y dos ondas de impacto anilladas.
- Se activa automáticamente en los tramos 3–4 y 5–6; se apaga con un fade al salir de esos tramos.

## Controles

- **Scroll vertical** (rueda, trackpad, barra, teclas `↑`/`↓`, `PageUp`/`PageDown`, `Home`/`End`).
- **Deep link** opcional: anclas `#hero`, `#yerba`, `#montanita`, `#agua`, `#bombilla`, `#ceba`, `#compartir` si se quieren saltar secciones.
- **Sin botones** de anterior/siguiente, sin rail, sin contador de paso.
- Parallax muy sutil del puntero en desktop; desactivado en mobile y con `prefers-reduced-motion`.

## Estados y robustez

- **Carga:** overlay con porcentaje real de bytes de los dos GLB (`GLTFLoader.onProgress`).
- **Fallback por archivo:** si un `.glb` falta o está corrupto (probado interceptando `termo.glb` con 404), se construye en código un mate o un termo esquemático con la misma silueta y se avisa por toast con el nombre del archivo. La escena y el scroll siguen funcionando.
- **Sin WebGL:** se muestra un mensaje dentro de la escena; el manual escrito sigue navegable.
- **Contexto WebGL perdido:** listener en `canvas` y `window`; se detiene el loop y se muestra el mismo fallback.
- **`prefers-reduced-motion`:** la cámara salta sin desplazamiento, se desactiva el parallax y el agua fluye al 40 % de velocidad. Las transiciones de texto también se anulan.
- **Créditos:** botón en la barra superior que abre el aviso de atribución de los modelos.

## Responsive

Verificado con capturas y mediciones en **360, 390, 768, 1024 y 1440 px de ancho**, más landscape de teléfono **844 × 390**:

- **≥ 900 px:** escena fija a pantalla completa con velo de papel a la izquierda; texto en columna estrecha que sube con el scroll; sin elementos flotantes.
- **< 900 px:** escena fija arriba (50 svh) y hoja de papel debajo; cada capítulo es una hoja con borde superior; sin velo.
- **Landscape de teléfono (alto ≤ 560 px):** split 44/56 con texto a la izquierda y escena a la derecha; se ocultan los datos "Al margen" y la nota final para priorizar la lectura.
- No hay scroll horizontal en ninguno de los anchos verificados.

![Mobile](docs/mobile-390-0.png)

## Accesibilidad

- Un solo `<h1>` (portada) y `<h2>` por capítulo; landmarks (`header`, `main`, `section`).
- Región `aria-live` no requerida (el texto es estático y el scroll es el control).
- Foco visible con outline terracota; skip link.
- Canvas `aria-hidden`; todo el contenido existe como texto.
- Contraste WCAG AA verificado por script: **10/10 pares** (`npm run check:contrast`).
- Áreas táctiles de 48 px; sin dependencia de hover para navegar.

## Estructura

```
index.html
public/models/{mate.glb, termo.glb}
src/
  main.js       scroll → fase, loader, toasts, créditos
  stage.js      escena Three, luces, coreografía, cámara, sombras, water
  water.js      chorro por shader + gotas + ondas
  models.js     carga GLB, normalización, fallbacks procedurales
  styles.css    composición responsive + reveal
  tokens.css    color, tipografía, espacio, movimiento
  fonts.css     @font-face auto-hospedado
  assets/       fuentes woff2 + favicon
scripts/check-contrast.mjs
docs/           capturas de la verificación
```

## Build

Última ejecución de `npm run build` (2026-12-03), sin errores:

```
dist/index.html                     8,09 kB │ gzip 2,30 kB
dist/assets/index-*.css            11,63 kB │ gzip 3,51 kB
dist/assets/index-*.js            623,85 kB │ gzip 164,54 kB
dist/assets/instrument-*.woff2    21–30 kB
dist/models/mate.glb              5,34 MB
dist/models/termo.glb             2,70 MB
```

El chunk de JS incluye Three.js completo; es el único "vendor" y el aviso de tamaño >500 kB es esperable. Los modelos se sirven como archivos estáticos.

## Pruebas realizadas

- `vite build` y `vite preview` (producción) cargando los dos GLB: sin errores de consola, sin respuestas 4xx ni pedidos externos.
- Scroll completo (arriba/abajo/arriba) en 1440, 390 y 844×390: fase avanza 0→6→0 sin errores; agua aparece sólo en los tramos 3–4 y 5–6; visibilidad de yerba y bombilla en cada tramo.
- Fallback de archivo ausente: se interceptó `termo.glb` con 404 → aparece termo esquemático, agua sigue funcionando y toast indica el archivo faltante.
- Pérdida de contexto WebGL simulada con `WEBGL_lose_context`: se muestra el fallback y el aviso, y el manual sigue navegable.
- `prefers-reduced-motion: reduce` emulado: cámara sin desplazamiento y agua ralentizada.
- Contraste WCAG AA: **10/10 pares** (`npm run check:contrast`).
- Servidores de dev/preview cerrados: no quedan puertos 5177/4177 escuchando.

## Créditos

- "Mate argentino – lowpoly" de **fervinas**, licencia **CC BY 4.0**.
- "Modified Thermos" de **Console Art Cybernetic**, licencia **Sketchfab Standard**.
- Tipografías **Instrument Serif** e **Instrument Sans** (SIL Open Font License), auto-hospedadas.
- Escena, coreografía, chorro y tipografía armados para este manual.

Por consigna del brief, la página no incluye teléfonos, WhatsApp, correos, formularios ni enlaces a redes sociales. La atribución es un texto interno visible desde el botón **Créditos**.

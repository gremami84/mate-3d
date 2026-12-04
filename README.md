# Cómo cebar un buen mate — manual 3D interactivo

Experiencia web de una sola página: una naturaleza muerta en 3D del mate y el termo, con seis pasos guiados, cámara coreografiada y un chorro de agua generado por código. Sin backend, sin formularios, sin teléfonos, sin redes.

- **Stack:** Vite 7 + Three.js 0.181 (JavaScript, sin React).
- **Idioma:** español rioplatense.
- **Estética:** papel hueso, tipografía editorial (Instrument Serif / Instrument Sans, auto-hospedadas), acento terracota.

![Portada](docs/preview-portada-1440.png)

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

## Los pasos y la escena

| # | Paso | Agua | Qué hace la escena |
| --- | --- | --- | --- |
| 0 | Portada | — | Mate y termo enfrentados; el texto entra desde la izquierda. |
| 1 | Primero, la yerba | — | Primer plano del mate; el termo retrocede al fondo. |
| 2 | Hacé la montañita | — | El mate se inclina y gira; cámara desde la izquierda. |
| 3 | Un poco de agua tibia | **sí** | El termo se eleva, se inclina y cae el primer chorro. |
| 4 | Ahora, la bombilla | — | Cámara baja frontal; el termo vuelve a apoyarse detrás. |
| 5 | Cebá. Sin apuro | **sí** | Tercera posición de cebado, chorro continuo sobre la bombilla. |
| 6 | El mejor paso: compartirlo | — | Aparece un segundo mate (clon) y el termo queda al fondo. |

La coreografía completa (cámara, posiciones y rotaciones por paso) vive en `CHOREOGRAPHY`, al principio de `src/stage.js`. Las transiciones usan amortiguación exponencial: no hay saltos ni rebotes.

### El chorro de agua

No es un asset: está construido en `src/water.js`.

- Cinta cúbica (`CubicBezierCurve3`) entre la boca del termo y la boca del mate, con geometría actualizada por frame.
- Shader propio con fresnel, vetas que viajan (bandas de flujo) y transparencia.
- 42 gotas (`Points` con sprite circular generado en canvas) y dos ondas de impacto anilladas.
- Sólo se activa en los pasos 3 y 5; se apaga con un fade de intensidad al cambiar de paso.

## Controles

- **Empezar** en la portada.
- **Anterior / Siguiente** en el HUD inferior.
- **Rail numerado** a la derecha (desktop) o arriba del HUD (mobile): salta a cualquier paso.
- **Teclado:** `←` `→`, `PageUp` / `PageDown`, `Home` / `End`.
- **Rueda del mouse** en desktop: umbral de 28 px y enfriamiento de 750 ms para no saltar dos pasos.
- **Swipe horizontal** sobre la escena en mobile.
- **Deep link:** `#paso-1` … `#paso-6` (se actualiza con `replaceState`).
- En el paso 6, el botón principal pasa a **Volver al inicio**.

![Paso 3](docs/preview-paso3-1440.png)

## Estados y robustez

- **Carga:** overlay con porcentaje real de bytes de los dos GLB (`GLTFLoader.onProgress`).
- **Fallback por archivo:** si un `.glb` falta o está corrupto, se construye en código un mate o un termo esquemático con la misma silueta y se avisa por toast con el nombre del archivo. La escena y los pasos siguen funcionando.
- **Sin WebGL:** se muestra un mensaje dentro de la escena; el manual escrito sigue navegable.
- **Contexto WebGL perdido:** listener en `canvas` y `window`; se detiene el loop y se muestra el mismo fallback.
- **`prefers-reduced-motion`:** la cámara salta sin desplazamiento, se desactiva el parallax y el agua fluye al 40 % de velocidad. Las transiciones de texto también se anulan.
- **Créditos:** botón en la barra superior que abre el aviso de atribución de los modelos.

Fallback verificado con `termo.glb` interceptado como 404: aparece el termo esquemático, el agua sigue funcionando y el toast indica el archivo faltante.

![Fallback del termo](docs/fallback-termo-1440.png)

## Responsive

Verificado con capturas y mediciones en **360, 390, 768, 1024 y 1440 px de ancho**, más landscape de teléfono **844 × 390**:

- **≥ 900 px:** escena a pantalla completa y columna editorial superpuesta a la izquierda; rail vertical a la derecha; HUD al pie.
- **< 900 px:** escena arriba (50 svh) y hoja de papel abajo; rail horizontal integrado al HUD; botones de 48 px a ancho completo.
- **Landscape de teléfono (alto ≤ 560 px):** dos columnas reales (texto 44 %, escena 56 %), sin scroll vertical. Para priorizar la lectura se oculta el dato secundario “Al margen”.
- No hay scroll horizontal en ninguno de los anchos verificados.

![Mobile](docs/preview-paso3-390.png)

## Accesibilidad

- Un solo `<h1>` (portada) y `<h2>` por paso; landmarks (`header`, `main` representado por `.content`, `footer`).
- Región `aria-live="polite"` anuncia “Paso N de 6: título”.
- `aria-current="step"` en el rail; etiquetas `aria-label` en todos los botones; atajos declarados con `aria-keyshortcuts`.
- Foco visible con outline terracota; skip link.
- Canvas `aria-hidden`; todo el contenido existe como texto.
- Contraste WCAG AA verificado por script: **10/10 pares** (`npm run check:contrast`).
- Áreas táctiles de 48 px; sin dependencia de hover para navegar.

## Estructura

```
index.html
public/models/{mate.glb, termo.glb}
src/
  main.js       controlador: pasos, hash, teclado, wheel, swipe, loader, toasts
  stage.js      escena Three, luces, coreografía, cámara, sombras, water wiring
  water.js      chorro por shader + gotas + ondas
  models.js     carga GLB, normalización, fallbacks procedurales
  steps.js      contenido del manual (fuente única)
  styles.css    composición responsive
  tokens.css    color, tipografía, espacio, movimiento
  fonts.css     @font-face auto-hospedado
  assets/       fuentes woff2 + favicon
scripts/check-contrast.mjs
docs/           capturas de la verificación
```

## Build

Última ejecución de `npm run build` (2026-12-03), sin errores:

```
dist/index.html                     5,73 kB │ gzip 1,85 kB
dist/assets/index-*.css            16,02 kB │ gzip 4,42 kB
dist/assets/index-*.js            629,92 kB │ gzip 167,01 kB
dist/assets/instrument-*.woff2    21–30 kB
dist/models/mate.glb              5,34 MB
dist/models/termo.glb             2,70 MB
```

El chunk de JS incluye Three.js completo; es el único “vendor” y el aviso de tamaño >500 kB es esperable. Los modelos se sirven como archivos estáticos.

## Pruebas realizadas

- `vite build` y `vite preview` (producción) cargando los dos GLB: sin errores de consola, sin respuestas 4xx ni pedidos externos.
- Navegación por teclado (flechas, Home/End), rail, botones, deep link y vuelta a portada con el hash limpio.
- Pérdida de contexto WebGL simulada con `WEBGL_lose_context`: se muestra el fallback y el aviso, y el manual sigue navegable.
- `prefers-reduced-motion: reduce` emulado: cámara sin desplazamiento y agua ralentizada.
- Fallback de archivo ausente: se probó el camino de error del loader (toast con el nombre faltante y geometría esquemática).

## Créditos

- “Mate argentino – lowpoly” de **fervinas**, licencia **CC BY 4.0**.
- “Modified Thermos” de **Console Art Cybernetic**, licencia **Sketchfab Standard**.
- Tipografías **Instrument Serif** e **Instrument Sans** (SIL Open Font License), auto-hospedadas.
- Escena, coreografía, chorro y tipografía armados para este manual.

Por consigna del brief, la página no incluye teléfonos, WhatsApp, correos, formularios ni enlaces a redes sociales. La atribución es un texto interno visible desde el botón **Créditos**.

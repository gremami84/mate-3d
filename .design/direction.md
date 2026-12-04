# Direction — Still life on warm paper

**THESIS** — Un manual de cebado que se mira como una naturaleza muerta impresa: el mate y el termo son la fotografía, la tipografía es el pie de foto, y el agua se dibuja en código solo cuando el paso lo pide.

**PRODUCT / USER / PRIMARY GOAL**
Guía interactiva de 6 pasos para alguien que nunca cebó (o ceba mal). Acción primaria: avanzar un paso. Debe entenderse en 5 segundos: es un manual, hay pasos, se puede recorrer.

**OWN-WORLD**
Papel hueso, tinta cálida, terracota de calabaza, verde de yerba. Nada de vidrio, neón, degradados violeta ni tarjetas flotantes. La escena 3D es fotografía de producto, no un demo de Three.js.

**STORY**
Portada (todavía no hay mate) → los seis gestos → la ronda compartida. El termo entra y se inclina solo cuando hay que cebar; el chorro aparece únicamente en los pasos 3 y 5.

**FIRST VIEWPORT**
Mitad izquierda: título serif enorme sobre papel con scrim; mitad derecha: mate y termo en 3D con sombra de contacto. Se ve el título, se ve el objeto, se ve el botón Empezar. Nada más.

**FORM**
Composición editorial asimétrica: columna de texto de 34rem a la izquierda, rail vertical de pasos al borde derecho, hairline de progreso al pie. Mobile: escena arriba (52svh), hoja de papel abajo con el mismo orden tipográfico.

**FINISH**
Tipografía Instrument Serif / Instrument Sans; botones rectangulares de radio 2px; una sola aside con regla terracota; grano de papel al 3%; movimiento calmado (cámara 800ms, texto 400ms) y `prefers-reduced-motion` sin desplazamientos.

**HIERARCHY** — 1) el mate en escena, 2) el título del paso, 3) el cuerpo, 4) la navegación. El contador es deliberadamente pequeño.

**COLOR (con trabajo asignado)**
- `--paper` #F3EADB: superficie, papel.
- `--ink` #1F1A14: tipografía y botón sólido.
- `--muted` #6F6252: texto secundario (>= 4.5:1 sobre papel).
- `--accent` #A6472A: progreso, números de paso, reglas. Único acento cálido.
- `--olive` #55612F: referencia a la yerba, solo en micro-detalles.
- `--water` #CBDCC3: exclusivo del chorro y su brillo.

**IMAGERY** — none (las imágenes son los dos GLB locales). Sin fotos, sin logos, sin avatares.

**SIGNATURE** — El chorro de agua generado por código: una cinta con brillo de fresnel que sale de la boca del termo inclinado y cae justo en el hueco del mate.

**RESPONSIVE** — 360, 390, 768, 1024, 1440. Mobile no es un desktop comprimido: la escena pasa arriba, el texto abajo, los botones a ancho completo y táctil de 48px.

**MOTION** — Cámara y objetos con amortiguación exponencial (sin rebotes). Texto entra 12px + fade. Chorro continuo solo en pasos con agua. Reduced motion: sin transición de cámara, sin flotación, sin parallax.

**ANTI-GENERIC**
- No: hero centrado, tarjetas repetidas, glassmorphism, glow, gradientes de texto, emoji como íconos, "01/02/03" idénticos.
- Sí: una composición fotográfica con papel, números monoespaciados, botones rectangulares, rail vertical.

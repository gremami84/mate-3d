# Direction — Still life on warm paper

Manual de cebado que se mira como una naturaleza muerta impresa: los objetos 3D son la fotografía, la tipografía es el pie de foto y el agua se dibuja en código solo cuando el paso lo pide.

## THESIS

Un manual, no una demo de Three.js. La escena explica el gesto; el texto lo nombra; la navegación no compite con nada.

## WORLD

- Papel hueso `#f3eadb`, tinta cálida `#1f1a14`, terracota de calabaza `#a6472a`, verde de yerba `#55612f`, agua `#cbdcc3`.
- Nada de vidrio, neón, degradados violeta, tarjetas flotantes ni brillos decorativos.
- Composición editorial asimétrica: columna de 38 rem a la izquierda, escena en los dos tercios derechos, rail numérico al borde.
- Un solo acento cálido con trabajo asignado: progreso, números de paso, regla del dato al margen.

## HIERARCHY

1. El objeto en escena (mate / termo).
2. El título del paso (serif, 28–52 px).
3. El cuerpo (18 px, 42 ch) y el dato “Al margen”.
4. La navegación (botones rectangulares de radio 2 px) y el contador, deliberadamente pequeño.

## LAYOUT

- **Desktop ≥ 900 px:** canvas fijo a pantalla completa; contenido superpuesto con scrim de papel; rail vertical a la derecha; HUD al pie con hairline de progreso.
- **Mobile < 900 px:** escena en la mitad superior (50 svh) y hoja de papel debajo; rail horizontal arriba del HUD; botones de 48 px a ancho completo.
- **Landscape de teléfono:** split 44 / 56 con texto scrolleable, sin scroll horizontal.

## TYPE

- Display: **Instrument Serif**, 400 e itálica, tracking −0.02 em.
- Texto: **Instrument Sans**, 400–600.
- Datos y labels: monoespaciada del sistema, 10–11 px, tracking 0.16 em.
- Auto-hospedadas (subset latin) para que no haya pedidos externos ni FOUT de terceros.

## MOTION

- Cámara y objetos con amortiguación exponencial (`1 − e^(−λ·dt)`), sin rebotes.
- Texto: 8 px + fade de 170 ms, en dos tiempos (sale / entra).
- Agua: shader continuo, único movimiento permanente y solo en los pasos 3 y 5.
- `prefers-reduced-motion`: cámara instantánea, sin parallax, agua al 40 %.

## SIGNATURE

El chorro: una cinta cúbica con fresnel, vetas viajeras, gotas y ondas de impacto, generada enteramente en código. Es el único elemento que se mueve sin que el usuario lo pida, y por eso se reserva para los dos momentos de agua.

## DECISIONES Y LÍMITES

- **No hay mano que sostenga el termo.** En los pasos de agua el termo se eleva y se inclina solo; la sombra de contacto en el piso mantiene la lectura de “objeto sostenido” sin una mano modelada.
- **El mate incluye su propio soporte y su bombilla.** No se puede “quitar y volver a poner” la bombilla real; el paso 4 se cuenta con cámara baja, inclinación y texto, no con una animación de extracción.
- **El segundo mate del paso 6 es un clon del mismo GLB** (mismo soporte), separado en profundidad para que se lea como otra ronda.
- **Sin audio** y sin scroll narrativo largo: seis pasos discretos.
- **El tip “Al margen” se oculta en landscape de teléfono** por espacio; sigue disponible en portrait y desktop.
- El chorro no refracta el mate ni simula fluido: es una cinta con shader, suficiente para la lectura del gesto.

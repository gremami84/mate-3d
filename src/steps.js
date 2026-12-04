// Contenido del manual. Una sola fuente para UI, escena y metadatos.

export const STEPS = [
  {
    id: 'portada',
    label: 'Portada',
    kicker: 'Un ritual de todos los días',
    title: 'Cómo cebar un buen mate.',
    body: '',
    tip: '',
    water: false,
  },
  {
    id: 'yerba',
    label: 'La yerba',
    kicker: 'El llenado',
    title: 'Primero, la yerba',
    body:
      'Llená el mate hasta dos tercios. Si te pasás, el agua no tiene dónde moverse; si te quedás corto, la cebada sale aguada y sin cuerpo.',
    tip:
      'Un mate de calabaza nuevo pide un primer cebado con agua tibia y un rato de reposo. Después, todo es más fácil.',
    water: false,
  },
  {
    id: 'montanita',
    label: 'La montañita',
    kicker: 'El hueco',
    title: 'Hacé la montañita',
    body:
      'Incliná el mate y juntá la yerba contra una pared. Del otro lado tiene que quedar un hueco limpio: ahí va a entrar la bombilla sin taparse.',
    tip:
      'La inclinación va hacia el lado opuesto al que vas a cebar. Es el gesto que más cambia el resultado.',
    water: false,
  },
  {
    id: 'agua-tibia',
    label: 'Agua tibia',
    kicker: 'El primer chorro',
    title: 'Un poco de agua tibia',
    body:
      'Echá agua tibia sobre el hueco, bien despacio. Solo un poco: la yerba la absorbe y se acomoda. Si aparece espuma, no importa.',
    tip:
      'Agua a 75–80 °C, nunca hirviendo. Si el termo está muy caliente, dejá que el agua descanse un minuto.',
    water: true,
  },
  {
    id: 'bombilla',
    label: 'La bombilla',
    kicker: 'La colocación',
    title: 'Ahora, la bombilla',
    body:
      'Tapá la boca de la bombilla con el pulgar y entrala por el hueco hasta el fondo. Apoyala contra la pared de yerba y recién ahí soltá.',
    tip:
      'La bombilla no se revuelve. Si la movés después de cebar, el polvillo sube y el mate se lava.',
    water: false,
  },
  {
    id: 'ceba',
    label: 'Cebá',
    kicker: 'La ronda',
    title: 'Cebá. Sin apuro',
    body:
      'Cebá cerca de la bombilla y siempre en el mismo lugar. Un chorro corto por vez: así el agua empuja el sabor y no revuelve la yerba.',
    tip:
      'La primera cebada se prueba o se descarta: es la más amarga. La segunda ya es el mate de verdad.',
    water: true,
  },
  {
    id: 'compartir',
    label: 'Compartir',
    kicker: 'La ronda',
    title: 'El mejor paso: compartirlo',
    body:
      'Se pasa de mano en mano y siempre ceba la misma persona. El primero va para quien te acompaña; el último, para el que ceba.',
    tip:
      'Gracias, vuelta, gracias. La ronda se agradece de a uno: es la forma de decir que está rico.',
    water: false,
  },
]

export const STEP_COUNT = STEPS.length - 1 // la portada no es un paso

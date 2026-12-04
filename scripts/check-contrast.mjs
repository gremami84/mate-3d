// Verificación de contraste WCAG 2.1 de los tokens de texto.
// Uso: node scripts/check-contrast.mjs
const tokens = {
  paper: '#f3eadb',
  paperRaised: '#faf4e9',
  paperDeep: '#e7dac5',
  ink: '#1f1a14',
  inkSoft: '#453b30',
  muted: '#6f6252',
  accent: '#a6472a',
  accentDeep: '#7d341d',
  olive: '#55612f',
}

const pairs = [
  ['ink', 'paper', 4.5, 'títulos y texto principal'],
  ['inkSoft', 'paper', 4.5, 'párrafos'],
  ['muted', 'paper', 4.5, 'texto secundario / labels'],
  ['muted', 'paperRaised', 4.5, 'texto secundario sobre papel elevado'],
  ['accent', 'paper', 4.5, 'números de paso'],
  ['accentDeep', 'paper', 4.5, 'énfasis del título'],
  ['olive', 'paper', 4.5, 'detalle de yerba'],
  ['ink', 'paperRaised', 4.5, 'texto sobre panel'],
  ['paper', 'ink', 4.5, 'botón sólido'],
  ['paper', 'accent', 4.5, 'texto sobre acento'],
]

const parse = (hex) => {
  const normalized = hex.replace('#', '')
  return [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16) / 255)
}

const luminance = (hex) => {
  const [r, g, b] = parse(hex).map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

let failures = 0
console.log('Contraste WCAG 2.1 AA\n')
for (const [fg, bg, minimum, label] of pairs) {
  const ratio = contrast(tokens[fg], tokens[bg])
  const pass = ratio >= minimum
  if (!pass) failures += 1
  console.log(
    `${pass ? 'PASS' : 'FAIL'}  ${ratio.toFixed(2)}:1  ${fg} sobre ${bg} (${minimum}:1 mínimo) — ${label}`,
  )
}

console.log(`\n${pairs.length - failures}/${pairs.length} pares cumplen AA.`)
process.exit(failures === 0 ? 0 : 1)

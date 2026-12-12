// Línea temporal, capa 1: fronteras de cada fecha entre 1886 y 2019, de CShapes 2.0 (ETH Zúrich, icr.ethz.ch/data/cshapes).
// Cada pieza lleva su fecha de inicio y de fin (ini, fin: AAAAMMDD) y se filtra en la web por el año elegido.
// id: el país actual que contiene su capital, para el color y los líderes. Se guarda en public/data/historia.json.
// Requiere data-src/cshapes/CShapes-2.0.geojson (no está en git: bajarlo de la web de CShapes).
import fs from 'node:fs'
import { topology } from 'topojson-server'
import { presimplify, simplify, quantile } from 'topojson-simplify'
import { feature, quantize } from 'topojson-client'

const cs = JSON.parse(fs.readFileSync('data-src/cshapes/CShapes-2.0.geojson')).features
const topo = JSON.parse(fs.readFileSync('public/data/unidades.json'))
const actuales = feature(topo, topo.objects.u).features
const anillos = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates
const dentro = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c }
const en = (pt, g) => anillos(g).some(p => dentro(pt, p[0]) && !p.slice(1).some(h => dentro(pt, h)))
// País soberano actual en el que cae un punto (los territorios en disputa cuentan como su país de iure)
const soberano = pt => { const u = actuales.find(f => en(pt, f.geometry)); return u && (u.properties.sov || u.id) }
const fecha = (a, m, d) => a * 10000 + m * 100 + d
// Centro aproximado de la pieza más grande, para el rótulo
function rotulo(g) {
  const area = r => Math.abs(r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y }, 0) / 2)
  const p = anillos(g).sort((a, b) => area(b[0]) - area(a[0]))[0][0]
  const xs = p.map(c => c[0]), ys = p.map(c => c[1])
  let pt = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
  if (!dentro(pt, p)) { const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]); pt = dentro(c, p) ? c : p[Math.floor(p.length / 2)] }
  return pt.map(v => +v.toFixed(2))
}
const piezas = cs.map((f, i) => {
  const p = f.properties
  const id = soberano([p.caplong, p.caplat]) || soberano(rotulo(f.geometry)) || null
  return { type: 'Feature', id: i, properties: { n: p.cntry_name, id, ini: fecha(p.gwsyear, p.gwsmonth, p.gwsday), fin: fecha(p.gweyear, p.gwemonth, p.gweday), r: rotulo(f.geometry) }, geometry: f.geometry }
})
// Huecos: territorios actuales que CShapes no registra en algunas fechas (Groenlandia, Arabia antes de 1932, islas pequeñas,
// microestados). Se rellenan con su forma actual en esas fechas; llevan u (el territorio actual) y n = 'u:' + u, y su
// dependencia, si la había, va en src/historia-colonias.js con esa misma clave.
const INI = 18860101, FIN = 20191231
const cajasCS = new Map()
const cajaCS = f => { if (!cajasCS.has(f)) { const c = anillos(f.geometry).flatMap(p => p[0]); cajasCS.set(f, [Math.min(...c.map(v => v[0])), Math.max(...c.map(v => v[0])), Math.min(...c.map(v => v[1])), Math.max(...c.map(v => v[1]))]) } return cajasCS.get(f) }
const huecos = []
for (const u of actuales) {
  const id = u.properties.id
  if (!id || /^X_/.test(id) || id === 'ATA') continue
  const pt = rotulo(u.geometry)
  // Puntos de muestra dentro del territorio (rejilla 9×9); hay hueco cuando menos de la mitad cae en alguna pieza de CShapes
  const xs = anillos(u.geometry).flatMap(p => p[0].map(c => c[0])), ys = anillos(u.geometry).flatMap(p => p[0].map(c => c[1]))
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  let mu = []
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const q = [x0 + (x1 - x0) * (i + 0.5) / 9, y0 + (y1 - y0) * (j + 0.5) / 9]; if (en(q, u.geometry)) mu.push(q) }
  if (!mu.length) mu = [pt]
  const cajaU = [x0, x1, y0, y1]
  const cerca = cs.filter(f => { const c = cajaCS(f); return c[0] <= cajaU[1] && c[1] >= cajaU[0] && c[2] <= cajaU[3] && c[3] >= cajaU[2] })
  const porMuestra = mu.map(q => cerca.filter(f => en(q, f.geometry)).map(f => { const p = f.properties; return [fecha(p.gwsyear, p.gwsmonth, p.gwsday), fecha(p.gweyear, p.gwemonth, p.gweday)] }))
  const cortes = [...new Set([INI, FIN, ...porMuestra.flat(2)])].filter(x => x >= INI && x <= FIN).sort((a, b) => a - b)
  const tramos = []
  for (let k = 0; k < cortes.length - 1; k++) {
    const m = (cortes[k] + cortes[k + 1]) / 2
    const cubiertos = porMuestra.filter(iv => iv.some(([a, b]) => a <= m && b >= m)).length
    if (cubiertos < mu.length / 2) { const ult = tramos.at(-1); if (ult && ult[1] === cortes[k]) ult[1] = cortes[k + 1]; else tramos.push([cortes[k], cortes[k + 1]]) }
  }
  for (const [a, b] of tramos) if (b - a > 10000) huecos.push({ type: 'Feature', id: piezas.length + huecos.length, properties: { n: 'u:' + id, u: id, id: u.properties.sov || id, ini: a, fin: b, r: pt }, geometry: u.geometry })
}
console.log('Huecos rellenados con la forma actual:', huecos.length, [...new Set(huecos.map(h => h.properties.u))].join(' '))
piezas.push(...huecos)
let t = topology({ h: { type: 'FeatureCollection', features: piezas } }, 1e5)
t = presimplify(t); t = simplify(t, quantile(t, 0.6)); t = quantize(t, 1e4)
fs.writeFileSync('public/data/historia.json', JSON.stringify(t))
console.log(piezas.length, 'piezas;', (fs.statSync('public/data/historia.json').size / 1e6).toFixed(2), 'MB')
const sin = piezas.filter(p => !p.properties.id).map(p => p.properties.n)
if (sin.length) console.log('Sin país actual:', [...new Set(sin)].join(', '))
// Nombres distintos, para traducirlos (scripts/historia-nombres)
fs.writeFileSync('data-src/cshapes/nombres.json', JSON.stringify([...new Set(piezas.filter(p => !p.properties.u).map(p => p.properties.n))].sort(), null, 1))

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
let t = topology({ h: { type: 'FeatureCollection', features: piezas } }, 1e5)
t = presimplify(t); t = simplify(t, quantile(t, 0.6)); t = quantize(t, 1e4)
fs.writeFileSync('public/data/historia.json', JSON.stringify(t))
console.log(piezas.length, 'piezas;', (fs.statSync('public/data/historia.json').size / 1e6).toFixed(2), 'MB')
const sin = piezas.filter(p => !p.properties.id).map(p => p.properties.n)
if (sin.length) console.log('Sin país actual:', [...new Set(sin)].join(', '))
// Nombres distintos, para traducirlos (scripts/historia-nombres)
fs.writeFileSync('data-src/cshapes/nombres.json', JSON.stringify([...new Set(piezas.map(p => p.properties.n))].sort(), null, 1))

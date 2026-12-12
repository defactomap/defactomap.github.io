// Comprueba public/data/historia-facto.json: la capa de facto de cada año de la línea temporal.
// Formato: { "AAAA": [Feature, ...] }. Cada Feature:
//   properties: { tipo: 'zona' | 'frente', nombre, control?, nota?, fuente (URL), reemplaza? (id de DISPUTAS que ese año no se pinta) }
//   geometry: zona → Polygon o MultiPolygon (anillos cerrados); frente → LineString o MultiLineString. Coordenadas [lon, lat].
import fs from 'node:fs'
import { DISPUTAS } from '../src/reconocimiento.js'
const d = JSON.parse(fs.readFileSync('public/data/historia-facto.json'))
const err = []
const punto = (c, donde) => { if (!Array.isArray(c) || c.length !== 2 || !(Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90)) err.push(`${donde}: coordenada mal ${JSON.stringify(c)}`) }
for (const [a, fs_] of Object.entries(d)) {
  if (!/^\d{4}$/.test(a) || +a < 1886 || +a > 2025) err.push(`Año no válido: ${a}`)
  if (!Array.isArray(fs_)) { err.push(`${a}: no es una lista`); continue }
  fs_.forEach((f, i) => {
    const w = `${a}[${i}]`, p = f.properties || {}, g = f.geometry || {}
    if (f.type !== 'Feature') err.push(`${w}: type debe ser Feature`)
    if (!['zona', 'frente'].includes(p.tipo)) err.push(`${w}: tipo debe ser zona o frente`)
    if (!p.nombre) err.push(`${w}: falta nombre`)
    if (!/^https?:\/\//.test(p.fuente || '')) err.push(`${w}: falta la fuente (URL)`)
    if (p.reemplaza && !DISPUTAS[p.reemplaza]) err.push(`${w}: reemplaza ${p.reemplaza}, que no está en DISPUTAS`)
    if (p.tipo === 'zona') {
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null
      if (!polys) { err.push(`${w}: una zona necesita Polygon o MultiPolygon`); return }
      for (const r of polys.flat()) { if (r.length < 4 || r[0][0] !== r.at(-1)[0] || r[0][1] !== r.at(-1)[1]) err.push(`${w}: anillo sin cerrar o con menos de 4 puntos`); r.forEach(c => punto(c, w)) }
    }
    if (p.tipo === 'frente') {
      const ls = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : null
      if (!ls) { err.push(`${w}: un frente necesita LineString o MultiLineString`); return }
      for (const l of ls) { if (l.length < 2) err.push(`${w}: línea con menos de 2 puntos`); l.forEach(c => punto(c, w)) }
    }
  })
}
if (err.length) { console.error(err.join('\n')); process.exit(1) }
console.log('historia-facto.json correcto:', Object.keys(d).length, 'años,', Object.values(d).flat().length, 'elementos')

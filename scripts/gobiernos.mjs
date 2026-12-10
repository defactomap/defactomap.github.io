// Quién gobierna cada subregión (regiones.json) y de qué partido, desde Wikidata. Se puede lanzar a diario.
// Sirve para situarlas en el eje izquierda-derecha en la vista de política, como los estados.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
const QID = {
  'Cataluña': 'Q5705', 'País Vasco': 'Q3995', 'Galicia': 'Q3908', 'Canarias': 'Q5813', 'Andalucía': 'Q5783', 'Cerdeña': 'Q1462', 'Sicilia': 'Q1460',
  'Baviera': 'Q980', 'Alberta': 'Q1951', 'Bougainville': 'Q18826', 'Gagauzia': 'Q164819', 'Karakalpakistán': 'Q484245', 'Texas': 'Q1439', 'Hawái': 'Q782',
  'Córcega': 'Q14112', 'Bretaña': 'Q12130', 'Escocia': 'Q22', 'Irlanda del Norte': 'Q26', 'Gales': 'Q25', 'Flandes': 'Q9337', 'Véneto': 'Q1243',
  'Tirol del Sur': 'Q15124', 'República Srpska': 'Q11196', 'Kurdistán iraquí': 'Q205047', 'Xinjiang': 'Q34800', 'Tíbet': 'Q17269', 'Quebec': 'Q176', 'Chechenia': 'Q5187'
}
// Donde Wikidata no tiene el cargo o lo tiene desfasado, la persona que lo ocupa
const FIJO = { 'Canarias': 'Q5859396', 'Kurdistán iraquí': 'Q5892168' }
const https = s => s?.replace('http://', 'https://')
const hoy = new Date().toISOString().slice(0, 10)
const id = v => v?.split('/').pop()
const PARTIDO = `OPTIONAL { ?x p:P102 ?m. ?m ps:P102 ?p; a wikibase:BestRank. FILTER NOT EXISTS { ?m pq:P582 ?f2 } FILTER NOT EXISTS { ?p wdt:P576 ?fin } OPTIONAL { ?m pq:P580 ?pini } } OPTIONAL { ?x wdt:P18 ?img }`
const cand = {}
const pon = (k, b) => (cand[k] ??= []).push({ x: id(b.x.value), nombre: b.xLabel.value, foto: https(b.img?.value), desde: b.ini?.value?.slice(0, 10), partido: b.pLabel?.value, partidoId: id(b.p?.value), pini: b.pini?.value || '' })
const por = Object.fromEntries(Object.entries(QID).map(([k, q]) => [q, k]))
// Jefatura de gobierno (P6) y titulares del cargo propio de la región
for (const b of await sparql(`SELECT ?e ?x ?xLabel ?ini ?p ?pLabel ?pini ?img WHERE { VALUES ?e { ${Object.values(QID).map(q => 'wd:' + q).join(' ')} }
  { ?e p:P6 ?s. ?s ps:P6 ?x; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?f } OPTIONAL { ?s pq:P580 ?ini } }
  UNION { ?e wdt:P1313 ?o. ?o wdt:P1001 ?e. ?x p:P39 ?s. ?s ps:P39 ?o; pq:P580 ?ini. FILTER NOT EXISTS { ?s pq:P582 ?f } }
  ${PARTIDO} ${ETIQUETAS} }`)) pon(por[b.e.value.split('/').pop()], b)
const fijos = Object.fromEntries(Object.entries(FIJO).map(([k, q]) => [q, k]))
for (const b of await sparql(`SELECT ?x ?xLabel ?p ?pLabel ?pini ?img WHERE { VALUES ?x { ${Object.values(FIJO).map(q => 'wd:' + q).join(' ')} } ${PARTIDO} ${ETIQUETAS} }`)) pon(fijos[b.x.value.split('/').pop()], { ...b, fijo: true })
const sal = {}
for (const [k, l] of Object.entries(cand)) {
  // Con FIJO manda la persona fijada; si no, el mandato empezado más reciente (no uno que aún no ha empezado)
  const v = l.filter(c => (!FIJO[k] || c.x === FIJO[k]) && !(c.desde > hoy))
  if (!v.length) continue
  const desde = v.reduce((a, c) => (c.desde || '') > a ? c.desde : a, '')
  const quien = v.filter(c => (c.desde || '') === desde)
  const c = quien.find(c => c.partidoId && quien.every(o => !o.partidoId || o.pini <= c.pini)) || quien[0]
  sal[k] = { nombre: c.nombre, foto: c.foto, desde: c.desde, partido: c.partido, partidoId: c.partidoId }
}
if (Object.keys(sal).length < 20) throw new Error('Datos incompletos: no se guardan')
fs.writeFileSync('public/data/gobiernos.json', JSON.stringify(sal))
console.log(Object.entries(sal).map(([k, v]) => `${k}: ${v.nombre} (${v.partido || 'sin partido'})`).join('\n'))

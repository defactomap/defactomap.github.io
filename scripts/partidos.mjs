// Posición e ideología de los partidos, según Wikidata: los de los parlamentos y los de quienes gobiernan.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
import { PARLAMENTOS } from '../src/reconocimiento.js'
const paises = JSON.parse(fs.readFileSync('public/data/paises.json')).paises
const auto = fs.existsSync('public/data/parlamentos.json') ? JSON.parse(fs.readFileSync('public/data/parlamentos.json')) : {}
const ids = new Set([...Object.values(PARLAMENTOS), ...Object.values(auto)].flatMap(p => p.g.flatMap(g => g[3] || [])))
for (const p of Object.values(paises)) for (const l of [p.gobierno, p.estado, ...(p.estados || [])]) if (l?.partidoId) ids.add(l.partidoId)
const sal = {}
for (const b of await sparql(`SELECT ?x ?k ?vLabel WHERE { VALUES ?x { ${[...ids].map(i => 'wd:' + i).join(' ')} } { ?x wdt:P1387 ?v BIND("pos" AS ?k) } UNION { ?x wdt:P1142 ?v BIND("ideo" AS ?k) } ${ETIQUETAS} }`)) {
  const v = b.vLabel.value
  if (/^Q\d+$/.test(v) || v === 'Baviera') continue // sin traducción, o errores conocidos de la fuente
  const l = (sal[b.x.value.split('/').pop()] ??= { pos: [], ideo: [] })[b.k.value]
  const t = v[0].toLowerCase() + v.slice(1)
  if (!l.includes(t)) l.push(t)
}
if (Object.keys(sal).length < ids.size / 2) throw new Error('Datos de partidos incompletos: no se guardan')
fs.writeFileSync('public/data/partidos.json', JSON.stringify(sal))
console.log(ids.size, 'partidos;', Object.keys(sal).length, 'con ideología o posición')

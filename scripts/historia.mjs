// Línea temporal, capa 2: quién ocupó la jefatura de Estado y la de Gobierno de cada país, con fechas.
// Sale de Wikidata: el cargo de cada país (P1906 jefatura de Estado, P1313 jefatura de Gobierno) y quienes lo
// ocuparon (P39 con fecha de inicio P580 y de fin P582). También cuentan los cargos a los que sustituye (P1365),
// como el Reichspräsident alemán. Faltan casos: Franco, la Segunda República española... se corrigen a mano. Se guarda en public/data/historia-lideres.json.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
const DESDE = '1900'
const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
const por = Object.fromEntries(us.map(u => ['http://www.wikidata.org/entity/' + u.qid, u.id]))
const q = s => s?.split('/').pop()
const out = {}
for (const [k, P] of [['estado', 'P1906'], ['gobierno', 'P1313']]) {
  // Por tandas de países para no pasar del tiempo máximo de Wikidata
  for (let i = 0; i < us.length; i += 20) {
    const V = `VALUES ?p { ${us.slice(i, i + 20).map(u => 'wd:' + u.qid).join(' ')} }`
    const r = await sparql(`SELECT ?p ?x ?xLabel ?ini ?fin ?partido ?partidoLabel ?img WHERE { ${V} ?p wdt:${P}/wdt:P1365* ?cargo. ?x wdt:P31 wd:Q5; p:P39 ?s. ?s ps:P39 ?cargo; pq:P580 ?ini. OPTIONAL { ?s pq:P582 ?fin } FILTER(YEAR(?ini) >= ${DESDE} || (BOUND(?fin) && YEAR(?fin) >= ${DESDE}) || !BOUND(?fin)) OPTIONAL { ?x wdt:P102 ?partido } OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`)
    for (const b of r) {
      const id = por[b.p.value], l = ((out[id] ??= {})[k] ??= [])
      const ini = b.ini.value.slice(0, 10), fin = b.fin?.value.slice(0, 10) || null, x = q(b.x.value)
      if (l.some(e => e.q === x && e.ini === ini)) continue
      l.push({ q: x, nombre: b.xLabel.value, ini, fin, partido: b.partidoLabel?.value, foto: b.img?.value.replace('http://', 'https://') })
    }
  }
}
for (const d of Object.values(out)) for (const l of Object.values(d)) l.sort((a, b) => a.ini.localeCompare(b.ini))
fs.writeFileSync('public/data/historia-lideres.json', JSON.stringify(out))
const n = k => Object.values(out).filter(d => d[k]?.some(e => e.ini < '1990')).length
console.log(Object.keys(out).length, 'países;', n('estado'), 'con jefatura de Estado anterior a 1990;', n('gobierno'), 'con jefatura de Gobierno anterior a 1990')

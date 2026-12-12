// Línea temporal, capa 2: quién ocupó la jefatura de Estado y la de Gobierno de cada país, con fechas.
// Sale de Wikidata: el cargo de cada país (P1906 jefatura de Estado, P1313 jefatura de Gobierno) y quienes lo
// ocuparon (P39 con fecha de inicio P580 y de fin P582). También cuentan los cargos a los que sustituye (P1365),
// como el Reichspräsident alemán. Faltan casos: Franco, la Segunda República española... se corrigen a mano. Se guarda en public/data/historia-lideres.json.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
import { limpiar } from './historia-limpieza.mjs'
const DESDE = '1900'
const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
const por = Object.fromEntries(us.map(u => ['http://www.wikidata.org/entity/' + u.qid, u.id]))
const q = s => s?.split('/').pop()
const out = {}
for (const [k, P] of [['estado', 'P1906'], ['gobierno', 'P1313']]) {
  // Por tandas de países para no pasar del tiempo máximo de Wikidata
  for (let i = 0; i < us.length; i += 20) {
    const V = `VALUES ?p { ${us.slice(i, i + 20).map(u => 'wd:' + u.qid).join(' ')} }`
    const r = await sparql(`SELECT ?p ?x ?xLabel ?cargo ?cargoLabel ?ini ?fin ?img WHERE { ${V} ?p wdt:${P}/wdt:P1365* ?cargo. ?x wdt:P31 wd:Q5; p:P39 ?s. ?s ps:P39 ?cargo; pq:P580 ?ini. OPTIONAL { ?s pq:P582 ?fin } FILTER(YEAR(?ini) >= ${DESDE} || (BOUND(?fin) && YEAR(?fin) >= ${DESDE}) || !BOUND(?fin)) OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`)
    for (const b of r) {
      const id = por[b.p.value], l = ((out[id] ??= {})[k] ??= [])
      const ini = b.ini.value.slice(0, 10), fin = b.fin?.value.slice(0, 10) || null, x = q(b.x.value)
      if (l.some(e => e.q === x && e.ini === ini)) continue
      l.push({ q: x, nombre: b.xLabel.value, cargo: q(b.cargo.value), ini, fin, foto: b.img?.value.replace('http://', 'https://') })
    }
  }
}
// Partido: el que tenía durante el cargo, no el primero que salga. Se miran todas sus afiliaciones (P102) con sus fechas
// (P580/P582) y la fecha de disolución del partido (P576): un partido disuelto antes del cargo nunca vale (p. ej. el NSDAP
// de Karl Carstens, presidente en 1979-1984 por la CDU). Si hay varias sin fechas y no se puede saber cuál, no se pone ninguno.
const gente = [...new Set(Object.values(out).flatMap(d => Object.values(d).flat().map(e => e.q)))], afil = {}
for (let i = 0; i < gente.length; i += 150) {
  const r = await sparql(`SELECT ?x ?partido ?partidoLabel ?pi ?pf ?dis WHERE { VALUES ?x { ${gente.slice(i, i + 150).map(x => 'wd:' + x).join(' ')} } ?x p:P102 ?st. ?st ps:P102 ?partido; wikibase:rank ?rk. FILTER(?rk != wikibase:DeprecatedRank) OPTIONAL { ?st pq:P580 ?pi } OPTIONAL { ?st pq:P582 ?pf } OPTIONAL { ?partido wdt:P576 ?dis } ${ETIQUETAS} }`)
  for (const b of r) (afil[q(b.x.value)] ??= []).push({ n: b.partidoLabel.value, pi: b.pi?.value.slice(0, 10), pf: b.pf?.value.slice(0, 10), dis: b.dis?.value.slice(0, 10) })
}
const partidoEn = (x, ini, fin) => {
  const f = fin || '9999', c = (afil[x] || []).filter(a => !/^Q\d+$/.test(a.n) && (!a.dis || a.dis >= ini) && (!a.pi || a.pi <= f) && (!a.pf || a.pf >= ini))
  const fechados = c.filter(a => a.pi || a.pf)
  if (fechados.length) return fechados.sort((a, b) => (b.pi || '').localeCompare(a.pi || ''))[0].n
  const nombres = [...new Set(c.map(a => a.n))]
  return nombres.length === 1 ? nombres[0] : undefined
}
for (const d of Object.values(out)) for (const l of Object.values(d)) for (const e of l) { const p = partidoEn(e.q, e.ini, e.fin); if (p) e.partido = p }
for (const d of Object.values(out)) for (const l of Object.values(d)) l.sort((a, b) => a.ini.localeCompare(b.ini))
limpiar(out)
fs.writeFileSync('public/data/historia-lideres.json', JSON.stringify(out))
const n = k => Object.values(out).filter(d => d[k]?.some(e => e.ini < '1990')).length
console.log(Object.keys(out).length, 'países;', n('estado'), 'con jefatura de Estado anterior a 1990;', n('gobierno'), 'con jefatura de Gobierno anterior a 1990')

// Línea temporal, capa 2: quién ocupó la jefatura de Estado y la de Gobierno de cada país, con fechas.
// Sale de Wikidata: el cargo de cada país (P1906 jefatura de Estado, P1313 jefatura de Gobierno) y quienes lo
// ocuparon (P39 con fecha de inicio P580 y de fin P582). También cuentan los cargos a los que sustituye (P1365),
// como el Reichspräsident alemán. Faltan casos: Franco, la Segunda República española... se corrigen a mano. Se guarda en public/data/historia-lideres.json.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
import { limpiar } from './historia-limpieza.mjs'
const DESDE = '1900'
const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
// Estados desaparecidos que CShapes pone en el mismo país actual que otro: sus cargos se distinguen en la ficha (src/historia.js)
us.push({ qid: 'Q16957', id: 'DEU', extra: 1 }, { qid: 'Q199841', id: 'YEM', extra: 1 })
const por = Object.fromEntries(us.map(u => ['http://www.wikidata.org/entity/' + u.qid, u.id]))
const q = s => s?.split('/').pop()
const out = {}
for (const [k, P] of [['estado', 'P1906'], ['gobierno', 'P1313']]) {
  // Por tandas de países para no pasar del tiempo máximo de Wikidata
  for (let i = 0; i < us.length; i += 20) {
    const V = `VALUES ?p { ${us.slice(i, i + 20).map(u => 'wd:' + u.qid).join(' ')} }`
    const r = await sparql(`SELECT ?p ?x ?xLabel ?cargo ?cargoLabel ?ini ?fin ?img ?nob WHERE { ${V} ?p wdt:${P}/wdt:P1365* ?cargo. ?x wdt:P31 wd:Q5; p:P39|p:P97 ?s. ?s ps:P39|ps:P97 ?cargo; pq:P580 ?ini. BIND(EXISTS { ?x p:P97 ?s } AS ?nob) OPTIONAL { ?s pq:P582 ?fin } FILTER(YEAR(?ini) >= ${DESDE} || (BOUND(?fin) && YEAR(?fin) >= ${DESDE}) || !BOUND(?fin)) OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`)
    for (const b of r) {
      const id = por[b.p.value], l = ((out[id] ??= {})[k] ??= [])
      const ini = b.ini.value.slice(0, 10), fin = b.fin?.value.slice(0, 10) || null, x = q(b.x.value)
      if (l.some(e => e.q === x && e.ini === ini)) continue
      l.push({ q: x, nombre: b.xLabel.value, cargo: q(b.cargo.value), ...(b.nob?.value === 'true' ? { nob: 1 } : {}), ini, fin, foto: b.img?.value.replace('http://', 'https://') })
    }
  }
}
// Cargos de jefatura de Gobierno que Wikidata no enlaza con el país (primer ministro de Turquía antes de 2018, presidente
// del Consejo de la IV República, jefe del Gobierno de la URSS…): lista a mano en historia-lideres-manual.json
const EXTRA = JSON.parse(fs.readFileSync('scripts/historia-lideres-manual.json')).cargosGobierno || {}
const deCargo = Object.fromEntries(Object.entries(EXTRA).flatMap(([id, cs]) => cs.map(c => [c, id])))
if (Object.keys(deCargo).length) {
  const r = await sparql(`SELECT ?cargo ?x ?xLabel ?ini ?fin ?img WHERE { VALUES ?cargo { ${Object.keys(deCargo).map(c => 'wd:' + c).join(' ')} } ?x wdt:P31 wd:Q5; p:P39 ?s. ?s ps:P39 ?cargo; pq:P580 ?ini. OPTIONAL { ?s pq:P582 ?fin } FILTER(YEAR(?ini) >= ${DESDE} || (BOUND(?fin) && YEAR(?fin) >= ${DESDE}) || !BOUND(?fin)) OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`)
  for (const b of r) {
    const c = q(b.cargo.value), l = ((out[deCargo[c]] ??= {}).gobierno ??= [])
    const ini = b.ini.value.slice(0, 10), fin = b.fin?.value.slice(0, 10) || null, x = q(b.x.value)
    if (l.some(e => e.q === x && e.ini === ini)) continue
    l.push({ q: x, nombre: b.xLabel.value, cargo: c, ini, fin, foto: b.img?.value.replace('http://', 'https://') })
  }
}
// Además, el historial de jefes de Estado (P35) y de Gobierno (P6) del propio país, con fechas (Franco no figura como
// titular del cargo de jefe del Estado en P39, pero sí aquí)
const propios = us.filter(u => !u.extra)
// Monarcas y otras jefaturas que no cuelgan de P1906: cargos cuya jurisdicción (P1001) o país (P17) es el país y que son
// subclase de monarca (Q116): rey de los helenos, emir de Afganistán, gran duque de Luxemburgo…
const NO_CARGO = /obispo|copr[ií]ncipe|consorte|heredero|regente|pretendiente|bishop|co-prince|prince-bishop|consort|shahbanu|hereditary|heir|crown prince|atabeg|creation|regent|pretender|queen mother|wife|spouse/i
for (let i = 0; i < propios.length; i += 8) {
  const V = `VALUES ?p { ${propios.slice(i, i + 8).map(u => 'wd:' + u.qid).join(' ')} }`
  const qMon = V => `SELECT DISTINCT ?p ?cargo ?cargoLabel ?en WHERE { ${V} ?cargo wdt:P1001|wdt:P17 ?p. OPTIONAL { ?cargo rdfs:label ?en FILTER(lang(?en) = 'en') } { ?cargo wdt:P279+ wd:Q116 } UNION { ?cargo wdt:P31/wdt:P279* wd:Q116 } ${ETIQUETAS} }`
  // Si el lote agota el tiempo de Wikidata, se pide país a país
  let cargos0 = await sparql(qMon(V)).catch(() => null)
  if (!cargos0) { cargos0 = []; for (const u of propios.slice(i, i + 8)) cargos0.push(...await sparql(qMon(`VALUES ?p { wd:${u.qid} }`)).catch(e => { console.log('Monarcas: omitido', u.id, e.message); return [] })) }
  const cargos = cargos0.filter(b => !NO_CARGO.test(b.en?.value || '') && !NO_CARGO.test(b.cargoLabel.value))
  if (!cargos.length) continue
  const pais = Object.fromEntries(cargos.map(b => [q(b.cargo.value), por[b.p.value]]))
  const r = await sparql(`SELECT ?cargo ?x ?xLabel ?ini ?fin ?img ?nob WHERE { VALUES ?cargo { ${Object.keys(pais).map(c => 'wd:' + c).join(' ')} } ?x wdt:P31 wd:Q5; p:P39|p:P97 ?s. ?s ps:P39|ps:P97 ?cargo; pq:P580 ?ini. BIND(EXISTS { ?x p:P97 ?s } AS ?nob) OPTIONAL { ?s pq:P582 ?fin } FILTER(YEAR(?ini) >= ${DESDE} || (BOUND(?fin) && YEAR(?fin) >= ${DESDE}) || !BOUND(?fin)) OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`)
  for (const b of r) {
    const c = q(b.cargo.value), id = pais[c], l = ((out[id] ??= {}).estado ??= [])
    const ini = b.ini.value.slice(0, 10), fin = b.fin?.value.slice(0, 10) || null, x = q(b.x.value)
    if (l.some(e => e.q === x && e.ini <= (fin || '9999') && (e.fin || '9999') >= ini)) continue
    l.push({ q: x, nombre: b.xLabel.value, cargo: c, mon: 1, ...(b.nob?.value === 'true' ? { nob: 1 } : {}), ini, fin, foto: b.img?.value.replace('http://', 'https://') })
  }
}
for (const [k, P] of [['estado', 'P35'], ['gobierno', 'P6']]) for (let i = 0; i < propios.length; i += 40) {
  const V = `VALUES ?p { ${propios.slice(i, i + 40).map(u => 'wd:' + u.qid).join(' ')} }`
  for (const b of await sparql(`SELECT ?p ?x ?xLabel ?ini ?fin ?img WHERE { ${V} ?p p:${P} ?s. ?s ps:${P} ?x; pq:P580 ?ini. ?x wdt:P31 wd:Q5. OPTIONAL { ?s pq:P582 ?fin } OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`)) {
    const id = por[b.p.value], l = ((out[id] ??= {})[k] ??= [])
    const ini = b.ini.value.slice(0, 10), fin = b.fin?.value.slice(0, 10) || null, x = q(b.x.value)
    if (ini < '1900' && fin && fin < '1900') continue
    // Si ya está esa persona con un mandato que se solapa, no se repite
    if (l.some(e => e.q === x && e.ini <= (fin || '9999') && (e.fin || '9999') >= ini)) continue
    l.push({ q: x, nombre: b.xLabel.value, cargo: P, ini, fin, foto: b.img?.value.replace('http://', 'https://') })
  }
}
// Lista revisada a mano (scripts/historia-lideres-manual.json): artículo de Wikipedia → Wikidata (nombre, foto)
// La API de Wikidata corta con «too many requests»: se espera y se reintenta
async function pedirWD(q) { for (let i = 0; ; i++) { const t = await fetch('https://www.wikidata.org/w/api.php?' + q, { headers: { 'user-agent': 'map-data-script/0.1' } }).then(r => r.text()); try { return JSON.parse(t) } catch { if (i > 8) throw new Error('Wikidata API: ' + t.slice(0, 80)); await new Promise(r => setTimeout(r, 15000 * (i + 1))) } } }
const MANUAL = JSON.parse(fs.readFileSync('scripts/historia-lideres-manual.json'))
{
  const tit0 = [...new Set(MANUAL.filas.map(f => f[2]))], ent = {}, tit = tit0.filter(t => !/^Q\d+$/.test(t))
  const ids = tit0.filter(t => /^Q\d+$/.test(t))
  if (ids.length) { const r = await pedirWD(new URLSearchParams({ action: 'wbgetentities', format: 'json', ids: ids.join('|'), props: 'labels|claims', languages: 'es|en' })); for (const e of Object.values(r.entities || {})) ent[e.id] = e }
  for (let i = 0; i < tit.length; i += 40) {
    const r = await pedirWD(new URLSearchParams({ action: 'wbgetentities', format: 'json', sites: 'enwiki', titles: tit.slice(i, i + 40).join('|'), props: 'labels|claims|sitelinks', languages: 'es|en', sitefilter: 'enwiki' }))
    for (const e of Object.values(r.entities || {})) if (e.id) ent[e.sitelinks?.enwiki?.title] = e
  }
  for (const [p, k, t, ini, fin] of MANUAL.filas) {
    const e = ent[t]
    if (!e) { console.log('Manual: no encontrado en Wikidata:', t); continue }
    const img = e.claims?.P18?.[0]?.mainsnak?.datavalue?.value
    ;((out[p] ??= {})[k] ??= []).push({ q: e.id, nombre: e.labels?.es?.value || e.labels?.en?.value || t, cargo: 'manual', man: 1, ini, fin, foto: img ? 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(img) : undefined })
  }
  // Reinos de la Commonwealth: el monarca británico de cada momento
  const ukm = (out.GBR?.estado || []).filter(e => !/^P(35|6)$/.test(e.cargo) && e.ini >= '1900' && !e.mon)
  for (const [p, per] of Object.entries(MANUAL.reinos)) {
    if (p.startsWith('_')) continue
    const [a, b] = per
    for (const m of ukm) if (m.ini < (b || '9999') && (m.fin || '9999') > a) ((out[p] ??= {}).estado ??= []).push({ ...m, cargo: 'reino', man: 1, ini: m.ini > a ? m.ini : a, fin: !b ? m.fin : !m.fin || m.fin > b ? b : m.fin })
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

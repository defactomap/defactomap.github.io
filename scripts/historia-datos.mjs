// Línea temporal: datos de cada año que salen de golpe.
// - Wikidata: población (P1082), PIB (P2131), capital (P36) y bandera (P41), con su fecha → public/data/historia-datos.json
// - UCDP/PRIO Armed Conflict Dataset 26.1 (ucdp.uu.se, conflictos armados con 25 o más muertos al año, 1946-2025)
//   → public/data/historia-conflictos.json. Requiere data-src/ucdp/UcdpPrioConflict_v26_1.csv (no está en git).
// Los países del UCDP usan códigos Gleditsch-Ward, los mismos que CShapes: se traducen con data-src/cshapes.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'

const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
const por = Object.fromEntries(us.map(u => ['http://www.wikidata.org/entity/' + u.qid, u.id]))
const out = {}
const tandas = async (q, fn) => { for (let i = 0; i < us.length; i += 40) for (const b of await sparql(q(`VALUES ?p { ${us.slice(i, i + 40).map(u => 'wd:' + u.qid).join(' ')} }`))) fn(b, (out[por[b.p.value]] ??= {})) }
// Series con fecha (población, PIB): un valor por año; si hay varios, el de mejor rango
for (const [k, P] of [['pob', 'P1082'], ['pib', 'P2131']])
  await tandas(V => `SELECT ?p ?v ?t ?r WHERE { ${V} ?p p:${P} ?s. ?s ps:${P} ?v; pq:P585 ?t; wikibase:rank ?r. FILTER(?r != wikibase:DeprecatedRank && YEAR(?t) >= 1886) }`, (b, d) => {
    const a = b.t.value.slice(0, 4), v = Math.round(+b.v.value), pref = b.r.value.endsWith('PreferredRank')
    if (!(d[k] ??= {})[a] || pref) d[k][a] = v
  })
// Con periodo (capital, bandera): [inicio, fin, valor]
for (const [k, P] of [['cap', 'P36'], ['ban', 'P41']])
  await tandas(V => `SELECT ?p ?x ?xLabel ?ini ?fin WHERE { ${V} ?p p:${P} ?s. ?s ps:${P} ?x. OPTIONAL { ?s pq:P580 ?ini } OPTIONAL { ?s pq:P582 ?fin } FILTER(!BOUND(?fin) || YEAR(?fin) >= 1886) ${k === 'cap' ? ETIQUETAS : ''} }`, (b, d) => {
    const v = k === 'cap' ? b.xLabel.value : b.x.value.replace('http://', 'https://')
    if (/^Q\d+$/.test(v)) return
    const e = [b.ini?.value.slice(0, 4) || null, b.fin?.value.slice(0, 4) || null, v]
    if (!(d[k] ??= []).some(x => x.join() === e.join())) d[k].push(e)
  })
for (const d of Object.values(out)) for (const k of ['cap', 'ban']) d[k]?.sort((a, b) => (a[0] || '0').localeCompare(b[0] || '0'))
fs.writeFileSync('public/data/historia-datos.json', JSON.stringify(out))
const n = k => Object.values(out).filter(d => d[k] && Object.keys(d[k]).length).length
console.log('Wikidata:', n('pob'), 'con población,', n('pib'), 'con PIB,', n('cap'), 'con capital,', n('ban'), 'con bandera')

// UCDP: códigos Gleditsch-Ward → país del mapa (el de la pieza más reciente de CShapes con ese código)
const cs = JSON.parse(fs.readFileSync('data-src/cshapes/CShapes-2.0.geojson')).features
const hist = JSON.parse(fs.readFileSync('public/data/historia.json'))
const piezas = hist.objects.h.geometries.map(g => g.properties)
const gw = {}
cs.forEach((f, i) => { const p = f.properties, id = piezas[i]?.id; if (id && (!gw[p.gwcode] || p.gweyear >= gw[p.gwcode][1])) gw[p.gwcode] = [id, p.gweyear] })
// Códigos que CShapes no tiene o ya no usa
Object.assign(gw, { 340: ['SRB'], 345: ['SRB'], 347: ['KOS'], 626: ['SDS'], 678: ['YEM'], 680: ['YEM'], 260: ['DEU'], 265: ['DEU'], 315: ['CZE'], 817: ['VNM'], 816: ['VNM'] })
const ids = s => [...new Set(String(s || '').split(',').map(x => x.trim()).filter(Boolean).map(x => gw[+x]?.[0]).filter(Boolean))]
// CSV con comillas
const filas = fs.readFileSync('data-src/ucdp/UcdpPrioConflict_v26_1.csv', 'utf8').trim().split(/\r?\n/).map(l => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(m => m[2] ?? m[1]).slice(0, -1))
const cab = filas.shift(), c = Object.fromEntries(cab.map((k, i) => [k, i]))
const conf = {}
let sin = 0
for (const f of filas) {
  const v = k => f[c[k]]
  // Los gobiernos se guardan como @ID para escribir su nombre traducido en la web; los grupos, tal cual
  const lado = (k, g) => v(k).startsWith('Government of') ? ids(v(g)).map(x => '@' + x) : [v(k)]
  const loc = ids(v('gwno_loc'))
  if (!loc.length) sin++
  ;(conf[v('year')] ??= []).push({ id: +v('conflict_id'), loc, a: lado('side_a', 'gwno_a'), b: lado('side_b', 'gwno_b'), tipo: +v('type_of_conflict'), int: +v('intensity_level'), terr: v('territory_name') || undefined, inc: +v('incompatibility') })
}
fs.writeFileSync('public/data/historia-conflictos.json', JSON.stringify(conf))
console.log('UCDP:', filas.length, 'conflicto-años,', Object.keys(conf).length, 'años,', sin, 'sin país en el mapa')

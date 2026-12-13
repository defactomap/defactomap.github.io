// Línea temporal: datos de cada año que salen de golpe.
// - Wikidata: población (P1082), PIB (P2131), capital (P36) y bandera (P41), con su fecha → public/data/historia-datos.json
// - UCDP/PRIO Armed Conflict Dataset 26.1 (ucdp.uu.se, conflictos armados con 25 o más muertos al año, 1946-2025)
//   → public/data/historia-conflictos.json. Requiere data-src/ucdp/UcdpPrioConflict_v26_1.csv (no está en git).
// - Banco Mundial: población y PIB desde 1960 donde Wikidata no llega
// - ParlGov (parlgov.org): escaños por partido en cada elección parlamentaria de unos 37 países (UE y OCDE)
//   → public/data/historia-parlamentos.json. Requiere data-src/parlgov/view_election.csv (no está en git).
// Los países del UCDP usan códigos Gleditsch-Ward, los mismos que CShapes: se traducen con data-src/cshapes.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'

const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
// Estados desaparecidos que en CShapes comparten código con uno actual: sus datos van aparte (src/historia.js, CLAVE_PIEZA)
us.push({ id: 'DDR', qid: 'Q16957' }, { id: 'RVN', qid: 'Q180573' }, { id: 'YMD', qid: 'Q199841' })
const por = Object.fromEntries(us.map(u => ['http://www.wikidata.org/entity/' + u.qid, u.id]))
const out = {}
const tandas = async (q, fn) => { for (let i = 0; i < us.length; i += 40) for (const b of await sparql(q(`VALUES ?p { ${us.slice(i, i + 40).map(u => 'wd:' + u.qid).join(' ')} }`))) fn(b, (out[por[b.p.value]] ??= {})) }
// Series con fecha (población, PIB): un valor por año; si hay varios, el de mejor rango
for (const [k, P] of [['pob', 'P1082'], ['pib', 'P2131']])
  await tandas(V => `SELECT ?p ?v ?t ?r WHERE { ${V} ?p p:${P} ?s. ?s ps:${P} ?v; pq:P585 ?t; wikibase:rank ?r. FILTER(?r != wikibase:DeprecatedRank && YEAR(?t) >= 1886) }`, (b, d) => {
    const a = b.t.value.slice(0, 4), v = Math.round(+b.v.value), pref = b.r.value.endsWith('PreferredRank')
    if (!(d[k] ??= {})[a] || pref) d[k][a] = v
  })
// Banco Mundial (api.worldbank.org): población (SP.POP.TOTL) y PIB en dólares corrientes (NY.GDP.MKTP.CD) desde 1960.
// Rellenan los años que Wikidata no tiene (p. ej. Chequia o Alemania antes de 1990, con sus fronteras actuales).
let delBM = 0
for (const [k, ind] of [['pob', 'SP.POP.TOTL'], ['pib', 'NY.GDP.MKTP.CD']]) {
  const r = await fetch(`https://api.worldbank.org/v2/country/all/indicator/${ind}?format=json&per_page=20000&date=1960:2025`).then(r => r.json()).catch(() => null)
  for (const x of r?.[1] || []) {
    const id = x.countryiso3code, d = out[id]
    if (!d || x.value == null) continue
    if ((d[k] ??= {})[x.date] == null) { d[k][x.date] = Math.round(x.value); delBM++ }
  }
}
console.log('Banco Mundial:', delBM, 'datos añadidos')
// Datos sueltos imposibles: un año que se aparta más del 20 % de sus vecinos (que entre ellos casi coinciden), o un último o
// primer valor que salta más del 25 % en uno a tres años. Suelen ser recuentos parciales (solo nacionales) o errores de Wikidata.
const raro = (v, w) => v / w > 1.2 || w / v > 1.2
let quitados = 0
for (const d of Object.values(out)) for (const k of ['pob', 'pib']) {
  const s = d[k]; if (!s) continue
  const a = Object.keys(s).sort(), fuera = []
  for (let i = 0; i < a.length; i++) {
    const v = s[a[i]], p = i > 0 && a[i] - a[i - 1] <= 3 ? s[a[i - 1]] : null, n = i < a.length - 1 && a[i + 1] - a[i] <= 3 ? s[a[i + 1]] : null
    if (k === 'pob' && p && n && raro(v, p) && raro(v, n) && !raro(p, n)) fuera.push(a[i])
    else if (k === 'pob' && p && !n && i === a.length - 1 && (v / p > 1.25 || p / v > 1.25)) fuera.push(a[i])
  }
  for (const x of fuera) { delete s[x]; quitados++ }
}
console.log('Valores de población descartados por imposibles:', quitados)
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

// ParlGov: elecciones al parlamento con escaños por partido, ordenados de izquierda a derecha (left_right, de 0 a 10)
// Lector de CSV con comillas (los campos entre comillas pueden tener comas y saltos de línea)
const csv = f => {
  const t = fs.readFileSync(f, 'utf8'), filas = [[]]
  let c = '', q = false
  for (let i = 0; i < t.length; i++) {
    const x = t[i]
    if (q) { if (x === '"' && t[i + 1] === '"') { c += '"'; i++ } else if (x === '"') q = false; else c += x }
    else if (x === '"') q = true
    else if (x === ',') { filas.at(-1).push(c); c = '' }
    else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; filas.at(-1).push(c); c = ''; filas.push([]) }
    else c += x
  }
  if (c || filas.at(-1).length) filas.at(-1).push(c)
  return filas.filter(f => f.length > 1)
}
const pg = csv('data-src/parlgov/view_election.csv'), pc = Object.fromEntries(pg.shift().map((k, i) => [k, i]))
// Color de cada partido: el suyo en Wikidata (P465), buscando el partido por su artículo de Wikipedia que da ParlGov (party.csv).
// Si ni Wikipedia ni Wikidata tienen color, gris: no se inventa ninguno.
const pp = csv('data-src/parlgov/party.csv'), ppc = Object.fromEntries(pp.shift().map((k, i) => [k, i]))
const tit = {}
for (const f of pp) { const w = f[ppc.wikipedia]; if (/wikipedia\.org\/wiki\//.test(w)) tit[f[ppc.id]] = decodeURIComponent(w.split('/wiki/')[1]).replace(/_/g, ' ') }
const col = {}, ts = [...new Set(Object.values(tit))]
for (let i = 0; i < ts.length; i += 200) for (const b of await sparql(`SELECT ?t ?c WHERE { VALUES ?t { ${ts.slice(i, i + 200).map(t => JSON.stringify(t) + '@en').join(' ')} } ?a schema:about ?x; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t. ?x wdt:P465 ?c }`)) col[b.t.value] ??= '#' + b.c.value.replace('#', '')
// Primero el color que usa Wikipedia ({{party color}}, el mismo de los parlamentos actuales); si no, el de Wikidata
const colW = {}
// Algunas plantillas de Wikipedia dan el color con su nombre CSS
const NOMBRADOS = { orange: '#FFA500', blue: '#0000FF', red: '#FF0000', green: '#008000', yellow: '#FFFF00', purple: '#800080', navy: '#000080', darkblue: '#00008B', lightblue: '#ADD8E6', gold: '#FFD700', brown: '#A52A2A', pink: '#FFC0CB', darkred: '#8B0000', darkgreen: '#006400', teal: '#008080', crimson: '#DC143C', black: '#000000', grey: '#808080', gray: '#808080' }
// Los enlaces de ParlGov a veces apuntan a redirecciones; {{party color}} se prueba con el título final y, si no, con el original
const canon = {}
for (let i = 0; i < ts.length; i += 50) {
  let q
  for (let k = 1; !q; k++) {
    await new Promise(ok => setTimeout(ok, k === 1 ? 1500 : k * 20000))
    const txt = await fetch('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, redirects: 1, titles: ts.slice(i, i + 50).join('|') }), { headers: { 'user-agent': 'map-data-script/0.1' } }).then(r => r.text())
    try { q = JSON.parse(txt) } catch { if (k > 6) throw new Error('Wikipedia no responde: ' + txt.slice(0, 80)) }
  }
  const norm = Object.fromEntries((q.query?.normalized || []).map(n => [n.from, n.to])), red = Object.fromEntries((q.query?.redirects || []).map(n => [n.from, n.to]))
  for (const t of ts.slice(i, i + 50)) { const n = norm[t] || t; canon[t] = red[n] || n }
}
for (let i = 0; i < ts.length; i += 15) {
  const parte = ts.slice(i, i + 15)
  let r
  // Wikipedia limita las peticiones seguidas: se espera y se reintenta
  for (let k = 1; !r; k++) {
    await new Promise(ok => setTimeout(ok, k === 1 ? 1500 : k * 20000))
    const txt = await fetch('https://en.wikipedia.org/w/api.php', { method: 'POST', headers: { 'user-agent': 'map-data-script/0.1', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ action: 'expandtemplates', format: 'json', formatversion: 2, prop: 'wikitext', text: parte.flatMap((t, j) => [`${j}=={{party color|${canon[t] || t}}}`, ...(canon[t] && canon[t] !== t ? [`${j}b=={{party color|${t}}}`] : [])]).join('\n') }) }).then(r => r.text())
    try { r = JSON.parse(txt) } catch { if (k > 6) throw new Error('Wikipedia no responde: ' + txt.slice(0, 80)) }
  }
  for (const l of r.expandtemplates.wikitext.split('\n')) { const m = l.match(/^(\d+)b?==(?:(?:&#35;|#)([0-9a-f]{6})|([a-z]+)\s*$)/i); if (m && m[2] && !/^(f8f9fa|dcdcdc|ffffff|cccccc)$/i.test(m[2])) colW[parte[m[1]]] ??= '#' + m[2].toUpperCase(); else if (m?.[3] && NOMBRADOS[m[3].toLowerCase()]) colW[parte[m[1]]] ??= NOMBRADOS[m[3].toLowerCase()] }
}
const tono = id => colW[tit[id]] || col[tit[id]] || '#9a958a'
const parl = {}
for (const f of pg) {
  const v = k => f[pc[k]]
  if (v('election_type') !== 'parliament' || !+v('seats')) continue
  const l = (parl[v('country_name_short')] ??= {}), e = (l[v('election_date')] ??= { total: +v('seats_total') || 0, g: [] })
  // Los partidos sin nombre corto o los «otros» de ParlGov se agrupan
  const corto = v('party_name_short'), otros = /^(none|other|ind|independent)/i.test(corto) || /^(Others|Independents|one seat)/i.test(v('party_name_english'))
  const n = otros ? 'Otros' : (corto || v('party_name_english')).replace(/\s*\|\s*/g, '/')
  const ya = e.g.find(x => x[0] === n)
  if (ya) ya[1] += +v('seats'); else e.g.push([n, +v('seats'), otros ? '#9a958a' : tono(v('party_id')), otros ? 99 : v('left_right') === '' ? 50 : +v('left_right'), otros ? '' : v('party_name') && v('party_name') !== v('party_name_english') ? `${v('party_name')} (${v('party_name_english')})`.replace(/\s*\|\s*/g, ' / ') : v('party_name_english').replace(/\s*\|\s*/g, ' / ')])
}
const salida = {}
for (const [p, es] of Object.entries(parl)) salida[p] = Object.entries(es).sort((a, b) => a[0].localeCompare(b[0])).map(([fecha, e]) => ({ fecha, total: e.total, g: e.g.sort((a, b) => a[3] - b[3]).map(([n, s, c, , en]) => [n, s, c, en]) }))
// Los países sacados de Wikipedia (scripts/historia-elecciones.mjs, llevan fuente) se conservan
try { for (const [p, es] of Object.entries(JSON.parse(fs.readFileSync('public/data/historia-parlamentos.json')))) { const w = es.filter(e => e.fuente); if (!w.length) continue; salida[p] = salida[p] ? [...w.filter(e => e.fecha < salida[p][0].fecha), ...salida[p]] : w } } catch {}
fs.writeFileSync('public/data/historia-parlamentos.json', JSON.stringify(salida))
console.log('ParlGov:', Object.keys(salida).length, 'países,', Object.values(salida).flat().length, 'elecciones')

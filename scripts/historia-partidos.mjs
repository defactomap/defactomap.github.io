// Línea temporal: nombre de cada partido en los 7 idiomas de la web y su logo, según Wikidata.
// - Partidos de los líderes (historia-lideres.json): se busca entre las afiliaciones (P102) de cada persona el que tiene ese nombre.
// - Partidos de los parlamentos (historia-parlamentos.json): por su artículo de Wikipedia en inglés (el de la ficha de la
//   elección o, en ParlGov, el que da data-src/parlgov/party.csv).
// Se guarda en public/data/historia-partidos.json: { nombre guardado (líderes: «Q de la persona|partido»): { l: { idioma: nombre }, logo } }
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
const LENGUAS = ['es', 'ca', 'en', 'fr', 'de', 'pt', 'it']
const H = { 'user-agent': 'map-data-script/0.1' }
const q = s => s.split('/').pop()
// Wikipedia y Wikidata cortan si se piden muchas cosas seguidas: se espera y se reintenta
async function pedir(u) {
  for (let k = 1; ; k++) {
    await new Promise(ok => setTimeout(ok, k === 1 ? 1500 : k * 20000))
    const txt = await fetch(u, { headers: H }).then(r => r.text())
    try { return JSON.parse(txt) } catch { if (k > 6) throw new Error('Sin respuesta: ' + txt.slice(0, 80)) }
  }
}
const clave = {} // nombre guardado → Q

// Líderes
const lid = JSON.parse(fs.readFileSync('public/data/historia-lideres.json'))
const per = {}
for (const d of Object.values(lid)) for (const l of Object.values(d)) for (const e of l) if (e.partido && e.q) (per[e.q] ??= new Set()).add(e.partido)
const gente = Object.keys(per)
for (let i = 0; i < gente.length; i += 150) {
  for (const b of await sparql(`SELECT ?x ?p ?pLabel WHERE { VALUES ?x { ${gente.slice(i, i + 150).map(x => 'wd:' + x).join(' ')} } ?x p:P102/ps:P102 ?p. ${ETIQUETAS} }`))
    // Clave «persona|partido»: hay partidos distintos con el mismo nombre (el Partido Popular de España y el de Letonia)
    if (per[q(b.x.value)]?.has(b.pLabel.value)) clave[q(b.x.value) + '|' + b.pLabel.value] ??= q(b.p.value)
}

// Parlamentos
const parl = JSON.parse(fs.readFileSync('public/data/historia-parlamentos.json'))
const titulo = {} // nombre guardado → artículo en inglés
let pgTit = {}
try {
  const filas = fs.readFileSync('data-src/parlgov/party.csv', 'utf8').split('\n').map(l => { const c = []; let x = '', dentro = false; for (const ch of l) { if (ch === '"') dentro = !dentro; else if (ch === ',' && !dentro) { c.push(x); x = '' } else x += ch } c.push(x); return c })
  const k = Object.fromEntries(filas.shift().map((h, i) => [h.trim(), i]))
  for (const f of filas) {
    const w = f[k.wikipedia] || '', en = f[k.name_english], na = f[k.name]
    if (!/wikipedia\.org\/wiki\//.test(w) || !en) continue
    const t = decodeURIComponent(w.split('/wiki/')[1]).replace(/_/g, ' ')
    pgTit[(na && na !== en ? `${na} (${en})` : en).replace(/\s*\|\s*/g, ' / ')] = t
  }
} catch { console.log('Sin data-src/parlgov/party.csv: solo los partidos de Wikipedia') }
for (const es of Object.values(parl)) for (const e of es) for (const g of e.g) {
  const n = g[3]
  if (!n || typeof n !== 'string' || g[0] === 'Otros') continue
  if (e.fuente) titulo[n] = n
  else if (pgTit[n]) titulo[n] = pgTit[n]
}
const tits = [...new Set(Object.values(titulo))], porTit = {}
for (let i = 0; i < tits.length; i += 50) {
  const r = await pedir('https://www.wikidata.org/w/api.php?' + new URLSearchParams({ action: 'wbgetentities', format: 'json', props: 'sitelinks', sitefilter: 'enwiki', sites: 'enwiki', titles: tits.slice(i, i + 50).join('|') }))
  for (const [id, x] of Object.entries(r.entities || {})) if (!id.startsWith('-') && x.sitelinks?.enwiki) porTit[x.sitelinks.enwiki.title] = id
  // Los títulos que eran redirecciones: se resuelven con Wikipedia
  const faltan = tits.slice(i, i + 50).filter(t => !porTit[t])
  if (faltan.length) {
    const w = await pedir('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, redirects: 1, prop: 'pageprops', ppprop: 'wikibase_item', titles: faltan.join('|') }))
    const norm = Object.fromEntries([...(w.query?.normalized || []), ...(w.query?.redirects || [])].map(n => [n.from, n.to]))
    const item = Object.fromEntries((w.query?.pages || []).filter(p => p.pageprops?.wikibase_item).map(p => [p.title, p.pageprops.wikibase_item]))
    for (const t of faltan) { let x = t; for (let j = 0; j < 3 && norm[x]; j++) x = norm[x]; if (item[x]) porTit[t] = item[x] }
  }
}
for (const [n, t] of Object.entries(titulo)) if (porTit[t]) clave[n] ??= porTit[t]

// Nombres en cada idioma y logo (P154)
const qs = [...new Set(Object.values(clave))], dato = {}
for (let i = 0; i < qs.length; i += 200) {
  for (const b of await sparql(`SELECT ?p ?l ?logo WHERE { VALUES ?p { ${qs.slice(i, i + 200).map(x => 'wd:' + x).join(' ')} } { ?p rdfs:label ?l FILTER(lang(?l) IN (${LENGUAS.map(x => `'${x}'`).join(',')})) } UNION { ?p wdt:P154 ?logo } }`)) {
    const d = (dato[q(b.p.value)] ??= { l: {} })
    if (b.l) d.l[b.l['xml:lang']] = b.l.value
    if (b.logo) d.logo ??= b.logo.value.replace('http://', 'https://')
  }
}
const out = {}
for (const [n, x] of Object.entries(clave)) {
  const d = dato[x]
  if (!d) continue
  out[n] = d.logo ? { l: d.l, logo: d.logo } : { l: d.l }
}
fs.writeFileSync('public/data/historia-partidos.json', JSON.stringify(out))
console.log(Object.keys(out).length, 'partidos;', Object.values(out).filter(x => x.logo).length, 'con logo; sin Wikidata:', Object.keys(titulo).length + Object.values(per).reduce((s, x) => s + x.size, 0) - Object.keys(clave).length)

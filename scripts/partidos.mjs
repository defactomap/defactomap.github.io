// Posición e ideología de los partidos, según Wikidata: los de los parlamentos y los de quienes gobiernan.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'
import { PARLAMENTOS } from '../src/reconocimiento.js'
const paises = JSON.parse(fs.readFileSync('public/data/paises.json')).paises
const auto = fs.existsSync('public/data/parlamentos.json') ? JSON.parse(fs.readFileSync('public/data/parlamentos.json')) : {}
const ids = new Set([...Object.values(PARLAMENTOS), ...Object.values(auto)].flatMap(p => p.g.flatMap(g => g[3] || [])))
for (const p of Object.values(paises)) for (const l of [p.gobierno, p.estado, ...(p.estados || [])]) if (l?.partidoId) ids.add(l.partidoId)
// Y los de quienes gobiernan las subregiones (scripts/gobiernos.mjs)
if (fs.existsSync('public/data/gobiernos.json')) for (const l of Object.values(JSON.parse(fs.readFileSync('public/data/gobiernos.json')))) if (l.partidoId) ids.add(l.partidoId)
const sal = {}
for (const b of await sparql(`SELECT ?x ?k ?vLabel WHERE { VALUES ?x { ${[...ids].map(i => 'wd:' + i).join(' ')} } { ?x wdt:P1387 ?v BIND("pos" AS ?k) } UNION { ?x wdt:P1142 ?v BIND("ideo" AS ?k) } ${ETIQUETAS} }`)) {
  const v = b.vLabel.value
  if (/^Q\d+$/.test(v) || v === 'Baviera') continue // sin traducción, o errores conocidos de la fuente
  const l = (sal[b.x.value.split('/').pop()] ??= { pos: [], ideo: [] })[b.k.value]
  const t = v[0].toLowerCase() + v.slice(1)
  if (!l.includes(t)) l.push(t)
}
// Lo que falta en Wikidata se completa con la ficha (infobox) del artículo en la Wikipedia en inglés
const POSICION = { 'Far-left politics': 'extrema izquierda', 'Left-wing politics': 'izquierda', 'Centre-left politics': 'centroizquierda', Centrism: 'centrismo', 'Centre-right politics': 'centroderecha', 'Right-wing politics': 'derecha', 'Far-right politics': 'extrema derecha', 'Big tent': 'partido atrapalotodo', 'Syncretic politics': 'sincretismo político', 'Radical centrism': 'centrismo' }
const faltan = [...ids].filter(q => !sal[q]?.pos.length || !sal[q]?.ideo.length)
const titulo = {}
for (let i = 0; i < faltan.length; i += 200) for (const b of await sparql(`SELECT ?x ?t WHERE { VALUES ?x { ${faltan.slice(i, i + 200).map(q => 'wd:' + q).join(' ')} } ?a schema:about ?x; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t }`)) titulo[b.t.value] = b.x.value.split('/').pop()
const api = async q => { for (let k = 0; ; k++) { const r = await fetch('https://en.wikipedia.org/w/api.php?format=json&formatversion=2&' + new URLSearchParams(q), { headers: { 'user-agent': 'map-data-script/0.1' } }); if (r.ok) { await new Promise(t => setTimeout(t, 1500)); return r.json() } if (k > 3) throw new Error('Wikipedia ' + r.status); await new Promise(t => setTimeout(t, 30000)) } }
const campo = (w, k) => { const m = w.match(new RegExp('\\n\\s*\\|\\s*' + k + '\\s*=([\\s\\S]*?)(?=\\n\\s*\\||\\n\\}\\})')); return m ? m[1].replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '') : '' }
const enlaces = t => [...t.matchAll(/\[\[([^\]|#]+)/g)].map(m => m[1].trim().replace(/_/g, ' '))
const pendientes = {}
const ts = Object.keys(titulo)
for (let i = 0; i < ts.length; i += 40) {
  const j = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: ts.slice(i, i + 40).join('|') })
  const ali = Object.fromEntries([...(j.query.normalized || []), ...(j.query.redirects || [])].map(r => [r.to, r.from]))
  for (const p of j.query.pages) {
    const w = p.revisions?.[0]?.slots.main.content || '', q = titulo[p.title] || titulo[ali[p.title]] || titulo[ali[ali[p.title]]]
    if (!q) continue
    const l = (sal[q] ??= { pos: [], ideo: [] })
    if (!l.pos.length) for (const e of enlaces(campo(w, 'position'))) if (POSICION[e] && !l.pos.includes(POSICION[e])) l.pos.push(POSICION[e])
    if (!l.ideo.length) pendientes[q] = enlaces(campo(w, 'ideology')).slice(0, 8)
  }
}
// Las ideologías enlazadas se traducen con su etiqueta en español de Wikidata
const todas = [...new Set(Object.values(pendientes).flat())], qde = {}
for (let i = 0; i < todas.length; i += 50) {
  const j = await api({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: todas.slice(i, i + 50).join('|') })
  const ali = Object.fromEntries([...(j.query.normalized || []), ...(j.query.redirects || [])].map(r => [r.to, r.from]))
  for (const p of j.query.pages) if (p.pageprops?.wikibase_item) { qde[p.title] = p.pageprops.wikibase_item; let x = p.title; while (ali[x]) { x = ali[x]; qde[x] = p.pageprops.wikibase_item } }
}
const qs = [...new Set(Object.values(qde))], es = {}
// Para traducirlas después (idiomas.mjs)
fs.mkdirSync('data-src', { recursive: true }); fs.writeFileSync('data-src/ideologias-q.json', JSON.stringify(qs))
for (let i = 0; i < qs.length; i += 300) for (const b of await sparql(`SELECT ?x ?xLabel WHERE { VALUES ?x { ${qs.slice(i, i + 300).map(q => 'wd:' + q).join(' ')} } ${ETIQUETAS} }`)) if (!/^Q\d+$/.test(b.xLabel.value)) es[b.x.value.split('/').pop()] = b.xLabel.value[0].toLowerCase() + b.xLabel.value.slice(1)
let nuevos = 0
for (const [q, l] of Object.entries(pendientes)) { const v = [...new Set(l.map(t => es[qde[t]]).filter(Boolean))]; if (v.length) { sal[q].ideo = v; sal[q].wp = 1; nuevos++ } }
for (const [q, l] of Object.entries(sal)) if (!l.pos.length && !l.ideo.length) delete sal[q]
// En la web se dice «secesionismo», no «separatismo» (la etiqueta de Wikidata)
for (const l of Object.values(sal)) l.ideo = [...new Set(l.ideo.map(t => t.replace(/separatis/g, 'secesionis')))]
console.log(faltan.length, 'incompletos en Wikidata;', nuevos, 'completados con Wikipedia')
if (Object.keys(sal).length < ids.size / 2) throw new Error('Datos de partidos incompletos: no se guardan')
fs.writeFileSync('public/data/partidos.json', JSON.stringify(sal))
console.log(ids.size, 'partidos;', Object.keys(sal).length, 'con ideología o posición')

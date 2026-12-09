// Composición de la cámara baja (o única) de cada país, leída del recuadro de su artículo en la Wikipedia en inglés.
// Partidos, escaños y colores salen de ahí; el orden de izquierda a derecha, de la posición política en Wikidata.
// Los países de PARLAMENTOS (reconocimiento.js) están hechos a mano y no se tocan.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'
import { PARLAMENTOS } from '../src/reconocimiento.js'

const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid)
const porQ = Object.fromEntries(us.map(u => [u.qid, u.id]))
const H = { 'user-agent': 'map-data-script/0.1' }
const espera = ms => new Promise(r => setTimeout(r, ms))
async function wiki(q) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch('https://en.wikipedia.org/w/api.php?format=json&formatversion=2&' + new URLSearchParams(q), { headers: H })
    if (r.ok) { await espera(1500); return r.json() }
    await espera(((+r.headers.get('retry-after') || 30) + 3) * 1000)
  }
  throw new Error('Wikipedia no responde')
}

// 1. Cámara: la baja si el parlamento tiene dos; si no, el propio parlamento
const camara = {}
for (const b of await sparql(`SELECT ?p ?t ?tb WHERE { VALUES ?p { ${us.map(u => 'wd:' + u.qid).join(' ')} }
  ?p wdt:P194 ?l. ?a schema:about ?l; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t.
  OPTIONAL { ?l wdt:P527 ?h. ?h wdt:P31 wd:Q375928. ?ab schema:about ?h; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?tb } }`)) {
  const id = porQ[b.p.value.split('/').pop()]
  if (!PARLAMENTOS[id] && (!camara[id] || b.tb)) camara[id] = (b.tb || b.t).value
}
console.log(Object.keys(camara).length, 'cámaras')

// 2. Recuadro de cada artículo
const texto = {}
const titulos = [...new Set(Object.values(camara))]
for (let i = 0; i < titulos.length; i += 40) {
  const r = await wiki({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: titulos.slice(i, i + 40).join('|') })
  const red = Object.fromEntries([...(r.query.redirects || []), ...(r.query.normalized || [])].map(x => [x.to, x.from]))
  for (const p of r.query.pages) { const c = p.revisions?.[0].slots.main.content; if (c) { texto[p.title] = c; if (red[p.title]) texto[red[p.title]] = c } }
}
const campo = (w, n) => {
  const m = w.match(new RegExp(`\\n\\s*\\|\\s*${n}\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z_0-9]+\\s*=|\\n}})`))
  return m ? m[1] : ''
}
const limpio = s => s.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/<!--[\s\S]*?-->/g, '')
const enlace = s => { const m = s.match(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/); return m && { art: m[1].trim(), nombre: (m[2] || m[1]).replace(/'''?/g, '').trim() } }
const COLOR = /#([0-9a-f]{6}|[0-9a-f]{3})\b/i

function leer(w) {
  const g = limpio(campo(w, 'political_groups1') || campo(w, 'political_groups'))
  const total = +(limpio(campo(w, 'seats1') || campo(w, 'seats')).match(/\d[\d,]*/)?.[0].replace(/,/g, '') || 0)
  const eleccion = limpio(campo(w, 'last_election1') || campo(w, 'last_election')).replace(/\{\{[^|}]*\|([^}]*)}}/g, (_, x) => x.split('|').filter(v => /^\d+$/.test(v)).join('-')).replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<[^>]+>/g, '').trim()
  const grupos = []
  for (const linea of g.split(/\n|<br\s*\/?>/i)) {
    if (!/\[\[/.test(linea)) continue
    const n = [...linea.replace(/\[\[[^\]]*\]\]/g, '').matchAll(/(?:\(|:\s*|–\s*|-\s*)(\d{1,4})\s*(?:\)|seats?|$)/gi)].pop()
    const e = enlace(linea.replace(/\[\[(File|Image):[^\]]*\]\]/gi, ''))
    if (!n || !e || /^(File|Image|Category):/i.test(e.art)) continue
    // Las líneas de bloque (Gobierno, Oposición) no llevan color y suman a los suyos: se descartan si no tienen color
    const color = linea.match(COLOR)?.[0]
    if (!color && /government|opposition|coalition|confidence|supported/i.test(linea)) continue
    grupos.push({ nombre: e.nombre, art: e.art, n: +n[1], color: color ? '#' + color.slice(1).toLowerCase() : null })
  }
  return { grupos, total, eleccion }
}

const sal = {}, fallos = []
for (const [id, t] of Object.entries(camara)) {
  const w = texto[t]
  if (!w) { fallos.push(id + ' (sin artículo)'); continue }
  const { grupos, total, eleccion } = leer(w)
  const suma = grupos.reduce((s, g) => s + g.n, 0)
  // Se acepta si cuadra con el total de escaños, o si faltan pocos (vacantes)
  // Solo se acepta si cuadra (con un margen mínimo de vacantes) y no hay partidos repetidos, señal de dos cámaras mezcladas
  const repes = new Set(grupos.map(g => g.nombre)).size !== grupos.length
  if (!grupos.length || !total || repes || suma > total || total - suma > Math.max(2, total * 0.02)) { fallos.push(`${id} (${suma}/${total})`); continue }
  sal[id] = { camara: t, fecha: eleccion ? 'Elecciones: ' + eleccion : '', total, grupos }
}

// 3. Partidos: QID y posición política para ordenarlos de izquierda a derecha
const arts = [...new Set(Object.values(sal).flatMap(p => p.grupos.map(g => g.art)))]
const qid = {}
for (let i = 0; i < arts.length; i += 50) {
  const r = await wiki({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: arts.slice(i, i + 50).join('|') })
  const red = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) red[x.to] = [...(red[x.from] || [x.from]), x.to]
  for (const p of r.query.pages) if (p.pageprops?.wikibase_item) { qid[p.title] = p.pageprops.wikibase_item; for (const a of red[p.title] || []) qid[a] = p.pageprops.wikibase_item }
}
// Posición política, por su nombre en inglés en Wikidata
const ESCALA = { 'far-left': 0, 'left-wing': 1, 'left-wing politics': 1, 'centre-left': 2, 'centre-left politics': 2, 'centre': 3, 'centrism': 3, 'big tent': 3, 'syncretic politics': 3, 'centre-right': 4, 'centre-right politics': 4, 'right-wing': 5, 'right-wing politics': 5, 'far-right': 6, 'far-right politics': 6, 'radical right': 6 }
const pos = {}
const qs = [...new Set(Object.values(qid))]
for (let i = 0; i < qs.length; i += 400)
  for (const b of await sparql(`SELECT ?x ?e WHERE { VALUES ?x { ${qs.slice(i, i + 400).map(q => 'wd:' + q).join(' ')} } ?x wdt:P1387 ?p. ?p rdfs:label ?e FILTER(lang(?e) = 'en') }`)) {
    const v = ESCALA[b.e.value.toLowerCase()]
    if (v != null) (pos[b.x.value.split('/').pop()] ??= []).push(v)
  }
const lugar = q => pos[q] ? pos[q].reduce((a, b) => a + b, 0) / pos[q].length : 3

const PALETA = ['#8a8f87', '#a39a7d', '#7d8fa3', '#9a7da3', '#7da39a']
const out = {}
for (const [id, p] of Object.entries(sal)) {
  const g = p.grupos.map((x, i) => ({ ...x, q: qid[x.art], k: i }))
  g.sort((a, b) => lugar(a.q) - lugar(b.q) || a.k - b.k)
  out[id] = { camara: p.camara, fecha: p.fecha, fuente: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.camara.replace(/ /g, '_')), g: g.map((x, i) => [x.nombre, x.n, x.color || PALETA[i % PALETA.length], x.q].filter(v => v != null)) }
}
fs.writeFileSync('public/data/parlamentos.json', JSON.stringify(out))
console.log(Object.keys(out).length, 'parlamentos; sin poder leer:', fallos.length)
console.log(fallos.join(', '))

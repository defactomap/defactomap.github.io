// Conflictos armados en curso, sus bandos y las tropas extranjeras desplegadas en cada país.
// - Conflictos: «List of ongoing armed conflicts» de la Wikipedia en inglés (intensidad, lugar y subconflictos)
//   y, de cada artículo, los combatientes de su recuadro: quién combate en cada bando y quién solo lo apoya.
// - Tropas: «List of countries with overseas military bases» (bases y despliegues permanentes en el extranjero).
// Nombres en español: etiquetas de Wikidata.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'

const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid)
const porQ = Object.fromEntries(us.map(u => [u.qid, u.id]))
const H = { 'user-agent': 'map-data-script/0.1' }
const espera = ms => new Promise(r => setTimeout(r, ms))
// Caché local (data-src, fuera del repositorio) para no repetir peticiones al probar
const CACHE = 'data-src/conflictos-cache.json', cache = process.env.CACHE && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE)) : {}
async function wiki(q, metodo) {
  const k = JSON.stringify(q)
  if (process.env.CACHE && cache[k]) return cache[k]
  const v = await wikiYa(q, metodo)
  if (fs.existsSync('data-src')) { cache[k] = v; fs.writeFileSync(CACHE, JSON.stringify(cache)) }
  return v
}
async function wikiYa(q, metodo = 'GET') {
  for (let k = 0; k < 5; k++) {
    const p = new URLSearchParams({ format: 'json', formatversion: 2, ...q })
    const r = metodo === 'POST'
      ? await fetch('https://en.wikipedia.org/w/api.php', { method: 'POST', headers: { ...H, 'content-type': 'application/x-www-form-urlencoded' }, body: p })
      : await fetch('https://en.wikipedia.org/w/api.php?' + p, { headers: H })
    if (r.ok) { await espera(150); return r.json() }
    await espera(((+r.headers.get('retry-after') || 20) + 3) * 1000)
  }
  throw new Error('Wikipedia no responde')
}
const texto = async t => (await wiki({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: t })).query.pages[0].revisions[0].slots.main.content

// Quita notas, comentarios y plantillas de cita (pueden llevar enlaces que no son combatientes)
function limpio(s) {
  s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '')
  let out = '', d = 0
  for (const t of s.split(/(<ref\b[^>]*>|<\/ref\s*>)/i)) { if (/^<ref/i.test(t)) d++; else if (/^<\/ref/i.test(t)) d = Math.max(0, d - 1); else if (!d) out += t }
  for (let i; (i = out.search(/\{\{\s*(efn|refn|notetag|sfn|cite|citation|clarify|better source|cn|citation needed)\b/i)) >= 0;) {
    let d2 = 0, j = i
    for (; j < out.length; j++) { if (out.startsWith('{{', j)) { d2++; j++ } else if (out.startsWith('}}', j)) { d2--; j++; if (!d2) break } }
    out = out.slice(0, i) + out.slice(j + 1)
  }
  return out
}
// Valor de un campo del recuadro, contando llaves y corchetes
function campo(w, n) {
  const m = w.match(new RegExp(`\\n\\s*\\|\\s*${n}\\s*=`))
  if (!m) return ''
  const i = m.index + m[0].length
  let d = 0, j = i
  for (; j < w.length; j++) {
    const dos = w.slice(j, j + 2)
    if (dos === '{{' || dos === '[[') { d++; j++ }
    else if (dos === ']]') { d = Math.max(0, d - 1); j++ }
    else if (dos === '}}') { if (!d) break; d--; j++ }
    else if (!d && w[j] === '\n' && /^\n\s*\|\s*[a-z_0-9]+\s*=/.test(w.slice(j, j + 60))) break
  }
  return w.slice(i, j)
}
const PAIS_ALIAS = { Palestine: 'State of Palestine', 'Gaza Strip': 'State of Palestine', 'Republic of the Congo': 'Republic of the Congo', 'Democratic Republic of Congo': 'Democratic Republic of the Congo', Congo: 'Republic of the Congo' }
// Una bandera seguida de un enlace es la nacionalidad de ese grupo («{{flagicon|Colombia}} [[Desert Wolves]]»), no el país
const banderas = s => [...s.matchAll(/\{\{\s*(flag|flagcountry|flag country|flagu|flagdeco|flagicon|#invoke:flag\s*\|[^|}]*)\s*\|\s*([^|}]+)[^{}]*\}\}(\s*\[\[)?/gi)].filter(m => !(m[3] && /^flag(icon|deco)$/i.test(m[1].trim()))).map(m => ({ i: m.index, t: PAIS_ALIAS[m[2].trim()] || m[2].trim() }))
// «Government of Sudan» o «Armed Forces of Ukraine» representan al propio Estado
const estadoDe = t => t.match(/^(?:Government|Armed Forces|Military|Federal Government|Transitional Government) of (?:the )?(.+?)(?: \(.*\))?$/i)?.[1]
const enlaces = s => [...s.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g)].filter(m => !/^(File|Image|Category|wikt|w):/i.test(m[1])).map(m => ({ i: m.index, t: m[1].trim(), n: (m[2] || m[1]).replace(/'''?/g, '').trim() }))

// 1. La lista: filas con intensidad, lugar y árbol de subconflictos
const lista = await texto('List of ongoing armed conflicts')
const NIVELES = [/Major wars/, /Minor wars/, /Conflicts \(100/, /Skirmishes/]
const filas = []
for (const [k, re] of NIVELES.entries()) {
  const ini = lista.search(new RegExp('===\\s*' + re.source)), fin = lista.indexOf('\n==', ini + 10)
  const sec = lista.slice(ini, fin)
  for (const fila of sec.split(/\n\|-/).slice(1)) {
    const lineas = fila.split('\n')
    const c = lineas.findIndex(l => /^\|\s*\[\[(Asia|Africa|Europe|Americas|North America|South America|Oceania)\]\]/.test(l))
    if (c < 0) continue
    const inicio = +(lineas.slice(0, 3).join(' ').match(/\b(1[89]\d\d|20\d\d)\b/)?.[1] || 0)
    const arbol = limpio(lineas.slice(1, c).join('\n'))
    const fin2 = lineas.findIndex((l, i) => i > c && /^\|\s*(\{\{\s*nts|[\d,]+)/i.test(l))
    const lugar = banderas(lineas.slice(c + 1, fin2 < 0 ? undefined : fin2).join('\n')).map(b => b.t)
    let items = arbol.split('\n').filter(l => /^\*/.test(l)).map(l => ({ nivel: l.match(/^\*+/)[0].length, ...enlaces(l)[0] })).filter(x => x.t)
    if (!items.length) { const e = enlaces(arbol)[0]; if (e) items = [{ nivel: 1, ...e }] }
    if (items.length) filas.push({ intensidad: k, inicio, lugar, items })
  }
}
console.log(filas.length, 'filas;', filas.reduce((s, f) => s + f.items.length, 0), 'artículos')

// 2. Recuadro de cada artículo: combatientes por bando
const arts = [...new Set(filas.flatMap(f => f.items.map(i => i.t)))]
const recuadro = {}, canon = {}
for (let i = 0; i < arts.length; i += 20) {
  const r = await wiki({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: arts.slice(i, i + 20).join('|') })
  const red = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) red[x.to] = [...(red[x.from] || [x.from]), x.to]
  for (const p of r.query.pages) {
    const c = p.revisions?.[0].slots.main.content; if (!c) continue
    for (const a of [p.title, ...(red[p.title] || [])]) { recuadro[a] = c; canon[a] = p.title }
  }
}
const bandos = {}
for (const a of arts) {
  const w = recuadro[a]; if (!w || !/\{\{\s*infobox military conflict/i.test(w)) continue
  const bs = []
  for (const n of ['1', '2', '3', '4']) {
    const v = limpio([campo(w, 'combatant' + n), campo(w, 'combatant' + n + 'a'), campo(w, 'combatant' + n + 'b')].join('\n'))
    if (!v.trim()) continue
    // Lo que va tras «Supported by» es apoyo, no combate
    const corte = v.search(/support(ed)?\s*(by)?\s*:|supported by|supplied by|''+\s*support|\bsupport\b\s*<br|backed by/i)
    const ents = [...banderas(v).map(b => ({ ...b, bandera: 1 })), ...enlaces(v)].sort((x, y) => x.i - y.i)
    bs.push(ents.map(e => ({ t: e.t, n: e.n, bandera: e.bandera, apoyo: corte >= 0 && e.i > corte })))
  }
  if (bs.length >= 2) bandos[a] = bs
}
console.log(Object.keys(bandos).length, 'artículos con bandos')

// 3. Títulos → Wikidata: países del mapa y nombres en español
const titulos = [...new Set([...arts.map(a => canon[a] || a), ...Object.values(bandos).flat(2).flatMap(e => [e.t, estadoDe(e.t)]).filter(Boolean), ...filas.flatMap(f => f.lugar)])]
const qid = {}
for (let i = 0; i < titulos.length; i += 50) {
  const r = await wiki({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: titulos.slice(i, i + 50).join('|') }, 'POST')
  const red = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) red[x.to] = [...(red[x.from] || [x.from]), x.to]
  for (const p of r.query.pages) if (p.pageprops?.wikibase_item) for (const a of [p.title, ...(red[p.title] || [])]) qid[a] = p.pageprops.wikibase_item
}
const es = {}, qs = [...new Set(Object.values(qid))]
const persona = new Set()
for (let i = 0; i < qs.length; i += 300) {
  const V = `VALUES ?x { ${qs.slice(i, i + 300).map(q => 'wd:' + q).join(' ')} }`
  for (const b of await sparql(`SELECT ?x ?l WHERE { ${V} ?x rdfs:label ?l FILTER(lang(?l) = 'es') }`)) es[b.x.value.split('/').pop()] = b.l.value
  for (const b of await sparql(`SELECT ?x WHERE { ${V} ?x wdt:P31 wd:Q5 }`)) persona.add(b.x.value.split('/').pop())
}
// Un grupo armado u organización: no una persona, otro conflicto, la ONU ni un concepto (etiqueta en minúscula)
const conflictoArt = new Set(arts.map(a => canon[a] || a))
const esGrupo = e => !persona.has(qid[e.t]) && !conflictoArt.has(e.t) && !conflictoArt.has(canon[e.t]) && qid[e.t] !== 'Q1065' && !/^[a-záéíóú]/.test(nombre(e.t, e.n)) && !/army|forces|navy|air force|military|police|guard|ministry|government of/i.test(e.t)
const pais = t => porQ[qid[t]] || (estadoDe(t) && porQ[qid[estadoDe(t)]])
const nombre = (t, n) => es[qid[t]] || n || t

// 4. Salida: un conflicto por artículo con bandos; los subconflictos sin bandos propios se omiten
const conflictos = {}
for (const [k, f] of filas.entries()) {
  const lugar = [...new Set(f.lugar.map(pais).filter(Boolean))]
  for (const it of f.items) {
    const bs = bandos[it.t]; if (!bs) continue
    const id = canon[it.t] || it.t
    if (conflictos[id]) continue
    const lados = bs.map(b => {
      const vistos = new Set(), lado = { c: [], a: [], g: [] }
      for (const e of b) {
        const p = pais(e.t)
        if (p) { if (!vistos.has(p)) { vistos.add(p); lado[e.apoyo ? 'a' : 'c'].push(p) } }
        else if (!e.bandera && !e.apoyo && lado.g.length < 6 && esGrupo(e) && !lado.g.includes(nombre(e.t, e.n))) lado.g.push(nombre(e.t, e.n))
      }
      return lado
    }).filter(l => l.c.length || l.a.length || l.g.length)
    if (lados.length < 2 || !lados.some(l => l.c.length || l.a.length)) continue
    conflictos[id] = { n: nombre(id, it.n), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(id.replace(/ /g, '_')), fila: k, prof: it.nivel, intensidad: f.intensidad, inicio: f.inicio, lugar, bandos: lados }
  }
}
console.log(Object.keys(conflictos).length, 'conflictos con algún Estado')

// 5. Bases y despliegues permanentes en el extranjero
const bw = await texto('List of countries with overseas military bases')
const bases = {}
const ESTADOS = { 'United States': 'USA', 'United Kingdom': 'GBR' }
for (const sec of bw.split(/\n==(?!=)\s*/).slice(1)) {
  const de = sec.match(/^([^=\n]+?)\s*==/)?.[1].trim()
  const deId = ESTADOS[de] || pais(de) || porQ[qid[de]]
  if (!de || /background|see also|notes|references|further|external/i.test(de)) continue
  for (const fila of sec.split(/\n\|-/).slice(1)) {
    const b = banderas(fila)[0]; if (!b) continue
    const en = PAIS_ALIAS[b.t] || b.t
    const celdas = limpio(fila.slice(b.i)).replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?|<[^>]+>/g, '').split(/\n\||\|\|/).map(x => x.replace(/^[!|\s]+/, '').trim()).filter(Boolean)
    const det = celdas.join(' · ').replace(/[{}|]+/g, '').replace(/\s+/g, ' ').replace(/[\s·]+$/, '').slice(0, 220)
    const personal = det.match(/(?:est\.?\s*)?~?\b(\d{1,3}(?:,\d{3})+|\d{2,6})\b(?=\s*(?:troops|personnel|soldiers|$| ·))/i)?.[1]
    ;(bases[en] ??= []).push({ de: deId, deN: de, txt: det, personal })
  }
}
// Pasar los anfitriones a países del mapa (se resuelven sus títulos)
const anf = Object.keys(bases).filter(t => !qid[t])
for (let i = 0; i < anf.length; i += 50) {
  const r = await wiki({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: anf.slice(i, i + 50).join('|') }, 'POST')
  const red = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) red[x.to] = [...(red[x.from] || [x.from]), x.to]
  for (const p of r.query.pages) if (p.pageprops?.wikibase_item) for (const a of [p.title, ...(red[p.title] || [])]) qid[a] = p.pageprops.wikibase_item
}
const tropas = {}
let nb = 0
for (const [en, l] of Object.entries(bases)) {
  const h = pais(en); if (!h) continue
  for (const b of l) if (b.de && b.de !== h) { (tropas[h] ??= []).push({ de: b.de, txt: b.txt, ...(b.personal ? { personal: b.personal } : {}) }); nb++ }
}
console.log(nb, 'bases o despliegues en', Object.keys(tropas).length, 'países')

if (Object.keys(conflictos).length < 20) throw new Error('Pocos conflictos: no se guardan')
fs.writeFileSync('public/data/conflictos.json', JSON.stringify({
  fecha: new Date().toISOString().slice(0, 10),
  fuentes: { conflictos: 'https://en.wikipedia.org/wiki/List_of_ongoing_armed_conflicts', tropas: 'https://en.wikipedia.org/wiki/List_of_countries_with_overseas_military_bases' },
  conflictos, tropas
}))

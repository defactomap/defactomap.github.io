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
    if (r.ok) { await espera(200); return r.json() }
    await espera(((+r.headers.get('retry-after') || 30) + 3) * 1000)
  }
  throw new Error('Wikipedia no responde')
}

// 1. Cámara: la baja si el parlamento tiene dos; si no, el propio parlamento. Con su número de escaños en Wikidata
const camara = {}, escanos = {}, nivel = {}
for (const b of await sparql(`SELECT ?p ?t ?tb ?nl ?nh ?baja WHERE { VALUES ?p { ${us.map(u => 'wd:' + u.qid).join(' ')} }
  ?p wdt:P194 ?l. ?a schema:about ?l; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t. OPTIONAL { ?l wdt:P1342 ?nl }
  OPTIONAL { ?l wdt:P527 ?h. OPTIONAL { ?h wdt:P31 ?baja FILTER(?baja = wd:Q375928) } ?ab schema:about ?h; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?tb. OPTIONAL { ?h wdt:P1342 ?nh } } }`)) {
  const id = porQ[b.p.value.split('/').pop()]
  // Puntúa cada parte: cámara baja declarada, o nombre típico de cámara baja; nunca el Senado
  const nota = !b.tb ? 0 : /senate|senat|federal council|council of states|lords|upper|bundesrat/i.test(b.tb.value) ? -1 : b.baja ? 3 : /chamber of deputies|house of (representatives|commons|assembly)|national (assembly|council)|assembly|sejm|duma|congress of deputies/i.test(b.tb.value) ? 2 : -1
  if (!PARLAMENTOS[id] && (!(id in camara) || nota > nivel[id])) { nivel[id] = nota; camara[id] = (nota > 0 ? b.tb : b.t).value; escanos[id] = +((nota > 0 ? b.nh : b.nl)?.value || 0) }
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
// Valor de un campo del recuadro: llega hasta el siguiente campo o el cierre del recuadro, contando llaves y corchetes
// para no cortar en un «}}» o un «|x=» que pertenezcan a una plantilla interna (p. ej. una nota {{efn|…}} de varias líneas)
const campo = (w, n) => {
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
// Quita notas al pie, también anidadas (una nota que desglosa un grupo y dentro otra que desglosa un partido):
// sus listas de partidos repetirían escaños ya contados
function sinNotas(s) {
  // Notas sin expandir ({{efn|…}}, {{refn|…}}…), contando llaves para respetar plantillas internas
  for (let i; (i = s.search(/\{\{\s*(efn|refn|notetag|efn-[a-z]+|sfn|ref label)\s*[|}]/i)) >= 0;) {
    let d = 0, j = i
    for (; j < s.length; j++) { if (s.startsWith('{{', j)) { d++; j++ } else if (s.startsWith('}}', j)) { d--; j++; if (!d) break } }
    s = s.slice(0, i) + s.slice(j + 1)
  }
  let out = '', d = 0
  for (const t of s.split(/(<ref\b[^>]*?\/>|<ref\b[^>]*>|<\/ref\s*>)/i)) {
    if (/^<ref\b[^>]*\/>$/i.test(t)) continue
    if (/^<ref\b/i.test(t)) d++
    else if (/^<\/ref/i.test(t)) d = Math.max(0, d - 1)
    else if (!d) out += t
  }
  return out
}
const limpio = s => sinNotas(s.replace(/<!--[\s\S]*?-->/g, '')).replace(/&#35;/g, '#')
const enlace = s => { const m = s.match(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/); return m && { art: m[1].trim(), nombre: (m[2] || m[1]).replace(/'''?/g, '').trim() } }
const COLOR = /#([0-9a-f]{6}|[0-9a-f]{3})\b/i

// Wikipedia expande las plantillas (colores de partido, sumas, notas) igual que al mostrar la página
// Caché local (data-src, fuera del repositorio) para no repetir peticiones al probar
const CACHE = 'data-src/expansiones.json', cache = fs.existsSync('data-src') && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE)) : {}
async function expandir(titulo, texto) {
  const clave = titulo + ' | ' + texto
  if (cache[clave] != null) return cache[clave]
  const v = await expandirYa(titulo, texto)
  cache[clave] = v
  if (fs.existsSync('data-src')) fs.writeFileSync(CACHE, JSON.stringify(cache))
  return v
}
async function expandirYa(titulo, texto) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch('https://en.wikipedia.org/w/api.php', { method: 'POST', headers: { ...H, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ action: 'expandtemplates', format: 'json', formatversion: 2, prop: 'wikitext', title: titulo, text: texto }) })
    if (r.ok) { await espera(200); return (await r.json()).expandtemplates?.wikitext || '' }
    await espera(((+r.headers.get('retry-after') || 30) + 3) * 1000)
  }
  return ''
}
const SEP = '\n@@@CAMPO@@@\n'
async function leer(titulo, w) {
  // El recuadro numera las cámaras (1, 2) o no las numera: se usa la primera con partidos
  const k = ['1', '', '2', '3'].find(x => campo(w, 'political_groups' + x).trim()) ?? '1'
  const [g0, s0] = (await expandir(titulo, [campo(w, 'political_groups' + k), campo(w, 'seats' + k) || campo(w, 'seats')].join(SEP))).split(SEP)
  const g = limpio(g0 || '').replace(/<\/?(span|div|sup|small|b|i)[^>]*>/gi, m => /background(-color)?:\s*#/i.test(m) ? m : '')
  const total = +(limpio(s0 || '').replace(/<[^>]+>/g, '').match(/\d[\d,]*/)?.[0].replace(/,/g, '') || 0)
  const eleccion = limpio(campo(w, 'last_election1') || campo(w, 'last_election')).replace(/\{\{[^|}]*\|([^}]*)}}/g, (_, x) => x.split('|').filter(v => /^\d+$/.test(v)).join('-')).replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<[^>]+>/g, '').trim()
  // Grupo con nota que lo desglosa: su primer partido sirve para situarlo si el grupo no tiene posición propia
  // (los grupos parlamentarios franceses, p. ej., no la tienen en Wikidata, pero sí Renacimiento o Agrupación Nacional)
  const sustituto = {}
  for (const m of (g0 || '').replace(/<!--[\s\S]*?-->/g, '').matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\][^\n\[]*?<ref\b[^>]*[^/]>((?:(?!\[\[|<\/ref)[\s\S]){0,800})\[\[([^\]|#]+)/gi)) sustituto[m[1].trim()] ??= m[3].trim()
  const grupos = []
  // Miembros sin voto (Jersey: el Bailiff, el Deán…): no son escaños y se descuentan del total
  let sinVoto = false, descuento = 0
  for (const linea of g.split(/\n|<br\s*\/?>|<\/?li>/i)) {
    if (/'''/.test(linea)) { sinVoto = /non-voting|ex[ -]officio/i.test(linea); if (sinVoto) descuento += +(linea.replace(/<[^>]+>/g, '').match(/\((\d+)\)/)?.[1] || 0) }
    if (sinVoto) continue
    const sinEnlace = !/\[\[/.test(linea)
    if (sinEnlace && (!/Legend\/styles|^\s*[*:]/.test(linea) || /'''/.test(linea))) continue
    const n = [...linea.replace(/\(\[\[[^\]|]*\|(\d+)\]\]\)/g, '($1)').replace(/\[\[[^\]]*\]\]/g, '').replace(/<[^>]+>/g, '').matchAll(/(?:\(|:\s*|–\s*|-\s*)(\d{1,4})\s*(?:\)|seats?|$)/gi)].pop()
    const e = sinEnlace ? { art: '', nombre: linea.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/^[\s*:]+/, '').split(/\s*\(/)[0].trim() } : enlace(linea.replace(/\[\[(File|Image):[^\]]*\]\]/gi, ''))
    if (!n || !e?.nombre || /^(File|Image|Category):/i.test(e.art)) continue
    // Las líneas de bloque (Gobierno, Oposición) no llevan color y suman a los suyos: se descartan si no tienen color
    const color = linea.match(COLOR)?.[0]
    // (las palabras se buscan fuera de los enlaces: «Civic Coalition» es un partido, no una cabecera)
    if (/'''/.test(linea) || (!color && /government|opposition|coalition|confidence|supported|majority|minority/i.test(linea.replace(/\[\[[^\]]*\]\]/g, '')))) continue
    if (/^\d+$/.test(e.nombre)) e.nombre = linea.replace(/\[\[[^\]]*\]\]/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/^[\s*:]+/, '').split(/\s*\(/)[0].trim()
    if (!e.nombre) continue
    grupos.push({ nombre: e.nombre, art: e.art, sus: sustituto[e.art], n: +n[1], color: color ? '#' + color.slice(1).toLowerCase() : null })
  }
  if (process.env.VER) console.log('\n#####', titulo, total, '\n' + g.slice(0, 2500), '\n=>', JSON.stringify(grupos.map(x => [x.nombre, x.n])))
  return { grupos, total: total - descuento, eleccion }
}

const sal = {}, fallos = []
for (const [id, t] of Object.entries(camara)) {
  if (process.env.VER && !process.env.VER.split(',').includes(id)) continue
  const w = texto[t]
  if (!w) { fallos.push(id + ' (sin artículo)'); continue }
  const { grupos, eleccion, ...r } = await leer(t, w)
  const suma0 = grupos.reduce((s, g) => s + g.n, 0)
  // El total del recuadro a veces es de otra cámara: vale también el de Wikidata si cuadra mejor
  const total = [r.total, escanos[id]].filter(Boolean).sort((a, b) => Math.abs(a - suma0) - Math.abs(b - suma0))[0]
  const suma = suma0
  // Solo se acepta si cuadra (con un margen mínimo de vacantes) y no hay partidos repetidos, señal de dos cámaras mezcladas
  // Un partido repetido se suma en uno solo, salvo que el total se pase (señal de dos cámaras mezcladas)
  const unidos = []
  for (const g of grupos) { const x = unidos.find(u => u.nombre === g.nombre); if (x) x.n += g.n; else unidos.push({ ...g }) }
  grupos.splice(0, grupos.length, ...unidos)
  if (!grupos.length || !total || suma > total || total - suma > Math.max(2, total * 0.02)) { fallos.push(`${id} (${suma}/${total})`); continue }
  sal[id] = { camara: t, fecha: eleccion ? 'Elecciones: ' + eleccion : '', total, grupos }
}

if (process.env.VER) process.exit()
// 3. Partidos: QID y posición política para ordenarlos de izquierda a derecha
const arts = [...new Set(Object.values(sal).flatMap(p => p.grupos.flatMap(g => [g.art, g.sus]).filter(Boolean)))]
const qid = {}
for (let i = 0; i < arts.length; i += 50) {
  const r = await wiki({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: arts.slice(i, i + 50).join('|') })
  const red = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) red[x.to] = [...(red[x.from] || [x.from]), x.to]
  for (const p of r.query.pages) if (p.pageprops?.wikibase_item) { qid[p.title] = p.pageprops.wikibase_item; for (const a of red[p.title] || []) qid[a] = p.pageprops.wikibase_item }
}
// Posición política, por su nombre en inglés en Wikidata
const ESCALA = { 'far-left': 0, 'left-wing': 1, 'left-wing politics': 1, 'centre-left': 2, 'centre-left politics': 2, 'centre': 3, 'centrism': 3, 'big tent': 3, 'syncretic politics': 3, 'centre-right': 4, 'centre-right politics': 4, 'right-wing': 5, 'right-wing politics': 5, 'far-right': 6, 'far-right politics': 6, 'radical right': 6 }
// Si un partido no tiene posición, se deduce de sus ideologías cuando estas la indican sin ambigüedad
const IDEO = {
  'communism': 0, 'marxism–leninism': 0, 'marxism-leninism': 0, 'anti-capitalism': 0, 'trotskyism': 0, 'maoism': 0,
  'socialism': 1, 'democratic socialism': 1, 'eco-socialism': 1, 'left-wing nationalism': 1, 'left-wing populism': 1, 'socialism of the 21st century': 1,
  'social democracy': 2, 'progressivism': 2, 'green politics': 2, 'labourism': 2, 'social liberalism': 2.5,
  'liberalism': 3, 'centrism': 3, 'radical centrism': 3,
  'christian democracy': 4, 'liberal conservatism': 4, 'conservative liberalism': 4, 'economic liberalism': 4, 'islamic democracy': 4, 'conservatism': 4.5,
  'national conservatism': 5, 'social conservatism': 5, 'religious conservatism': 5, 'christian right': 5, 'right-wing populism': 5.5,
  'far-right politics': 6, 'neo-fascism': 6, 'ultranationalism': 6, 'fascism': 6
}
const pos = {}, ideo = {}, color = {}
const qs = [...new Set(Object.values(qid))]
const lbl = 'rdfs:label ?e FILTER(lang(?e) = "en")'
for (let i = 0; i < qs.length; i += 300) {
  const V = `VALUES ?x { ${qs.slice(i, i + 300).map(q => 'wd:' + q).join(' ')} }`
  for (const b of await sparql(`SELECT ?x ?e WHERE { ${V} ?x wdt:P1387 ?p. ?p ${lbl} }`)) { const v = ESCALA[b.e.value.toLowerCase()]; if (v != null) (pos[b.x.value.split('/').pop()] ??= []).push(v) }
  for (const b of await sparql(`SELECT ?x ?e WHERE { ${V} ?x wdt:P1142 ?p. ?p ${lbl} }`)) { const v = IDEO[b.e.value.toLowerCase()]; if (v != null) (ideo[b.x.value.split('/').pop()] ??= []).push(v) }
  for (const b of await sparql(`SELECT ?x ?c WHERE { ${V} ?x wdt:P465 ?c }`)) color[b.x.value.split('/').pop()] ??= '#' + b.c.value.toLowerCase()
}
const media = l => l.reduce((a, b) => a + b, 0) / l.length
// devuelve [lugar en el eje, cómo se sabe]: 'p' posición declarada, 'i' deducida de la ideología, null desconocida
const lugar = q => pos[q] ? [media(pos[q]), 'p'] : ideo[q] ? [media(ideo[q]), 'i'] : [null, null]

// Nombre de la cámara en español (Wikidata) y fecha con meses en español
const nombreEs = {}
const tits = [...new Set(Object.values(sal).map(p => p.camara))]
for (const b of await sparql(`SELECT ?t ?l WHERE { VALUES ?t { ${tits.map(t => JSON.stringify(t) + '@en').join(' ')} } ?a schema:about ?x; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t. ?x rdfs:label ?l FILTER(lang(?l) = 'es') }`)) nombreEs[b.t.value] = b.l.value
const MESES = { January: 'enero', February: 'febrero', March: 'marzo', April: 'abril', May: 'mayo', June: 'junio', July: 'julio', August: 'agosto', September: 'septiembre', October: 'octubre', November: 'noviembre', December: 'diciembre' }
const mes = m => MESES[m] || m
const fechaEs = t => t
  .replace(/\b(\d{1,2}) ([A-Z][a-z]+) and (\d{1,2}) ([A-Z][a-z]+) (\d{4})/g, (x, d, m, d2, m2, y) => MESES[m] && MESES[m2] ? `${d} de ${mes(m)} y ${d2} de ${mes(m2)} de ${y}` : x)
  .replace(/\b([A-Z][a-z]+) (\d{1,2}), (\d{4})/g, (x, m, d, y) => MESES[m] ? `${d} ${m} ${y}` : x)
  .replace(/\b(\d{1,2})(?:[–-](\d{1,2}))? ([A-Z][a-z]+) (\d{4})/g, (x, d, d2, m, y) => MESES[m] ? `${d2 ? d + '–' + d2 : d} de ${mes(m)} de ${y}` : x)
  .replace(/\b([A-Z][a-z]+) (\d{4})\b/g, (x, m, y) => MESES[m] ? `${mes(m)} de ${y}` : x)
  .replace(/\b(\d{1,2})[–-](\d{1,2}) and (\d{1,2})[–-](\d{1,2}) de/g, '$1–$2 y $3–$4 de')
  .replace(/\(partial recognition\)/, '(reconocimiento parcial)').replace(/ and /g, ' y ').replace(/\s*\((?!reconocimiento)[^)]*\)/g, '')
const PALETA = ['#8a8f87', '#a39a7d', '#7d8fa3', '#9a7da3', '#7da39a']
const out = {}
for (const [id, p] of Object.entries(sal)) {
  let g = p.grupos.map((x, k) => ({ ...x, q: qid[x.art], k, l: lugar(qid[x.art])[1] || !x.sus ? lugar(qid[x.art]) : lugar(qid[x.sus]) }))
  // Los de posición desconocida van al centro, en el orden del recuadro de Wikipedia
  g.sort((a, b) => (a.l[0] ?? 3) - (b.l[0] ?? 3) || a.k - b.k)
  const sin = g.filter(x => !x.l[1]).reduce((s, x) => s + x.n, 0), ded = g.filter(x => x.l[1] === 'i').reduce((s, x) => s + x.n, 0)
  out[id] = {
    camara: nombreEs[p.camara] ? nombreEs[p.camara][0].toUpperCase() + nombreEs[p.camara].slice(1) : p.camara, fecha: fechaEs(p.fecha.split(/\||}}|\n/)[0].trim()), fuente: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.camara.replace(/ /g, '_')),
    orden: sin ? `Orden aproximado: no se conoce la posición política de ${sin} de ${p.total} escaños${ded ? `, y la de otros ${ded} se deduce de su ideología` : ''}.` : ded ? `Orden aproximado: la posición de ${ded} de ${p.total} escaños se deduce de su ideología.` : '',
    // 5.º valor: posición en el eje izquierda-derecha (0-6), para la vista de política
    g: g.map((x, i) => { const v = [x.nombre, x.n, x.color || color[x.q] || PALETA[i % PALETA.length], x.q].filter(v => v != null); if (x.l[0] != null) { v[3] = x.q || ''; v[4] = Math.round(x.l[0] * 10) / 10 } return v })
  }
}
fs.writeFileSync('public/data/parlamentos.json', JSON.stringify(out))
console.log(Object.keys(out).length, 'parlamentos; sin poder leer:', fallos.length)
console.log(fallos.join(', '))

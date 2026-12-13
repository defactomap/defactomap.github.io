// Línea temporal: parlamentos de los países que ParlGov no cubre, sacados de las fichas ({{Infobox election}} y
// {{Infobox legislative election}}) de los artículos de elecciones de la Wikipedia en inglés.
// - Lista de elecciones: la categoría «Elections in <país>» y sus subcategorías de elecciones legislativas.
// - Escaños: seats_after{n} o seats{n} de cada partido de la ficha; el total, de seats_for_election. Lo que la ficha
//   no detalla queda como «Otros» (las fichas solo traen los partidos principales).
// - Colores: color{n} de la ficha o {{party color}}; si no hay, gris.
// Se añade a public/data/historia-parlamentos.json sin tocar los países de ParlGov. Uso: node scripts/historia-elecciones.mjs [ISO…]
import fs from 'node:fs'
const H = { 'user-agent': 'map-data-script/0.1' }
const espera = ms => new Promise(ok => setTimeout(ok, ms))
async function api(params, post) {
  for (let k = 1; ; k++) {
    await espera(k === 1 ? 700 : k * 15000)
    try {
      const r = post
        ? await fetch('https://en.wikipedia.org/w/api.php', { method: 'POST', headers: { ...H, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ format: 'json', formatversion: 2, ...params }) })
        : await fetch('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ format: 'json', formatversion: 2, ...params }), { headers: H })
      return JSON.parse(await r.text())
    } catch (e) { if (k > 10) throw e }
  }
}
const unidades = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
// Estados desaparecidos que comparten código con uno actual (piezas de CShapes): se piden por su clave
const EXTINTOS = [{ id: 'DDR', qid: 'Q16957' }, { id: 'RVN', qid: 'Q180573' }, { id: 'YMD', qid: 'Q199841' }]
const salida = JSON.parse(fs.readFileSync('public/data/historia-parlamentos.json'))
// Limpieza de lo sacado de Wikipedia: partidos sin nombre pasan a «Otros» y se quitan las elecciones parciales
// (especiales, parciales o de una parte de la cámara: menos de la mitad de escaños que la mediana del país)
function limpiarWiki(sal) {
  for (const [p, es] of Object.entries(sal)) {
    const w = es.filter(e => e.fuente)
    if (!w.length) continue
    for (const e of w) {
      let otros = 0
      e.g = e.g.filter(([n, s]) => { if (!n || !n.trim()) { otros += s; return false } return true })
      if (otros) { const o = e.g.find(g => g[0] === 'Otros'); if (o) o[1] += otros; else e.g.push(['Otros', otros, '#9a958a', '']) }
    }
    const tot = es.map(e => e.total).filter(Boolean).sort((a, b) => a - b), med = tot[Math.floor(tot.length / 2)]
    sal[p] = es.filter(e => !e.fuente || (e.total >= med / 2 && (e.g.filter(g => g[0] !== 'Otros').length >= 2 || e.g.length === 1)))
    if (!sal[p].length) delete sal[p]
  }
  return sal
}
if (process.argv.includes('--limpiar')) {
  fs.writeFileSync('public/data/historia-parlamentos.json', JSON.stringify(limpiarWiki(salida)))
  console.log('Parlamentos de Wikipedia limpiados')
  process.exit(0)
}
const parlgov = new Set(Object.entries(salida).filter(([, es]) => es.some(e => !e.fuente)).map(([p]) => p))
const pedidos = process.argv.slice(2)
// Con --antes: los países de ParlGov, solo con las elecciones anteriores a la primera de ParlGov
const antes = process.argv.includes('--antes')
// Con --despues: lo mismo, pero con las elecciones posteriores a la última de ParlGov (que no está al día)
const despues = process.argv.includes('--despues')
const lista = [...unidades, ...EXTINTOS].filter(u => !EXTINTOS.includes(u) || pedidos.includes(u.id)).filter(u => pedidos.filter(x => !x.startsWith('--')).length ? pedidos.includes(u.id) : antes || despues ? parlgov.has(u.id) : !parlgov.has(u.id))

// Título del artículo del país en la Wikipedia inglesa
const art = {}
for (let i = 0; i < lista.length; i += 50) {
  let r
  for (let k = 1; ; k++) { try { r = await fetch('https://www.wikidata.org/w/api.php?' + new URLSearchParams({ action: 'wbgetentities', format: 'json', props: 'sitelinks', sitefilter: 'enwiki', ids: lista.slice(i, i + 50).map(u => u.qid).join('|') }), { headers: H }).then(r => r.json()); break } catch (e) { if (k > 8) throw e; await espera(k * 20000) } }
  for (const u of lista.slice(i, i + 50)) art[u.id] = r.entities?.[u.qid]?.sitelinks?.enwiki?.title
}

const LEG = /^(\d{4})(?:[–-]\d{2,4})? .*\b(general|parliamentary|legislative|federal|national assembly|chamber of deputies|house of representatives|congressional|constituent assembly|majlis|duma|national council|people's assembly|house of assembly|national people's congress)\b.*elections?$/i
const NO = /presidential|senate|senatorial|municipal|local|regional|provincial|state |gubernatorial|by-election|primary|referendum|mayoral|council election|european parliament|indirect/i
async function miembros(cat, prof = 0, vistas = new Set()) {
  if (vistas.has(cat) || prof > 2) return []
  vistas.add(cat)
  const out = []
  let cont = {}
  do {
    const r = await api({ action: 'query', list: 'categorymembers', cmtitle: cat, cmlimit: 500, cmtype: 'page|subcat', ...cont })
    for (const m of r.query?.categorymembers || []) {
      if (m.ns === 14 && (prof === 0 ? /election/i.test(m.title) && !NO.test(m.title) : /legislative|parliamentary|general|national assembly|chamber|house/i.test(m.title) && !NO.test(m.title))) out.push(...await miembros(m.title, prof + 1, vistas))
      else if (m.ns === 0 && LEG.test(m.title) && !NO.test(m.title)) out.push(m.title)
    }
    cont = r.continue || null
  } while (cont)
  return out
}

// Divide los parámetros de una plantilla por las barras de primer nivel
function parametros(txt) {
  const p = {}
  let nivel = 0, cur = '', partes = []
  for (let i = 0; i < txt.length; i++) {
    const d = txt.slice(i, i + 2)
    if (d === '{{' || d === '[[') { nivel++; cur += d; i++; continue }
    if (d === '}}' || d === ']]') { nivel--; cur += d; i++; continue }
    if (txt[i] === '|' && nivel === 0) { partes.push(cur); cur = ''; continue }
    cur += txt[i]
  }
  partes.push(cur)
  for (const x of partes.slice(1)) { const j = x.indexOf('='); if (j > 0) p[x.slice(0, j).trim().toLowerCase()] = x.slice(j + 1).trim() }
  return p
}
// Todas las fichas de elección del artículo (las generales suelen llevar la presidencial y las de cada cámara dentro, con module=)
function fichas(wt) {
  wt = wt.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '')
  const out = [], re = /\{\{\s*Infobox (legislative )?election/gi
  let m
  while ((m = re.exec(wt))) {
    let nivel = 0, j = m.index
    for (; j < wt.length; j++) { if (wt.startsWith('{{', j)) { nivel++; j++ } else if (wt.startsWith('}}', j)) { nivel--; j++; if (!nivel) break } }
    out.push(parametros(wt.slice(m.index + 2, j - 1)))
  }
  return out
}
const limpio = s => s.replace(/(\{\{\s*start date)((?:\s*\|\s*[a-z]+\s*=[^|}]*)+)/gi, '$1').replace(/\{\{\s*start date[^|}]*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})[^}]*\}\}/gi, (m, y, mo, d) => `${d} ${MESES[mo - 1]} ${y}`).replace(/\{\{(increase|decrease|steady|nochange|nowrap|small)\s*\|?([^}]*)\}\}/gi, '$2').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?|<[^>]+>/g, '').trim()
const MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const enlace = s => (s.match(/\[\[([^|\]]+)/) || [])[1]?.trim()
const numero = s => { const m = limpio(s || '').replace(/,/g, '').match(/\d+/); return m ? +m[0] : null }

const nuevos = {}
for (const u of lista) {
  if (!art[u.id]) continue
  // Países cuya categoría mezcla elecciones de estados o territorios: lista exacta de artículos
  const FIJOS = { USA: Array.from({ length: 63 }, (_, i) => `${1900 + 2 * i} United States House of Representatives elections`) }
  let cat = FIJOS[u.id] || await miembros('Category:Elections in ' + art[u.id])
  if (!cat.length && !FIJOS[u.id]) cat = await miembros('Category:Elections in the ' + art[u.id])
  const titulos = [...new Set(cat)].filter(t => +t.slice(0, 4) >= 1900 && !(u.id === 'DDR' && /German federal/i.test(t))).sort()
  if (u.id === 'DDR') console.log(titulos.join(' · '))
  const elecciones = []
  for (let i = 0; i < titulos.length; i += 40) {
    const r = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: titulos.slice(i, i + 40).join('|') })
    for (const pg of r.query?.pages || []) {
      const todas = fichas(pg.revisions?.[0]?.slots?.main?.content || '')
      if (!todas.length) continue
      // De las fichas no presidenciales, la de la cámara con más escaños (la baja)
      let mejor = null
      for (const f of todas) {
        if (/presidential|senate|senatorial/i.test((f.type || '') + ' ' + (f.election_name || '') + ' ' + (f.title || ''))) continue
        // Una ficha de otra elección incrustada en el artículo (la federal alemana de diciembre de 1990 dentro de la de la Volkskammer)
        if (/federal/i.test((f.election_name || '') + ' ' + (f.title || '')) && !/federal/i.test(pg.title)) continue
        const g = escanos(f)
        if (!g.length) continue
        const suma = g.reduce((a, x) => a + x.s, 0), total = Math.max(numero(f.seats_for_election) || numero(f.total_seats) || 0, suma)
        // Lista única (Frente Nacional de la RDA): el escaño es de la alianza, no del partido que la encabeza
        if (g.length === 1 && f.alliance1) { g[0].n = limpio(f.alliance1); g[0].art = enlace(f.alliance1) || g[0].n; g[0].c = null; g[0].s = Math.max(g[0].s, numero(f.seats_for_election) || 0) }
        // Si la ficha principal dice cuántos escaños se elegían, manda la ficha con ese total (no otra incrustada más grande)
        const obj = numero(todas[0].seats_for_election), vale = x => !obj || x.total === obj
        if (!mejor || (vale({ total }) && !vale(mejor)) || (vale({ total }) === vale(mejor) && total > mejor.total)) mejor = { f, g, total }
      }
      if (!mejor) continue
      const { g, total } = mejor, f = mejor.f.election_date ? mejor.f : todas[0]
      const fecha = (limpio(f.election_date || '').match(/(\d{4})/) || [])[1] ? fechaISO(limpio(f.election_date), pg.title) : pg.title.slice(0, 4) + '-01-01'
      elecciones.push({ f: process.env.DEPURAR ? f.election_date : undefined, fecha, total, g, fuente: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(pg.title.replace(/ /g, '_')), titulo: pg.title })
    }
  }
  if (elecciones.length) nuevos[u.id] = elecciones
  console.log(u.id, art[u.id], titulos.length, 'artículos,', elecciones.length, 'con escaños')
}
function escanos(f) {
      const g = []
      for (let n = 1; n <= 30; n++) {
        const pa = f['party' + n] ?? f['party_name' + n]
        if (pa == null) continue
        const s = numero(f['seats_after' + n] ?? f['seats' + n])
        if (!s) continue
        const col = (f['color' + n] || f['colour' + n] || '').replace(/^#?/, '#')
        g.push({ n: limpio(f['party_abbreviation' + n] || '') || limpio(pa), art: enlace(pa) || limpio(pa), s, c: /^#[0-9a-f]{6}$/i.test(col) ? col.toUpperCase() : null })
      }
      return g
}
function fechaISO(s, t) {
  const M = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 }
  const m = s.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/) || s.toLowerCase().match(/([a-z]+)\s+(\d{1,2}),?\s+(\d{4})/)
  if (m) { const [d, mes] = isNaN(m[1]) ? [m[2], m[1]] : [m[1], m[2]]; if (M[mes]) return `${m[3]}-${String(M[mes]).padStart(2, '0')}-${String(d).padStart(2, '0')}` }
  const y = s.match(/(\d{4})/)[1]
  return (y || t.slice(0, 4)) + '-01-01'
}

// Colores que faltan: {{party color}} del artículo del partido
const sin = [...new Set(Object.values(nuevos).flat().flatMap(e => e.g).filter(x => !x.c && x.art).map(x => x.art))], colW = {}
for (let i = 0; i < sin.length; i += 15) {
  const parte = sin.slice(i, i + 15)
  const r = await api({ action: 'expandtemplates', prop: 'wikitext', text: parte.map((t, j) => `${j}=={{party color|${t}}}`).join('\n') }, true)
  for (const l of (r.expandtemplates?.wikitext || '').split('\n')) { const m = l.match(/^(\d+)==(?:&#35;|#)([0-9a-f]{6})/i); if (m && !/^(f8f9fa|dcdcdc|ffffff|cccccc)$/i.test(m[2])) colW[parte[m[1]]] = '#' + m[2].toUpperCase() }
}
for (const [p, es0] of Object.entries(nuevos)) {
  if (process.env.DEPURAR) console.log(JSON.stringify(es0.map(e => [e.fecha, e.total, e.f, e.g.map(x => x.n + ' ' + x.s)])))
  const pg = parlgov.has(p) ? salida[p].filter(e => !e.fuente) : [], primera = pg[0]?.fecha || '9999', ultima = pg.at(-1)?.fecha || '0000'
  const es = es0.filter(e => despues ? e.fecha > ultima : e.fecha < primera)
  // En los países de ParlGov se guardan las de Wikipedia del otro lado (antes o después de ParlGov)
  const otras = parlgov.has(p) ? salida[p].filter(e => e.fuente && (despues ? e.fecha < primera : e.fecha > ultima)) : []
  salida[p] = [...otras, ...es.sort((a, b) => a.fecha.localeCompare(b.fecha)).map(e => {
    const suma = e.g.reduce((a, x) => a + x.s, 0)
    const g = e.g.map(x => [x.n, x.s, x.c || colW[x.art] || '#9a958a', x.art || ''])
    if (e.total > suma) g.push(['Otros', e.total - suma, '#9a958a', ''])
    return { fecha: e.fecha, total: e.total, g, fuente: e.fuente }
  }), ...pg].sort((a, b) => a.fecha.localeCompare(b.fecha))
}
fs.writeFileSync('public/data/historia-parlamentos.json', JSON.stringify(limpiarWiki(salida)))
console.log('Wikipedia:', Object.keys(nuevos).length, 'países,', Object.values(nuevos).flat().length, 'elecciones')

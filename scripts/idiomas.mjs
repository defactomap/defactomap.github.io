// Traducciones: genera public/data/idioma-XX.json para cada idioma de la web.
// - Nombres de países, capitales, sistemas políticos, partidos e ideologías: etiquetas de Wikidata en cada idioma.
// - Textos escritos a mano (interfaz, notas, situaciones...): idiomas/XX.json, que se traduce a mano.
// Las claves son siempre el texto en castellano. Lo que falte se apunta en idiomas/pendientes.json.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'
import { APOYO } from '../src/apoyo.js'
import { DISPUTAS, PARLAMENTOS, FRENTES_FECHA } from '../src/reconocimiento.js'
import { NOMBRES_H } from '../src/historia-nombres.js'

const LENG = ['ca', 'en', 'fr', 'de', 'pt', 'it']
const leer = (f, d = {}) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : d
const unidades = leer('public/data/unidades.json').objects.u.geometries.map(g => g.properties)
const paises = leer('public/data/paises.json').paises
const partidos = leer('public/data/partidos.json')
const parl = leer('public/data/parlamentos.json')

// 1. Textos escritos a mano
const textos = new Set()
// Las fechas se traducen solas (idioma.js, fechas)
const FECHA = /^(?:Elecciones (?:de|del) )?(?:(?:\d{1,2} de )?(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) de )?\d{4}$/
const CODIGO = new Set(['rotulo', 'gobiernos', 'toggle', ' open', 'anim', 'number', 'moveend', 'bottom', 'mapa', 'style.load', 'paises', 'facciones', 'grupos', 'partidos', 'string', 'nombre', 'texto', 'nota', 'tiempo', 'historia', 'zona', 'frente', 'round', 'url', 'capital', 'sistema', 'partido', 'cargo', 'tipo', 'sede', 'fuerza', 'apoyos', 'rival', 'situacion', 'meta', 'Feature', 'Point', 'Polygon', 'banderas', 'parlamentos', 'camara', 'fecha', 'orden', 'indicadores', 'vistas', 'leyenda', 'visibility', 'apoyo', 'tono', 'geojson', 'interpolate', 'zoom', 'Noto Sans Bold', '&amp;', '&lt;', '&gt;', '&quot;', 'ficha', 'afterend', 'id', 'salir', 'pista', 'modos', 'res', 'Enter', 'Escape', 'region:', ' selected', 'Español', 'Català', 'English', 'Français', 'Deutsch', 'Português', 'Italiano', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'])
const pon = s => { if (CODIGO.has(s) || /^[([]|^rgba/.test(s) || FECHA.test(s)) return; if (typeof s === 'string' && /\p{L}{2}/u.test(s) && !/^https?:/.test(s)) textos.add(s) }
// Interfaz: cadenas entre comillas simples del código que parecen frases (no clases, colores ni rutas)
for (const f of ['main', 'ficha', 'vistas', 'apoyo', 'idioma'].map(n => `src/${n}.js`)) {
  const c = fs.readFileSync(f, 'utf8').replace(/^\s*(export )?const (APOYO|SIN) = \{[\s\S]*?\n\}/m, '')
  for (const m of c.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
    const s = m[1]
    if (/[#<>=$/\\]|^\.|^[\w-]*$/.test(s) && !/^[A-ZÁÉÍÓÚ][a-záéíóúñ]+$|^[a-záéíóúñ]+$/.test(s)) continue
    if (/^(es|ca|en|fr|de|pt|it|[a-z]{2}-[A-Z]{2}|numeric|short|long|visible|none|pointer|globe|mercator|button|modo|visto|lengua|click|mousemove|mouseout|hashchange|fill|circle|symbol|linear|get|coalesce|literal|in|idle|indicador|bloque|nuclear|separatismos|conflictos|politica|demografia|militar|ficcion|facto|provincias|globo|regiones|unidades|estados|rayas|puntos|frentes|dependencias|novedades|rotulos|elegido|personas|politico|autonomia|armado|interactive|all|Declarada|OTAN|OTSC|OCS|width|height)$/.test(s)) continue
    pon(s.replace(/\\'/g, "'"))
  }
}
// Ficción: solo lo marcado para traducir, tx('…') y plantillas T`…` (cada ${…} pasa a {0}, {1}…)
{
  const c = fs.readFileSync('src/ficcion.js', 'utf8')
  for (const m of c.matchAll(/\btx\('((?:[^'\\\n]|\\.)*)'\)/g)) pon(m[1].replace(/\\'/g, "'"))
  for (let i = c.indexOf('T`'); i >= 0; i = c.indexOf('T`', i + 1)) {
    if (/\w/.test(c[i - 1])) continue
    let k = '', n = 0, j = i + 2
    while (c[j] !== '`') {
      if (c[j] === '$' && c[j + 1] === '{') { let d = 1; j += 2; while (d) { if (c[j] === '{') d++; else if (c[j] === '}') d--; j++ } k += '{' + n++ + '}' }
      else k += c[j++]
    }
    pon(k.trim())
  }
}
for (const m of fs.readFileSync('index.html', 'utf8').matchAll(/data-t="([^"]+)"|(?:placeholder|aria-label)="([^"]+)"/g)) pon(m[1] || m[2])
// Datos hechos a mano
pon(FRENTES_FECHA)
for (const a of Object.values(APOYO)) for (const [k, v] of Object.entries(a)) if (k !== 'url') pon(v)
for (const d of Object.values(DISPUTAS)) { pon(d.nombre); pon(d.texto); pon(d.nota) }
// Capa de facto de cada año (nombre, control y nota de zonas y frentes)
for (const f of Object.values(JSON.parse(fs.readFileSync('public/data/historia-facto.json'))).flat()) { pon(f.properties.nombre); pon(f.properties.control); pon(f.properties.nota) }
// Nombres históricos de la línea temporal (los que coinciden con un país actual ya salen de Wikidata)
{ const actuales = new Set(JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties.nombre))
  for (const v of Object.values(NOMBRES_H)) for (const n of Array.isArray(v) ? v.map(x => x[1]) : [v]) if (!actuales.has(n)) pon(n) }
for (const p of Object.values(PARLAMENTOS)) { pon(p.camara); pon(p.fecha); pon(p.orden); for (const g of p.g) if (!g[3] || /^(Otros|Verdes|Laboristas|Conservadores)| y /.test(g[0])) pon(g[0]) }
for (const p of Object.values(parl)) if (!/^Elecciones: /.test(p.fecha)) pon(p.fecha)
for (const g of Object.values(leer('public/data/grupos.json'))) { pon(g.situacion); for (const x of g.grupos) { for (const k of ['nombre', 'meta', 'fuerza', 'apoyos']) pon(x[k]); for (const l of x.lideres) pon(l.cargo) } }
for (const m of Object.values(leer('public/data/movimientos.json', {}))) { m.motivos.forEach(pon); for (const e of m.entidades) { pon(e.tipo); pon(e.postura); for (const l of e.lideres) pon(l.cargo) } }
for (const f of Object.values(leer('public/data/facciones.json'))) { for (const k of ['tipo', 'sede', 'fuerza', 'apoyos', 'rival']) pon(f[k]); for (const l of f.lideres) pon(l.cargo) }
for (const f of leer('public/data/regiones.json').features) pon(f.properties.nombre)
for (const d of Object.values(leer('public/data/indicadores.json').ind || {})) { pon(d.n); pon(d.u) }
for (const p of Object.values(paises)) for (const e of p.estados || []) pon(e.cargo)
for (const u of unidades) if (!u.qid) pon(u.nombre)
for (const l of Object.values(leer('public/data/novedades.json'))) for (const c of l) if (!/^Ideología: /.test(c.campo)) pon(c.campo)
// Nombres cortos de los rótulos del mapa (geo.mjs)
const corto = fs.readFileSync('scripts/geo.mjs', 'utf8').match(/const CORTO = (\{[^\n]*\})/)
if (corto) for (const v of Object.values(Function('return ' + corto[1])())) pon(v)
// Frases generadas con números o fechas: se traducen por patrón
for (const s of ['Elecciones: {0}', 'Orden aproximado: no se conoce la posición política de {0} de {1} escaños.', 'Orden aproximado: no se conoce la posición política de {0} de {1} escaños, y la de otros {2} se deduce de su ideología.', 'Orden aproximado: la posición de {0} de {1} escaños se deduce de su ideología.', 'Ideología: {0}']) pon(s)

// 2. Etiquetas de Wikidata en todos los idiomas
const LS = ['es', ...LENG, 'mul']
const etiquetas = async qs => {
  const r = {}
  for (let i = 0; i < qs.length; i += 250) for (const b of await sparql(`SELECT ?x ?l WHERE { VALUES ?x { ${qs.slice(i, i + 250).map(q => 'wd:' + q).join(' ')} } ?x rdfs:label ?l FILTER(LANG(?l) IN (${LS.map(l => `"${l}"`).join(',')})) }`))
    (r[b.x.value.split('/').pop()] ??= {})[b.l['xml:lang']] = b.l.value
  return r
}
// Igual que el SERVICE wikibase:label de los otros scripts: es, ca, en, mul
const enEs = l => l.es || l.ca || l.en || l.mul
const conQ = unidades.filter(u => u.qid)
const valores = async P => (await sparql(`SELECT ?x ?v WHERE { VALUES ?p { ${conQ.filter(u => u.sov === u.id).map(u => 'wd:' + u.qid).join(' ')} } ?p wdt:${P} ?v }`)).map(b => b.v.value.split('/').pop())
const ids = Object.keys(partidos)
// En tandas: con cientos de valores de una vez, Wikidata ignora el filtro y devuelve toda la base
const ideo = []
for (let i = 0; i < ids.length; i += 100) for (const P of ['P1387', 'P1142']) for (const x of await sparql(`SELECT ?x ?v WHERE { VALUES ?x { ${ids.slice(i, i + 100).map(q => 'wd:' + q).join(' ')} } ?x wdt:${P} ?v }`)) ideo.push(x.v.value.split('/').pop())
const qs = [...new Set([...conQ.map(u => u.qid), ...await valores('P36'), ...await valores('P122'), ...ideo, ...leer('data-src/ideologias-q.json', []), ...leer('data-src/movimientos-q.json', []),
  ...Object.values(paises).flatMap(p => [p.gobierno, p.estado, ...(p.estados || [])].map(l => l?.partidoId).filter(Boolean)),
  ...Object.values(leer('public/data/gobiernos.json', {})).map(l => l.partidoId).filter(Boolean)])]
const E = await etiquetas(qs)
// Personas (jefaturas y líderes de facto) y cámaras de los parlamentos: su nombre en cada idioma
const facc = leer('public/data/facciones.json')
const gente = [...new Set([...Object.values(paises).flatMap(p => [p.gobierno, p.estado, ...(p.estados || [])].map(l => l?.q)), ...Object.values(facc).flatMap(f => f.lideres.map(l => l.q))].filter(Boolean))]
const EP = await etiquetas(gente)
const camaras = [...new Set(Object.values(parl).map(p => p.camara))]
const qCam = []
for (let i = 0; i < camaras.length; i += 100) for (const b of await sparql(`SELECT DISTINCT ?x WHERE { VALUES ?l { ${camaras.slice(i, i + 100).map(c => JSON.stringify(c) + '@es ' + JSON.stringify(c[0].toLowerCase() + c.slice(1)) + '@es').join(' ')} } ?x rdfs:label ?l }`)) qCam.push(b.x.value.split('/').pop())
const EC = await etiquetas(qCam)
if (Object.keys(E).length < qs.length * 0.8) throw new Error('Wikidata respondió a medias: no se guarda')

const pend = {}
for (const lg of LENG) {
  const mano = leer(`idiomas/${lg}.json`)
  const t = {}, P = {}
  const de = l => l[lg] || l.en || l.mul
  for (const l of Object.values(E)) {
    const es = enEs(l), v = de(l)
    if (!es || !v) continue
    t[es] ??= v
    // Las ideologías se guardan con minúscula inicial (salvo los sustantivos alemanes)
    const min = s => s[0].toLowerCase() + s.slice(1)
    t[min(es)] ??= lg === 'de' ? v : min(v)
  }
  // Cámaras: con mayúscula inicial, como se guardan en parlamentos.json
  for (const l of Object.values(EC)) { const es = enEs(l), v = l[lg]; if (es && v) { const may = x => x[0].toUpperCase() + x.slice(1); t[may(es)] ??= may(v) } }
  const pers = {}
  // Solo si el nombre cambia de verdad: ni tildes sueltas (Pedro Sanchez), ni nombres completos largos, ni otro nombre sin nada en común
  const pal = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[\s-]+/)
  for (const l of Object.values(EP)) {
    const es = enEs(l), v = l[lg]
    if (!es || !v || pal(v).join(' ') === pal(es).join(' ')) continue
    if (pal(v).length > pal(es).length + 1 || !pal(v).some(w => w.length > 2 && pal(es).some(x => x.slice(0, 4) === w.slice(0, 4)))) continue
    pers[es] = v
  }
  // Los nombres cortos traducidos a mano (China, Chipre del Norte...) tienen prioridad sobre el nombre oficial de Wikidata
  for (const u of conQ) { const v = mano[u.nombre] || E[u.qid]?.[lg]; if (v) P[u.id] = v }
  Object.assign(t, mano)
  pend[lg] = [...textos].filter(s => !(s in t))
  fs.writeFileSync(`public/data/idioma-${lg}.json`, JSON.stringify({ t, paises: P, personas: pers }))
  console.log(lg, Object.keys(t).length, 'textos;', Object.keys(P).length, 'países;', pend[lg].length, 'sin traducir')
}
fs.mkdirSync('idiomas', { recursive: true })
fs.writeFileSync('idiomas/pendientes.json', JSON.stringify(pend, null, 1))

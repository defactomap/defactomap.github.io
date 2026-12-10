import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@fontsource/barlow-condensed/500.css'
import '@fontsource/barlow-condensed/600.css'
import './estilo.css'
import { feature, merge, mesh } from 'topojson-client'
import { estilo, imagenes, ruta, ROTULOS } from './estilo-mapa.js'
import { colores } from './colores.js'
import { VISTAS, vista as hacerVista } from './vistas.js'
import { DISPUTAS, dueno, rayada, PARLAMENTOS } from './reconocimiento.js'
import { ficha, fichaRegion, ponerBanderas } from './ficha.js'
import { APOYO } from './apoyo.js'
import { t, cargarIdioma, nombrePais, LENGUAS, lengua, locale } from './idioma.js'

maplibregl.setWorkerUrl(workerUrl)
const $ = i => document.getElementById(i)
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json() })
// En la APK (VITE_DATOS definido) se piden los datos del día a la web publicada; sin conexión, valen los incluidos
const ONLINE = import.meta.env.VITE_DATOS
const alDia = n => ONLINE ? fetch(`${ONLINE}/${n}.json`, { signal: AbortSignal.timeout(5000) }).then(r => { if (!r.ok) throw new Error(n); return r.json() }).catch(() => json(ruta(n))) : json(ruta(n))
const movil = () => matchMedia('(max-width: 760px)').matches
const fc = features => ({ type: 'FeatureCollection', features })

const mapa = new maplibregl.Map({ container: 'mapa', style: estilo, center: [14, 44], zoom: movil() ? 2.6 : 3.6, minZoom: 1, maxZoom: 19, maxPitch: 70, attributionControl: false })
mapa.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left')
mapa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right')
if (import.meta.env.DEV) window.mapa = mapa
mapa.once('idle', () => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
mapa.once('style.load', () => { for (const [k, v] of Object.entries(imagenes)) mapa.addImage(k, v, { pixelRatio: 2 }) })
const listo = new Promise(r => mapa.once('style.load', r))

const [topo, info, regiones, facciones, grupos, partidos] = await Promise.all([json(ruta('unidades')), alDia('paises'), json(ruta('regiones')), alDia('facciones'), alDia('grupos'), alDia('partidos'), listo, cargarIdioma(alDia)])
// Nombre traducido para el rótulo del mapa (la clave sigue en castellano)
for (const f of regiones.features) f.properties.rotulo = t(f.properties.nombre)
const geos = topo.objects.u.geometries, color = colores(topo)
const U = Object.fromEntries(geos.map(g => [g.id, g.properties]))
// Traducción de los datos: los nombres en castellano se conservan en .es, porque sirven de clave
const tr = (o, ks) => { if (o) for (const k of ks) if (typeof o[k] === 'string') o[k] = t(o[k]) }
for (const u of Object.values(U)) { u.es = u.nombre; u.nombre = nombrePais(u.id, u.nombre) }
for (const d of Object.values(DISPUTAS)) tr(d, ['nombre', 'texto'])
for (const a of Object.values(APOYO)) tr(a, Object.keys(a).filter(k => k !== 'url'))
for (const p of Object.values(info.paises)) for (const x of [p, p.gobierno, p.estado, ...(p.estados || [])]) tr(x, ['capital', 'sistema', 'partido', 'cargo'])
for (const f of Object.values(facciones)) { tr(f, ['tipo', 'sede', 'fuerza', 'apoyos', 'rival']); f.lideres.forEach(l => tr(l, ['cargo'])) }
for (const g of Object.values(grupos)) { tr(g, ['situacion']); for (const x of g.grupos) { tr(x, ['nombre', 'meta', 'fuerza', 'apoyos']); x.lideres.forEach(l => tr(l, ['cargo'])) } }
const oscuro = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.52).toString(16).padStart(2, '0')).join('')
const unidades = feature(topo, topo.objects.u)
const porId = Object.fromEntries(unidades.features.map(f => [f.id, f]))
mapa.getSource('unidades').setData(unidades)
mapa.getSource('frentes').setData(fc(Object.entries(DISPUTAS).filter(([, d]) => d.frente).map(([id, d]) => ({
  type: 'Feature', properties: {},
  geometry: mesh(topo, topo.objects.u, (a, b) => a !== b && [a.id, b.id].includes(id) && [a.id, b.id].includes(d.frente))
}))))

// Las dependencias pequeñas llevan rótulo con el país que las administra
mapa.getSource('dependencias').setData(fc(unidades.features.filter(f => f.properties.sov !== f.id && !DISPUTAS[f.id]).map(f => [f, caja(f.id)]).filter(([, c]) => Math.max(c[2] - c[0], c[3] - c[1]) < 3).map(([f, c]) => ({
  type: 'Feature', properties: { id: f.id, t: `${f.properties.nombre} (${U[f.properties.sov].nombre})`, color: color[f.properties.sov] },
  geometry: { type: 'Point', coordinates: [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2] }
}))))

const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
// Los movimientos políticos también tienen ficha, con su apoyo popular
for (const { properties: r } of regiones.features) if (APOYO[r.nombre]) grupos[r.nombre] ??= { situacion: '', grupos: [] }
// Regiones con ficha propia, por su clave en la dirección (R_kivu-m23)
const claveR = n => 'R_' + llano(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const R = Object.fromEntries(regiones.features.map(f => f.properties).filter(r => grupos[r.nombre]).map(r => [claveR(r.nombre), r]))

// Novedades: datos que han cambiado en la última semana y que aún no se han mirado
const novedades = await alDia('novedades').catch(() => ({}))
ponerBanderas(await alDia('banderas').catch(() => ({})))
// Parlamentos leídos de Wikipedia; los hechos a mano (reconocimiento.js) tienen prioridad
for (const [k, v] of Object.entries(await alDia('parlamentos').catch(() => ({})))) PARLAMENTOS[k] ??= v
for (const p of Object.values(PARLAMENTOS)) { tr(p, ['camara', 'fecha', 'orden']); for (const g of p.g) g[0] = t(g[0]) }
const semana = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
const visto = JSON.parse(localStorage.getItem('visto') || '{}')
const recientes = id => (novedades[id] || []).filter(c => c.fecha >= semana)
const pendiente = id => recientes(id).some(c => c.fecha > (visto[id] || ''))
const rotulos = await json(ruta(ROTULOS))
// Vistas temáticas (barra superior): cambian los colores del mapa y muestran una leyenda
const indicadores = await alDia('indicadores').catch(() => ({}))
for (const d of Object.values(indicadores.ind || {})) tr(d, ['n'])
const armados = new Set(regiones.features.filter(f => f.properties.tipo === 'armado').map(f => f.properties.pais))
let modo = localStorage.getItem('modo') || 'facto', indicador = null, tema = null
$('vistas').innerHTML = VISTAS.map(([k, ic, n]) => `<button data-vista-m="${k}" aria-pressed="${k === modo}" title="${t(n)}"><span aria-hidden="true">${ic}</span>${t(n)}</button>`).join('')
function ponerModo(m) {
  modo = m; localStorage.setItem('modo', m)
  tema = hacerVista(m, indicadores, { info, partidos, armados }, indicador)
  indicador = tema?.indicador || indicador
  for (const b of $('vistas').children) b.setAttribute('aria-pressed', b.dataset.vistaM === m)
  $('leyenda').hidden = !tema && m !== 'ficcion'
  $('leyenda').innerHTML = m === 'ficcion' ? `<b>${t('Política ficción')}</b><p class="sub">${t('En diseño: aquí podrás crear escenarios y «qué pasaría si» sin tocar el mapa real.')}</p>` : tema?.leyenda || ''
  mapa.setLayoutProperty('regiones', 'visibility', m === 'separatismos' ? 'none' : 'visible')
  if (pintado) { pintar(elegido); pintarRegiones() }
}
$('vistas').onclick = e => { const b = e.target.closest('button'); if (b) ponerModo(b.dataset.vistaM) }
$('leyenda').onchange = e => { if (e.target.id === 'indicador') { indicador = e.target.value; ponerModo(modo) } }
mapa.addLayer({ id: 'apoyo', type: 'fill', source: 'regiones', paint: { 'fill-color': ['coalesce', ['get', 'tono'], 'rgba(0,0,0,0)'], 'fill-opacity': 0.88 } }, 'regiones')
const puntoDe = id => {
  const ls = rotulos.features.filter(f => f.properties.id === id)
  if (ls.length) return ls[ls.length >> 1].geometry.coordinates
  const c = R[id]?.caja || (porId[id] && caja(id))
  return c && [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]
}
const marcarNovedades = () => mapa.getSource('novedades').setData(fc(Object.keys(novedades).filter(pendiente).map(id => [id, puntoDe(id)]).filter(([, p]) => p).map(([id, p]) => ({ type: 'Feature', properties: { id }, geometry: { type: 'Point', coordinates: p } }))))
mapa.addSource('novedades', { type: 'geojson', data: fc([]) })
mapa.addLayer({ id: 'novedades', type: 'circle', source: 'novedades', paint: { 'circle-color': '#e0452f', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 7, 6, 11], 'circle-stroke-color': '#ece5cf', 'circle-stroke-width': 1.5, 'circle-translate': [0, -18] } })
mapa.addLayer({ id: 'novedades-t', type: 'symbol', source: 'novedades', layout: { 'text-field': '!', 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 11, 6, 16], 'text-allow-overlap': true, 'icon-allow-overlap': true }, paint: { 'text-color': '#ffffff', 'text-translate': [0, -18] } })
marcarNovedades()
const nNov = Object.keys(novedades).filter(pendiente).length
const fmt = f => new Date(f + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' })
const bloqueNovedades = id => {
  const cs = recientes(id)
  if (!cs.length) return ''
  return `<section class="novedades"><h3>! ${t('Novedades')}</h3>${cs.slice().reverse().map(c => `<p><b>${esc(t(c.campo))}</b> <small>${fmt(c.fecha)}</small><br>${c.antes != null ? `<s>${esc(t(c.antes))}</s> → ` : ''}${esc(t(c.ahora ?? 'Ya no aparece'))}</p>`).join('')}</section>`
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const verNovedades = id => {
  const b = bloqueNovedades(id)
  if (b) $('ficha').querySelector('.cab')?.insertAdjacentHTML('afterend', b)
  if (pendiente(id)) { visto[id] = recientes(id).at(-1).fecha; localStorage.setItem('visto', JSON.stringify(visto)); marcarNovedades() }
}

$('fecha').textContent = t('Cargos y cifras: {0}. Frentes: aproximados, sin fecha', new Date(info.fecha + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })) + (nNov ? ' · ' + t('{0} con novedades (!)', nNov) : '')

// elegido: el país desde cuyo punto de vista se pinta el mundo (nulo: de facto). abierto: el país de la ficha abierta
let elegido = null, abierto = null, actual = null, pintado = false
const capas = { conflictos: true, provincias: true, globo: false }

// Redibuja el mundo: de facto (v nulo) o según lo que reconoce el país v
function pintar(v) {
  const grupos = new Map()
  for (const g of geos) {
    const d = dueno(g.properties, v)
    if (grupos.has(d)) grupos.get(d).push(g)
    else grupos.set(d, [g])
  }
  mapa.getSource('estados').setData(fc([...grupos].map(([id, gs]) => ({
    type: 'Feature', properties: { id, color: tema ? tema.tono(id, U[id]) : color[id], borde: oscuro(tema ? tema.tono(id, U[id]) : color[id]) },
    geometry: gs.length > 1 ? merge(topo, gs) : porId[gs[0].id].geometry
  }))))
  mapa.getSource('rayas').setData(fc(geos.filter(g => rayada(g.properties, v)).map(g => porId[g.id])))
  mapa.getSource('puntos').setData({
    type: 'Feature', properties: {},
    geometry: mesh(topo, topo.objects.u, (a, b) => a !== b && dueno(a.properties, v) === dueno(b.properties, v) && dueno(a.properties) !== dueno(b.properties))
  })
  const ocultos = Object.keys(DISPUTAS).filter(id => dueno(U[id], v) !== id)
  mapa.setFilter('rotulos', ['!', ['in', ['get', 'id'], ['literal', ocultos]]])
  mapa.setFilter('elegido', ['==', ['get', 'id'], v || ''])
  pintado = true
}
function pintarRegiones() {
  if (tema?.region) return mapa.getSource('regiones').setData(fc(regiones.features.filter(f => tema.region(f.properties.nombre)).map(f => ({ ...f, properties: { ...f.properties, tono: tema.region(f.properties.nombre) } }))))
  const r = regiones.features.filter(f => abierto ? f.properties.pais === abierto : f.properties.tipo === 'armado')
  mapa.getSource('regiones').setData(fc(capas.conflictos || modo === 'conflictos' ? r : []))
}
// Encaja la pieza más grande, para no abrir el plano por islas lejanas
function caja(id) {
  const g = porId[id].geometry, ps = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  const area = c => (c[2] - c[0]) * (c[3] - c[1])
  return ps.map(p => {
    const x = p[0].map(c => c[0]), y = p[0].map(c => c[1])
    return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]
  }).sort((a, b) => area(b) - area(a))[0]
}
function volar(c, maxZoom) {
  mapa.fitBounds([[c[0], c[1]], [c[2], c[3]]], {
    padding: movil() ? { top: 110, bottom: innerHeight * 0.48, left: 24, right: 24 } : { top: 100, bottom: 80, left: Math.min(440, innerWidth * 0.5), right: 70 },
    maxZoom, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1400
  })
}

// Abrir un país no cambia el mapa; su punto de vista se activa con el interruptor de la ficha (v)
function elegir(id, v) {
  const reg = R[id], nuevo = id !== actual
  actual = id
  abierto = reg ? reg.pais : id && info.paises[id] ? id : null
  const vista = v && info.paises[v] ? v : null
  if (vista !== elegido || !pintado) { elegido = vista; pintar(vista) }
  mapa.setFilter('elegido', ['==', ['get', 'id'], abierto || elegido || ''])
  pintarRegiones()
  $('vista-txt').textContent = vista ? t('El mundo según {0}', U[vista].nombre) : t('Mundo de facto')
  $('salir').hidden = !vista
  $('ficha').hidden = !id
  document.body.classList.toggle('con-ficha', !!id)
  if (!id) return
  const arriba = nuevo ? 0 : $('ficha').scrollTop
  if (reg) {
    $('ficha').innerHTML = fichaRegion(reg, grupos[reg.nombre], U)
    verNovedades(id)
    $('ficha').scrollTop = arriba
    if (nuevo) volar(reg.caja, 8)
    return
  }
  $('ficha').innerHTML = ficha(id, { U, info, regiones, facciones, partidos, vista })
  verNovedades(id)
  $('ficha').scrollTop = arriba
  if (nuevo) volar(caja(id), 7)
}
// La selección vive en la dirección (#ESP, o #ESP~ESP con su punto de vista): así funciona el botón Atrás, también en Android
const ir = (id, v = elegido) => { const h = (id || '') + (v ? '~' + v : ''); if (location.hash.slice(1) !== h) location.hash = h; else elegir(id, v) }
const deHash = () => { const [h, v] = decodeURIComponent(location.hash.slice(1)).split('~'); return [U[h] || R[h] ? h : null, v] }
addEventListener('hashchange', () => elegir(...deHash()))

// En la vista de separatismos las regiones se pintan en la capa «apoyo» (la de contornos está oculta)
const region = e => { const r = mapa.queryRenderedFeatures(e.point, { layers: [modo === 'separatismos' ? 'apoyo' : 'regiones'] })[0]?.properties; return r && grupos[r.nombre] ? r : null }
const bajo = e => {
  const d = mapa.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['dependencias'] })[0]
  return d ? U[d.properties.id] : mapa.queryRenderedFeatures(e.point, { layers: ['unidades'] })[0]?.properties
}
mapa.on('click', e => { const nv = mapa.queryRenderedFeatures([[e.point.x - 10, e.point.y - 10], [e.point.x + 10, e.point.y + 10]], { layers: ['novedades'] })[0]; if (nv) return ir(nv.properties.id); const r = region(e); if (r) return ir(claveR(r.nombre)); const u = bajo(e); if (u) ir(u.id) })
if (matchMedia('(hover: hover)').matches) {
  mapa.on('mousemove', e => {
    const u = bajo(e), p = $('pista')
    mapa.getCanvas().style.cursor = u ? 'pointer' : ''
    p.hidden = !u
    if (!u) return
    const r = region(e)
    const d = DISPUTAS[u.id], w = d && dueno(u, elegido)
    p.textContent = r ? t('{0}, en {1}', t(r.nombre), U[r.pais].nombre) : d ? d.nombre + (w !== u.id ? ', ' + t(elegido ? 'parte de {0}' : 'bajo control de {0}', U[w].nombre) : '') : u.nombre + (u.sov !== u.id ? ', ' + t('territorio de {0}', U[u.sov].nombre) : '')
    p.style.transform = `translate(${Math.min(e.point.x + 14, innerWidth - 240)}px, ${e.point.y + 16}px)`
  })
  mapa.on('mouseout', () => { $('pista').hidden = true })
}
$('salir').onclick = () => ir(actual, null)
$('ficha').onclick = e => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.vista) ir(actual, elegido === b.dataset.vista ? null : b.dataset.vista)
  else if (b.dataset.cerrar != null) ir(null)
  else if (b.dataset.region && grupos[b.dataset.region]) ir(claveR(b.dataset.region))
  else if (b.dataset.region) volar(regiones.features.find(f => f.properties.nombre === b.dataset.region).properties.caja, 8)
  else if (b.dataset.ver) volar(caja(b.dataset.ver), 7.5)
  else if (b.dataset.ir) ir(b.dataset.ir, b.dataset.v != null ? b.dataset.ir : elegido)
}
const ver = (ids, on) => ids.forEach(c => mapa.setLayoutProperty(c, 'visibility', on ? 'visible' : 'none'))
$('modos').onclick = e => {
  const b = e.target.closest('button')
  if (!b) return
  const m = b.dataset.m, on = capas[m] = !capas[m]
  b.setAttribute('aria-pressed', on)
  if (m === 'conflictos') { pintarRegiones(); ver(['frentes', 'frentes-b'], on) }
  if (m === 'provincias') ver(['provincias', 'osm-prov'], on)
  if (m === 'globo') { mapa.setProjection({ type: on ? 'globe' : 'mercator' }); if (on && mapa.getZoom() > 3) mapa.easeTo({ zoom: 2.2, pitch: 0, duration: 1200 }) }
}

const lista = Object.values(U).filter(u => info.paises[u.id] || DISPUTAS[u.id] || u.sov !== u.id).map(u => [llano(DISPUTAS[u.id]?.nombre || u.nombre), u.id, DISPUTAS[u.id]?.nombre || u.nombre]).concat(Object.entries(R).map(([k, r]) => [llano(t(r.nombre) + ' ' + r.nombre + ' ' + grupos[r.nombre].grupos.map(g => g.nombre).join(' ')), k, t(r.nombre)])).sort((a, b) => a[0].localeCompare(b[0]))
$('q').oninput = () => {
  const t = llano($('q').value.trim())
  const r = t ? lista.filter(([n]) => n.includes(t)).sort((a, b) => b[0].startsWith(t) - a[0].startsWith(t)).slice(0, 7) : []
  $('res').hidden = !t
  $('res').innerHTML = r.map(([, id, n]) => `<li><button data-id="${id}">${n}</button></li>`).join('') || `<li class="nada">${t('Ningún país con ese nombre')}</li>`
}
const cerrarBusca = () => { $('q').value = ''; $('res').hidden = true; $('q').blur() }
$('res').onclick = e => { const b = e.target.closest('button'); if (b) { cerrarBusca(); ir(b.dataset.id) } }
$('q').onkeydown = e => {
  const b = $('res').querySelector('button')
  if (e.key === 'Enter' && b) { cerrarBusca(); ir(b.dataset.id) }
  if (e.key === 'Escape') cerrarBusca()
}
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t)
for (const e of document.querySelectorAll('[data-t-attr]')) for (const a of e.dataset.tAttr.split(' ')) e.setAttribute(a, t(e.getAttribute(a)))
$('lengua').innerHTML = LENGUAS.map(([k, n]) => `<option value="${k}"${k === lengua ? ' selected' : ''}>${k.toUpperCase()} · ${n}</option>`).join('')
$('lengua').onchange = e => { localStorage.setItem('lengua', e.target.value); location.reload() }
ponerModo(modo)
elegir(...deHash())

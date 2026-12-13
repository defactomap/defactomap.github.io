import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@fontsource/barlow-condensed/500.css'
import '@fontsource/barlow-condensed/600.css'
import './estilo.css'
import { feature, merge, mesh } from 'topojson-client'
import { estilo, imagenes, ruta, ROTULOS } from './estilo-mapa.js'
import { colores } from './colores.js'
import { VISTAS, vista as hacerVista, leyendaFacto } from './vistas.js'
import { fichaProgreso } from './progreso.js'
import { DISPUTAS, dueno, rayada, PARLAMENTOS, FRENTES_FECHA, disputa, ponerAnoDisputas } from './reconocimiento.js'
import { metropoli, sinFrontera } from './historia-colonias.js'
import { fichaHist, nombreHist, PRIMER_ANO, ULTIMO_CSHAPES } from './historia.js'
import { ficha, fichaRegion, ponerBanderas, ponerMovimientos, ponerGobiernos } from './ficha.js'
import { APOYO, resumenApoyo } from './apoyo.js'
import { banderaIndep } from './banderas-indep.js'
import { t, cargarIdioma, nombrePais, nombrePersona, LENGUAS, lengua, locale } from './idioma.js'
import { ponerConflictos } from './conflictos.js'
import { colorear, fichaPueblo } from './pueblos.js'
import { F, ponerContexto, duenoF, bloqueFiccion, actuar, fichaNueva, reintegrar, leyendaFiccion, colorNuevo, reiniciar } from './ficcion.js'

maplibregl.setWorkerUrl(workerUrl)
const $ = i => document.getElementById(i)
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json() })
// En la APK (VITE_DATOS definido) se piden los datos del día a la web publicada; sin conexión, valen los incluidos
const ONLINE = import.meta.env.VITE_DATOS
const alDia = n => ONLINE ? fetch(`${ONLINE}/${n}.json`, { signal: AbortSignal.timeout(5000) }).then(r => { if (!r.ok) throw new Error(n); return r.json() }).catch(() => json(ruta(n))) : json(ruta(n))
const movil = () => matchMedia('(max-width: 760px)').matches
const fc = features => ({ type: 'FeatureCollection', features })

const mapa = new maplibregl.Map({ container: 'mapa', style: estilo, center: [14, 44], zoom: movil() ? 2.6 : 3.6, minZoom: 1, maxZoom: 19, maxPitch: 70, attributionControl: false })
if (import.meta.env.DEV) window.__mapa = mapa // para las pruebas automáticas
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
// Los nombres de persona, con la forma de cada idioma (Felipe VI de España → Felip VI d'Espanya)
const persona = l => { if (l?.nombre) l.nombre = nombrePersona(l.nombre) }
for (const p of Object.values(info.paises)) for (const x of [p, p.gobierno, p.estado, ...(p.estados || [])]) { tr(x, ['capital', 'sistema', 'partido', 'cargo']); if (x !== p) persona(x) }
for (const f of Object.values(facciones)) { tr(f, ['tipo', 'sede', 'fuerza', 'apoyos', 'rival']); f.lideres.forEach(l => { tr(l, ['cargo']); persona(l) }) }
for (const g of Object.values(grupos)) { tr(g, ['situacion']); for (const x of g.grupos) { tr(x, ['nombre', 'meta', 'fuerza', 'apoyos']); x.lideres.forEach(l => tr(l, ['cargo'])) } }
const oscuro = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.52).toString(16).padStart(2, '0')).join('')
const unidades = feature(topo, topo.objects.u)
const porId = Object.fromEntries(unidades.features.map(f => [f.id, f]))
mapa.getSource('unidades').setData(unidades)
const frentes = fic => fc(Object.entries(DISPUTAS).filter(([id, d]) => d.frente && disputa(id) && (!fic || duenoF(U[id]) !== duenoF(U[d.frente]))).map(([id, d]) => ({
  type: 'Feature', properties: {},
  geometry: mesh(topo, topo.objects.u, (a, b) => a !== b && [a.id, b.id].includes(id) && [a.id, b.id].includes(d.frente))
})))
mapa.getSource('frentes').setData(frentes(false))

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
// Pueblos y naciones culturales (vista «Pueblos»): se abren como P_nombre
const pueblos = await json(ruta('pueblos')).catch(() => ({ type: 'FeatureCollection', features: [] }))
colorear(pueblos.features)
const claveP = n => 'P_' + llano(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const P = Object.fromEntries(pueblos.features.map(f => [claveP(f.properties.nombre), f.properties]))
mapa.getSource('pueblos').setData(pueblos)
const pueblo = e => modo === 'pueblos' ? mapa.queryRenderedFeatures(e.point, { layers: ['pueblos'] })[0]?.properties : null

// Novedades: datos que han cambiado en la última semana y que aún no se han mirado
const novedades = await alDia('novedades').catch(() => ({}))
const banderasJson = await alDia('banderas').catch(() => ({}))
ponerBanderas(banderasJson)
ponerMovimientos(await alDia('movimientos').catch(() => ({})))
const gobiernos = await alDia('gobiernos').catch(() => ({}))
ponerGobiernos(gobiernos, partidos)
// Las subregiones con gobierno propio también tienen ficha (en la vista de política)
for (const r of regiones.features.map(f => f.properties)) if (gobiernos[r.nombre]) R[claveR(r.nombre)] ??= r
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
ponerConflictos(await alDia('conflictos').catch(() => ({ conflictos: {}, tropas: {} })))
ponerContexto({ U, ind: indicadores.paises ? indicadores : { paises: {} }, regiones: regiones.features.map(f => f.properties) })
for (const d of Object.values(indicadores.ind || {})) tr(d, ['n'])
const armados = new Set(regiones.features.filter(f => f.properties.tipo === 'armado').map(f => f.properties.pais))
// «separatismos» era el nombre anterior de la vista de secesionismos
let modo = (localStorage.getItem('modo') || 'facto').replace('separatismos', 'secesionismos'), indicador = null, tema = null
$('vistas').innerHTML = VISTAS.map(([k, ic, n]) => `<button data-vista-m="${k}" aria-pressed="${k === modo}" title="${t(n)}"><span aria-hidden="true">${ic}</span><b>${t(n)}</b></button>`).join('') + `<button data-progreso title="${t('Progreso')}"><span aria-hidden="true">📊</span><b>${t('Progreso')}</b></button>`
function ponerModo(m) {
  modo = m; localStorage.setItem('modo', m)
  tema = hacerVista(m, indicadores, { info, partidos, armados }, indicador)
  indicador = tema?.indicador || indicador
  for (const b of $('vistas').children) b.setAttribute('aria-pressed', b.dataset.vistaM === m)
  const v = VISTAS.find(x => x[0] === m)
  if (v) $('vistas-btn').innerHTML = `<span aria-hidden="true">${v[1]}</span><b>${v[2]}</b><i aria-hidden="true">▾</i>`
  $('leyenda').hidden = !tema && m !== 'ficcion' && m !== 'facto'
  // De facto: plegada en el móvil hasta que se abra; luego se recuerda
  const abierta = (localStorage.getItem('leyenda-facto') ?? (movil() ? '0' : '1')) === '1'
  $('leyenda').innerHTML = m === 'ficcion' ? leyendaFiccion() : m === 'facto' ? leyendaFacto(FRENTES_FECHA, abierta) : tema?.leyenda || ''
  for (const c of ['ficcion', 'ficcion-l', 'ficcion-t']) mapa.setLayoutProperty(c, 'visibility', m === 'ficcion' ? 'visible' : 'none')
  mapa.setLayoutProperty('regiones', 'visibility', m === 'secesionismos' || m === 'pueblos' ? 'none' : 'visible')
  for (const c of ['pueblos', 'pueblos-l', 'pueblos-t']) mapa.setLayoutProperty(c, 'visibility', m === 'pueblos' ? 'visible' : 'none')
  mapa.setLayoutProperty('rotulos', 'visibility', m === 'pueblos' ? 'none' : 'visible')
  $('tiempo').hidden = !CON_TIEMPO.includes(m)
  ponerTxtAno()
  if (historico() && m === 'demografia' && !datosH) json(ruta('historia-datos')).catch(() => ({})).then(d => { datosH = d; if (modo === m) pintar(elegido) })
  if (pintado) { pintar(elegido); pintarRegiones() }
  // La ficha abierta cambia con la vista (en conflictos muestra guerras, bandos y tropas)
  ponerBanderasSec(m === 'secesionismos')
  if (pintado && actual) elegir(actual, elegido)
}
// En móvil las vistas son un menú desplegable dentro de la barra
const menuVistas = abierto => { $('barra').classList.toggle('vistas-abiertas', abierto); $('vistas-btn').setAttribute('aria-expanded', abierto) }
$('vistas-btn').onclick = () => menuVistas(!$('barra').classList.contains('vistas-abiertas'))
$('vistas').onclick = e => { const b = e.target.closest('button'); if (!b) return; menuVistas(false); if (b.dataset.progreso != null) return abrirProgreso(); ponerModo(b.dataset.vistaM) }
// Pestaña «Progreso»: no cambia el mapa, abre el resumen en la ficha
async function abrirProgreso() {
  const p = await json(ruta('progreso')).catch(() => null)
  if (!p) return
  $('ficha').innerHTML = fichaProgreso(p)
  $('ficha').hidden = false; document.body.classList.add('con-ficha'); $('ficha').scrollTop = 0
}
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menu-vistas')) menuVistas(false) })
const ponerLeyendaFiccion = () => { if (modo === 'ficcion') $('leyenda').innerHTML = leyendaFiccion() }
$('leyenda').onclick = e => {
  if (!e.target.closest('[data-reiniciar]') || !confirm(t('¿Borrar la partida y volver al mundo real?'))) return
  reiniciar(); pintar(elegido); pintarRegiones(); ponerLeyendaFiccion(); if (actual) elegir(actual, elegido)
}
$('leyenda').addEventListener('toggle', e => { if (e.target.classList?.contains('ley-facto')) localStorage.setItem('leyenda-facto', e.target.open ? '1' : '0') }, true)
$('leyenda').onchange = e => { if (e.target.id === 'indicador') { indicador = e.target.value; ponerModo(modo) } }
mapa.addSource('ficcion', { type: 'geojson', data: fc([]) })
mapa.addLayer({ id: 'ficcion', type: 'fill', source: 'ficcion', layout: { visibility: 'none' }, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.9 } }, 'regiones')
mapa.addLayer({ id: 'ficcion-l', type: 'line', source: 'ficcion', layout: { visibility: 'none' }, paint: { 'line-color': '#101314', 'line-width': 1.6 } }, 'regiones')
mapa.addLayer({ id: 'ficcion-t', type: 'symbol', source: 'ficcion', layout: { visibility: 'none', 'text-field': ['upcase', ['get', 'rotulo']], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-max-width': 7, 'text-letter-spacing': 0.08 }, paint: { 'text-color': '#121516', 'text-halo-color': 'rgba(255,255,255,0.45)', 'text-halo-width': 1 } })
// Animación de los cambios de la partida: lo que cambia de manos parpadea con su nuevo color y el mapa va hasta allí
// Línea temporal: rótulos de los países del año elegido
mapa.addSource('historia-t', { type: 'geojson', data: fc([]) })
mapa.addLayer({ id: 'historia-t', type: 'symbol', source: 'historia-t', maxzoom: 9, layout: { visibility: 'none', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 10, 6, 15], 'text-max-width': 8, 'text-padding': 1 }, paint: { 'text-color': '#121516', 'text-halo-color': 'rgba(255,255,255,0.4)', 'text-halo-width': 1 } })
mapa.addSource('anim', { type: 'geojson', data: fc([]) })
mapa.addLayer({ id: 'anim-f', type: 'fill', source: 'anim', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0 } })
mapa.addLayer({ id: 'anim-l', type: 'line', source: 'anim', paint: { 'line-color': '#fff4c8', 'line-width': 0, 'line-blur': 2 } })
const fotoFiccion = () => ({ d: Object.fromEntries(geos.map(g => [g.id, duenoF(g.properties)])), n: new Set(Object.keys(F.nuevos)) })
const cajaGeo = g => { let c = [180, 90, -180, -90]; const r = a => typeof a[0] === 'number' ? (c = [Math.min(c[0], a[0]), Math.min(c[1], a[1]), Math.max(c[2], a[0]), Math.max(c[3], a[1])]) : a.forEach(r); r(g.coordinates); return c }
let animando = 0
function animarCambios(antes) {
  const ahora = fotoFiccion()
  const fs = [
    ...geos.filter(g => ahora.d[g.id] !== antes.d[g.id]).map(g => ({ type: 'Feature', properties: { color: color[ahora.d[g.id]] || colorNuevo(g.id) }, geometry: porId[g.id].geometry })),
    ...regiones.features.filter(f => ahora.n.has(f.properties.nombre) !== antes.n.has(f.properties.nombre)).map(f => {
      const n = F.nuevos[f.properties.nombre]
      return { type: 'Feature', properties: { color: n ? (n.une ? color[n.une] : colorNuevo(f.properties.nombre)) : color[f.properties.pais] }, geometry: f.geometry }
    }),
  ]
  if (!fs.length) return
  mapa.getSource('anim').setData(fc(fs))
  const c = fs.map(f => cajaGeo(f.geometry)).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])
  // Zona libre del mapa: sin la ficha (a la izquierda en escritorio, abajo en el móvil)
  const lienzo = mapa.getCanvas().getBoundingClientRect(), f = $('ficha').getBoundingClientRect(), ficha = !$('ficha').hidden && f.width > 0
  const pad = { top: 90, right: 60, bottom: 60, left: 60 }
  if (ficha && f.left < lienzo.width / 3 && f.width < lienzo.width * 0.7) pad.left = f.right - lienzo.left + 30
  else if (ficha) pad.bottom = lienzo.bottom - f.top + 30
  const p1 = mapa.project([c[0], c[3]]), p2 = mapa.project([c[2], c[1]])
  const visible = p1.x >= pad.left - 30 && p1.y >= pad.top - 40 && p2.x <= lienzo.width - 20 && p2.y <= lienzo.height - pad.bottom + 30
  const id = ++animando
  const empezar = () => {
    const t0 = performance.now(), dur = 3200
    const paso = now => {
      if (id !== animando) return
      const x = Math.min(1, (now - t0) / dur), pulso = (1 - Math.cos(x * Math.PI * 6)) / 2, fin = x < 0.8 ? 1 : 1 - (x - 0.8) / 0.2
      mapa.setPaintProperty('anim-f', 'fill-opacity', 0.25 + 0.7 * pulso * fin)
      mapa.setPaintProperty('anim-l', 'line-width', (1 + 5 * pulso) * fin)
      if (x < 1) requestAnimationFrame(paso)
      else { mapa.setPaintProperty('anim-f', 'fill-opacity', 0); mapa.getSource('anim').setData(fc([])) }
    }
    requestAnimationFrame(paso)
  }
  if (visible) empezar()
  else { mapa.once('moveend', empezar); mapa.fitBounds([[c[0], c[1]], [c[2], c[3]]], { padding: pad, maxZoom: 6, duration: 1100 }) }
}
mapa.addLayer({ id: 'apoyo', type: 'fill', source: 'regiones', paint: { 'fill-color': ['coalesce', ['get', 'tono'], 'rgba(0,0,0,0)'], 'fill-opacity': 0.88 } }, 'regiones')
const puntoDe = id => {
  const ls = rotulos.features.filter(f => f.properties.id === id)
  if (ls.length) return ls[ls.length >> 1].geometry.coordinates
  const c = R[id]?.caja || (porId[id] && caja(id))
  return c && [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]
}
// Vista de secesionismo: la bandera independentista (o la propia, si el movimiento usa la oficial) sobre cada territorio
const centro = g => {
  const ps = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  const anillo = ps.map(p => p[0]).sort((a, b) => b.length - a.length)[0]
  return [anillo.reduce((s, c) => s + c[0], 0) / anillo.length, anillo.reduce((s, c) => s + c[1], 0) / anillo.length]
}
let banderasSec = null
function ponerBanderasSec(on) {
  if (!banderasSec) {
    banderasSec = []
    const pon = (nombre, punto, url, ir) => {
      if (!url || !punto) return
      const el = document.createElement('button')
      el.className = 'bandera-sec'; el.title = t(nombre); el.innerHTML = `<img src="${url}?width=60" alt="">`
      el.onclick = e => { e.stopPropagation(); ir() }
      banderasSec.push(new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -10] }).setLngLat(punto))
    }
    for (const f of regiones.features) if (APOYO[f.properties.nombre]) pon(f.properties.nombre, centro(f.geometry), banderaIndep(f.properties.nombre) || banderasJson['region:' + f.properties.nombre]?.[0], () => grupos[f.properties.nombre] && ir(claveR(f.properties.nombre)))
    for (const u of Object.values(U)) if (u.sov !== u.id && APOYO[u.es]) pon(u.es, puntoDe(u.id), banderaIndep(u.es) || banderasJson[u.id]?.[0], () => ir(u.id))
  }
  for (const m of banderasSec) on ? m.addTo(mapa) : m.remove()
}
const marcarNovedades = () => mapa.getSource('novedades').setData(fc(Object.keys(novedades).filter(pendiente).map(id => [id, puntoDe(id)]).filter(([, p]) => p).map(([id, p]) => ({ type: 'Feature', properties: { id }, geometry: { type: 'Point', coordinates: p } }))))
mapa.addSource('novedades', { type: 'geojson', data: fc([]) })
mapa.addLayer({ id: 'novedades', type: 'circle', source: 'novedades', paint: { 'circle-color': '#e0452f', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 7, 6, 11], 'circle-stroke-color': '#ece5cf', 'circle-stroke-width': 1.5, 'circle-translate': [0, -18] } })
mapa.addLayer({ id: 'novedades-t', type: 'symbol', source: 'novedades', layout: { 'text-field': '!', 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 11, 6, 16], 'text-allow-overlap': true, 'icon-allow-overlap': true }, paint: { 'text-color': '#ffffff', 'text-translate': [0, -18] } })
marcarNovedades()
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
  if (pendiente(id)) { visto[id] = recientes(id).at(-1).fecha; localStorage.setItem('visto', JSON.stringify(visto)); marcarNovedades(); cabecera() }
}
// Cabecera: fecha de los datos y cuántos territorios tienen novedades sin mirar; el botón las marca todas como vistas
function cabecera() {
  const n = Object.keys(novedades).filter(pendiente).length
  $('fecha').title = $('fecha').textContent = t('Cargos y cifras: {0}. Frentes: aproximados, a {1}', new Date(info.fecha + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }), t(FRENTES_FECHA)) + (n ? ' · ' + t('{0} con novedades (!)', n) : '')
  $('nov-ok').hidden = !n
  $('nov-ok').title = $('nov-ok').ariaLabel = t('Marcar las {0} novedades como vistas', n)
  $('nov-ok').querySelector('b').textContent = n
}
$('nov-ok').onclick = () => {
  for (const id of Object.keys(novedades).filter(pendiente)) visto[id] = recientes(id).at(-1).fecha
  localStorage.setItem('visto', JSON.stringify(visto)); marcarNovedades(); cabecera()
}

// Línea temporal: año elegido en la vista de facto (nulo: hoy)
const HOY = +new Date().toISOString().slice(0, 4)
let ano = null, hist = null, lideresH = null, factoH = null, datosH = null, conflictosH = null, parlH = null, partidosH = null
// Pestañas con línea temporal: De facto (fronteras y zonas), Conflictos (UCDP) y Demografía (población de Wikidata)
const CON_TIEMPO = ['facto', 'conflictos', 'demografia']
const historico = () => CON_TIEMPO.includes(modo) && ano !== null && ano < HOY
// Color de un país en un año pasado según la pestaña (null: el de siempre)
function tonoHist(id) {
  if (modo === 'conflictos') {
    const l = (conflictosH?.[ano] || []).filter(c => c.loc?.includes(id))
    return !l.length ? '#d9d4c7' : l.some(c => c.int === 2) ? '#8e1b1b' : '#e0873a'
  }
  if (modo === 'demografia') {
    let v = null
    for (let a = ano; a > ano - 10 && v == null; a--) v = datosH?.[id]?.pob?.[a]
    if (v == null) return '#d9d4c7'
    const ESCALA = [[1e6, '#f3e6c8'], [5e6, '#e9c98f'], [2e7, '#dba15c'], [5e7, '#c4743a'], [1e8, '#9c4f2a'], [3e8, '#6e3220'], [Infinity, '#431c14']]
    return ESCALA.find(([lim]) => v < lim)[1]
  }
  return null
}
function leyendaHist() {
  if (modo === 'conflictos') return `<b>${t('Conflictos armados en {0}', ano)}</b><p><i style="background:#8e1b1b"></i>${t('Guerra (1.000 muertos o más en el año)')}</p><p><i style="background:#e0873a"></i>${t('Conflicto menor (de 25 a 999 muertos)')}</p><p><i style="background:#d9d4c7"></i>${t('Sin conflicto armado registrado')}</p><p class="sub">${t('Fuente: UCDP/PRIO (Universidad de Uppsala), desde 1946.')}</p>`
  if (modo === 'demografia') return `<b>${t('Población en {0}', ano)}</b>${[['#f3e6c8', '< 1 M'], ['#e9c98f', '1–5 M'], ['#dba15c', '5–20 M'], ['#c4743a', '20–50 M'], ['#9c4f2a', '50–100 M'], ['#6e3220', '100–300 M'], ['#431c14', '> 300 M'], ['#d9d4c7', t('Sin datos')]].map(([c, x]) => `<p><i style="background:${c}"></i>${x}</p>`).join('')}<p class="sub">${t('Fuente: Wikidata y Banco Mundial (dato del año o el más cercano anterior).')}</p>`
  return null
}
$('t-ano').min = PRIMER_ANO; $('t-ano').max = HOY; $('t-ano').value = HOY
function ponerTxtAno() {
  $('t-txt').textContent = historico() ? ano : t('Hoy')
  $('t-txt').classList.toggle('largo', $('t-txt').textContent.length > 5)
  $('t-hoy').hidden = !historico()
  $('vista-txt').textContent = historico() ? t('El mundo en {0}', ano) : elegido ? t('El mundo según {0}', U[elegido].nombre) : t('Mundo de facto')
}
async function ponerAno(a) {
  a = Math.max(PRIMER_ANO, Math.min(HOY, a))
  ano = a >= HOY ? null : a
  $('t-ano').value = a
  if (ano !== null && elegido) elegido = null
  ponerTxtAno()
  $('ficha').hidden = true; document.body.classList.remove('con-ficha')
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  const mi = ++turnoAno
  // Se descargan una sola vez aunque lleguen muchos años mientras cargan
  if (ano !== null) [[factoH, conflictosH], datosH] = await Promise.all([cargaH ??= Promise.all([json(ruta('historia-facto')).catch(() => ({})), json(ruta('historia-conflictos')).catch(() => ({}))]), datosH || (modo === 'demografia' ? cargaDatosH ??= json(ruta('historia-datos')).catch(() => ({})) : null)])
  // Al arrastrar llegan muchos años seguidos: solo se pinta el último, como mucho una vez por fotograma
  if (mi !== turnoAno || pintaAno) return
  pintaAno = true
  requestAnimationFrame(() => { pintaAno = false; pintar(elegido); pintarRegiones() })
}
let turnoAno = 0, pintaAno = false, cargaH = null, cargaDatosH = null, cargaMapaH = null
$('t-ano').oninput = e => ponerAno(+e.target.value)
$('t-menos').onclick = () => ponerAno((ano ?? HOY) - 1)
$('t-mas').onclick = () => ponerAno((ano ?? HOY) + 1)
$('t-hoy').onclick = () => ponerAno(HOY)
// Pieza bajo el puntero: histórica hasta 2019, actual desde 2020
const bajoHist = e => {
  if (ano > ULTIMO_CSHAPES) { const u = bajo(e); return u && { id: u.sov === u.id || DISPUTAS[u.id] ? u.id : u.sov, nombre: u.nombre } }
  const x = mapa.queryRenderedFeatures(e.point, { layers: ['estados'] })[0]
  const p = x && hist?.[x.properties.h]?.properties
  return p && { id: p.id, nombre: nombreHist(p, ano * 10000 + 701, U), cshapes: p }
}
async function abrirHist(e) {
  const x = bajoHist(e)
  if (!x) return
  ;[lideresH, datosH, parlH, partidosH] = await Promise.all([lideresH || json(ruta('historia-lideres')).catch(() => ({})), datosH || json(ruta('historia-datos')).catch(() => ({})), parlH || json(ruta('historia-parlamentos')).catch(() => ({})), partidosH || json(ruta('historia-partidos')).catch(() => ({}))])
  // Zonas y frentes de ese año (historia-facto.json) bajo el puntero
  const zonas = mapa.queryRenderedFeatures(e.point, { layers: ['rayas'] }).map(f => f.properties).filter(p => p.tipo === 'zona')
  const f = ano * 10000 + 701, mt = x.cshapes && metropoli(x.cshapes.n, f), pm = mt && hist?.find(h => h.properties.id === mt && h.properties.ini <= f && h.properties.fin >= f)
  $('ficha').innerHTML = fichaHist({ ...x, ano, metropoli: mt ? (pm ? nombreHist(pm.properties, f, U) : U[mt]?.nombre || mt) : null, lideres: lideresH, zonas, datos: datosH, conflictos: conflictosH?.[ano], parlamentos: parlH, partidos: partidosH, U })
  $('ficha').hidden = false; document.body.classList.add('con-ficha'); $('ficha').scrollTop = 0
}

cabecera()

// elegido: el país desde cuyo punto de vista se pinta el mundo (nulo: de facto). abierto: el país de la ficha abierta
let elegido = null, abierto = null, actual = null, pintado = false, resultado = null
const capas = { conflictos: true, provincias: true, globo: false }

// Redibuja el mundo: de facto (v nulo) o según lo que reconoce el país v
function pintar(v) {
  const h = historico(), capaH = h ? factoH?.[ano] || [] : []
  ponerAnoDisputas(h ? ano : null, capaH.map(f => f.properties.reemplaza).filter(Boolean))
  for (const c of ['historia-t']) mapa.setLayoutProperty(c, 'visibility', h && ano <= ULTIMO_CSHAPES ? 'visible' : 'none')
  for (const c of ['novedades', 'novedades-t', 'dependencias', 'dependencias-t']) mapa.setLayoutProperty(c, 'visibility', h ? 'none' : 'visible')
  const lh = h && leyendaHist()
  if (lh) { $('leyenda').hidden = false; $('leyenda').innerHTML = lh } else if (!h && CON_TIEMPO.includes(modo) && modo !== 'facto') $('leyenda').innerHTML = tema?.leyenda || ''
  if (h && ano <= ULTIMO_CSHAPES) return pintarHistoria()
  if (modo !== 'pueblos') mapa.setLayoutProperty('rotulos', 'visibility', 'visible')
  const fic = modo === 'ficcion', duenoV = (u, w) => fic ? duenoF(u) : dueno(u, w)
  const grupos = new Map()
  for (const g of geos) {
    const d = duenoV(g.properties, v)
    if (grupos.has(d)) grupos.get(d).push(g)
    else grupos.set(d, [g])
  }
  mapa.getSource('estados').setData(fc([...grupos].map(([id, gs]) => ({
    type: 'Feature', properties: { id, color: (h && tonoHist(id)) || (tema ? tema.tono(id, U[id]) : color[id]), borde: oscuro((h && tonoHist(id)) || (tema ? tema.tono(id, U[id]) : color[id])) },
    geometry: gs.length > 1 ? merge(topo, gs) : porId[gs[0].id].geometry
  }))))
  const zonasH = capaH.filter(f => f.properties.tipo === 'zona'), frentesH = capaH.filter(f => f.properties.tipo === 'frente')
  mapa.getSource('frentes').setData(fc([...frentes(fic).features, ...frentesH]))
  mapa.getSource('rayas').setData(fc([...zonasH, ...geos.filter(g => rayada(g.properties, v) && !(fic && (F.dueno[g.id] || F.renuncia[g.id] || (DISPUTAS[g.id] && U[DISPUTAS[g.id].de] && duenoF(U[DISPUTAS[g.id].de]) === duenoF(g.properties))))).map(g => porId[g.id])]))
  mapa.getSource('puntos').setData({
    type: 'Feature', properties: {},
    geometry: mesh(topo, topo.objects.u, (a, b) => a !== b && duenoV(a.properties, v) === duenoV(b.properties, v) && (fic ? a.properties.sov !== b.properties.sov && !DISPUTAS[a.id] && !DISPUTAS[b.id] : dueno(a.properties) !== dueno(b.properties) || (!v && (disputa(a.id) || disputa(b.id)) && !DISPUTAS[a.id]?.amplio && !DISPUTAS[b.id]?.amplio)))
  })
  const ocultos = (fic ? Object.keys(DISPUTAS).concat(Object.keys(F.dueno)) : Object.keys(DISPUTAS)).filter(id => duenoV(U[id], v) !== id)
  // Estados nacidos en la partida: se pintan encima, con su nombre
  mapa.getSource('ficcion').setData(fc(fic ? regiones.features.filter(f => F.nuevos[f.properties.nombre]).map(f => {
    const n = F.nuevos[f.properties.nombre], c = n.une ? color[n.une] : colorNuevo(f.properties.nombre)
    return { ...f, properties: { nombre: f.properties.nombre, rotulo: t(f.properties.nombre), color: c, borde: c } }
  }) : []))
  mapa.setFilter('rotulos', ['!', ['in', ['get', 'id'], ['literal', ocultos]]])
  mapa.setFilter('elegido', ['==', ['get', 'id'], v || ''])
  pintado = true
}
// Línea temporal (hasta 2019): las fronteras de CShapes vigentes el 1 de julio del año elegido
async function pintarHistoria() {
  hist ??= await (cargaMapaH ??= json(ruta('historia')).then(tp => feature(tp, tp.objects.h).features))
  if (!historico() || ano > ULTIMO_CSHAPES) return
  const f = ano * 10000 + 701, vivas = hist.filter(x => x.properties.ini <= f && x.properties.fin >= f)
  // Las colonias y protectorados se pintan del color de su metrópoli (historia-colonias.js)
  mapa.getSource('estados').setData(fc(vivas.map(x => { const c = sinFrontera(x.properties) ? '#cfc8b8' : tonoHist(x.properties.id) || color[metropoli(x.properties.n, f) || x.properties.id] || '#8f8a7c'; return { type: 'Feature', properties: { id: x.properties.id, h: x.id, color: c, borde: oscuro(c) }, geometry: x.geometry } })))
  const capaH = factoH?.[ano] || []
  mapa.getSource('rayas').setData(fc(capaH.filter(x => x.properties.tipo === 'zona')))
  mapa.getSource('frentes').setData(fc(capaH.filter(x => x.properties.tipo === 'frente')))
  for (const s of ['ficcion', 'regiones']) mapa.getSource(s).setData(fc([]))
  mapa.getSource('puntos').setData(fc([]))
  mapa.getSource('historia-t').setData(fc(vivas.filter(x => !sinFrontera(x.properties)).map(x => ({ type: 'Feature', properties: { n: nombreHist(x.properties, f, U) }, geometry: { type: 'Point', coordinates: x.properties.r } }))))
  mapa.setLayoutProperty('rotulos', 'visibility', 'none')
  mapa.setFilter('elegido', ['==', ['get', 'id'], ''])
  pintado = true
}
function pintarRegiones() {
  if (historico() && ano <= ULTIMO_CSHAPES) return mapa.getSource('regiones').setData(fc([]))
  if (tema?.region) return mapa.getSource('regiones').setData(fc(regiones.features.filter(f => tema.region(f.properties.nombre)).map(f => ({ ...f, properties: { ...f.properties, tono: tema.region(f.properties.nombre) } }))))
  // Las regiones que ya son un territorio de facto propio (Rakáin) no se pintan encima en el mapa general
  const propias = new Set(Object.values(DISPUTAS).map(d => d.region).filter(Boolean))
  const r = regiones.features.filter(f => abierto ? f.properties.pais === abierto : f.properties.tipo === 'armado' && !propias.has(f.properties.nombre)).filter(f => modo !== 'ficcion' || !(F.nuevos[f.properties.nombre] || F.sofocadas[f.properties.nombre]))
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
  const reg = R[id], pue = P[id], nuevo = id !== actual
  actual = id
  abierto = reg ? reg.pais : id && info.paises[id] ? id : null
  const vista = v && info.paises[v] ? v : null
  if (vista !== elegido || !pintado) { elegido = vista; pintar(vista) }
  mapa.setFilter('elegido', ['==', ['get', 'id'], abierto || elegido || ''])
  pintarRegiones()
  $('vista-txt').textContent = historico() ? t('El mundo en {0}', ano) : vista ? t('El mundo según {0}', U[vista].nombre) : t('Mundo de facto')
  $('salir').hidden = !vista
  $('ficha').hidden = !id
  document.body.classList.toggle('con-ficha', !!id)
  if (!id) return
  const arriba = nuevo ? 0 : $('ficha').scrollTop
  if (pue) {
    $('ficha').innerHTML = fichaPueblo(pue, U, '<button class="x" data-cerrar aria-label="Cerrar ficha">✕</button>', t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]))
    if (nuevo) volar(typeof pue.caja === 'string' ? JSON.parse(pue.caja) : pue.caja, 7)
    return
  }
  if (reg && modo === 'ficcion' && F.nuevos[reg.nombre]) {
    $('ficha').innerHTML = fichaNueva(reg.nombre, null, '<button class="x" data-cerrar aria-label="Cerrar ficha">✕</button>')
    if (nuevo) volar(reg.caja, 7)
    return
  }
  if (reg) {
    $('ficha').innerHTML = fichaRegion(reg, grupos[reg.nombre] || { grupos: [] }, U, modo)
    if (modo === 'ficcion') $('ficha').querySelector('.cab')?.insertAdjacentHTML('afterend', bloqueFiccion(reg.pais, resultado, reg.nombre))
    verNovedades(id)
    $('ficha').scrollTop = arriba
    if (nuevo) volar(reg.caja, 8)
    return
  }
  $('ficha').innerHTML = ficha(id, { U, info, regiones, facciones, partidos, vista, modo })
  if (modo === 'ficcion') {
    // Un territorio dependiente se decide desde su metrópoli; uno independizado en la partida, por sí mismo
    const quien = info.paises[id] || F.dueno[id] === id ? id : U[id].sov, solo = quien === id ? null : id
    if (F.dueno[id] === id) $('ficha').querySelector('.cab p')?.replaceChildren('Independiente en la ficción')
    const ancla = $('ficha').querySelector('.interruptor') || $('ficha').querySelector('.cab')
    ancla?.insertAdjacentHTML('afterend', bloqueFiccion(quien, resultado, solo))
  }
  resultado = null
  verNovedades(id)
  $('ficha').scrollTop = arriba
  if (nuevo) volar(caja(id), 7)
}
// La selección vive en la dirección (#ESP, o #ESP~ESP con su punto de vista): así funciona el botón Atrás, también en Android
const ir = (id, v = elegido) => { const h = (id || '') + (v ? '~' + v : ''); if (location.hash.slice(1) !== h) location.hash = h; else elegir(id, v) }
const deHash = () => { const [h, v] = decodeURIComponent(location.hash.slice(1)).split('~'); return [U[h] || R[h] || P[h] ? h : null, v] }
addEventListener('hashchange', () => elegir(...deHash()))

// En la vista de secesionismos las regiones se pintan en la capa «apoyo» y la de «regiones» está oculta
const region = e => { const r = mapa.queryRenderedFeatures(e.point, { layers: [modo === 'secesionismos' ? 'apoyo' : 'regiones'] })[0]?.properties; return r && (grupos[r.nombre] || (modo === 'politica' && gobiernos[r.nombre])) ? r : null }
const bajo = e => {
  const d = mapa.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['dependencias'] })[0]
  return d ? U[d.properties.id] : mapa.queryRenderedFeatures(e.point, { layers: ['unidades'] })[0]?.properties
}
mapa.on('click', e => { if (historico()) return abrirHist(e); const pb = pueblo(e); if (pb) return ir(claveP(pb.nombre)); const nv = mapa.queryRenderedFeatures([[e.point.x - 10, e.point.y - 10], [e.point.x + 10, e.point.y + 10]], { layers: ['novedades'] })[0]; if (nv) return ir(nv.properties.id); if (modo === 'ficcion') { const n = mapa.queryRenderedFeatures(e.point, { layers: ['ficcion'] })[0]; if (n && R[claveR(n.properties.nombre)]) return ir(claveR(n.properties.nombre)) } const r = region(e); if (r) return ir(claveR(r.nombre)); const u = bajo(e); if (u) ir(modo === 'ficcion' && F.dueno[u.id] && F.dueno[u.id] !== u.id ? F.dueno[u.id] : u.id) })
if (matchMedia('(hover: hover)').matches) {
  mapa.on('mousemove', e => {
    if (historico()) { const x = bajoHist(e), p = $('pista'); mapa.getCanvas().style.cursor = x ? 'pointer' : ''; p.hidden = !x; if (x) { p.textContent = x.nombre; p.style.transform = `translate(${Math.min(e.point.x + 14, innerWidth - 240)}px, ${e.point.y + 16}px)` } return }
    const pb = pueblo(e)
    if (pb) { const p = $('pista'); p.hidden = false; mapa.getCanvas().style.cursor = 'pointer'; p.textContent = pb.nombre; p.style.transform = `translate(${Math.min(e.point.x + 14, innerWidth - 240)}px, ${e.point.y + 16}px)`; return }
    const u = bajo(e), p = $('pista')
    mapa.getCanvas().style.cursor = u ? 'pointer' : ''
    p.hidden = !u
    if (!u) return
    const r = region(e)
    const d = DISPUTAS[u.id], w = d && dueno(u, elegido)
    const ap = modo === 'secesionismos' && (resumenApoyo(r?.nombre) || resumenApoyo(u.es ?? u.nombre))
    const fn = modo === 'ficcion' && mapa.queryRenderedFeatures(e.point, { layers: ['ficcion'] })[0]?.properties.nombre
    if (fn) { p.textContent = t('{0} (nuevo Estado en la ficción)', t(fn)); p.style.transform = `translate(${Math.min(e.point.x + 14, innerWidth - 240)}px, ${e.point.y + 16}px)`; return }
    if (modo === 'ficcion' && F.dueno[u.id]) { p.textContent = F.dueno[u.id] === u.id ? t('{0} (independiente en la ficción)', u.nombre) : t('{0}, ahora de {1}', u.nombre, U[F.dueno[u.id]].nombre); p.style.transform = `translate(${Math.min(e.point.x + 14, innerWidth - 240)}px, ${e.point.y + 16}px)`; return }
    p.textContent = ap ? `${r?.nombre || u.nombre}: ${ap}` : r ? `${r.nombre}, en ${U[r.pais].nombre}` : d ? d.nombre + (w !== u.id ? `, ${elegido ? 'parte de' : 'bajo control de'} ${U[w].nombre}` : '') : u.nombre + (u.sov !== u.id ? `, territorio de ${U[u.sov].nombre}` : '')
    p.style.transform = `translate(${Math.min(e.point.x + 14, innerWidth - 240)}px, ${e.point.y + 16}px)`
  })
  mapa.on('mouseout', () => { $('pista').hidden = true })
}
$('salir').onclick = () => ir(actual, null)
$('ficha').onclick = e => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.accion) {
    const quien = R[actual] ? R[actual].pais : info.paises[actual] || F.dueno[actual] === actual ? actual : U[actual].sov
    const antes = fotoFiccion()
    resultado = actuar(quien, b.dataset.accion, b.dataset.op)
    pintar(elegido); pintarRegiones(); ponerLeyendaFiccion()
    const arriba = $('ficha').scrollTop
    elegir(actual, elegido)
    $('ficha').scrollTop = arriba
    $('ficha').querySelector('.resultado')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    setTimeout(() => animarCambios(antes), 60)
    return
  }
  if (b.dataset.reintegrar) { const antes = fotoFiccion(); reintegrar(b.dataset.reintegrar); animarCambios(antes); pintar(elegido); pintarRegiones(); ponerLeyendaFiccion(); return ir(F.nuevos[b.dataset.reintegrar]?.de || R[actual]?.pais) }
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
// En móvil el buscador se despliega sobre la barra al pulsar la lupa
const buscando = on => { $('barra').classList.toggle('buscando', on); $('lupa').setAttribute('aria-expanded', on) }
$('lupa').onclick = () => { buscando(true); $('q').focus() }
$('q').onblur = () => setTimeout(() => { if (!$('q').value) buscando(false) }, 150)
const cerrarBusca = () => { $('q').value = ''; $('res').hidden = true; $('q').blur(); buscando(false) }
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

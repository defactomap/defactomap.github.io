import { lengua } from './idioma.js'
export const ROTULOS = lengua === 'es' ? 'rotulos' : 'rotulos-' + lengua
export const ruta = n => new URL(`data/${n}.json`, document.baseURI).href
const vacio = { type: 'FeatureCollection', features: [] }
const z = (...p) => ['interpolate', ['linear'], ['zoom'], ...p]
const DEM = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: 'Relieve: Terrain Tiles (AWS)' }
const nombre = ['coalesce', ['get', 'name:' + lengua], ['get', 'name:latin'], ['get', 'name']]
const rango = ['coalesce', ['get', 'rank'], 20]

// Los rótulos crecen con el mapa, como pintados sobre el terreno
const tam = ['interpolate', ['exponential', 2], ['zoom']], op = ['interpolate', ['linear'], ['zoom']]
for (let i = 0; i <= 12; i++) {
  const s = ['*', ['get', 's'], 2 ** i]
  tam.push(i, ['min', 240, s])
  op.push(i, ['case', ['<', s, 7], 0, ['>', s, 150], 0, ['>', s, 80], 0.35, 0.88])
}
const osm = (id, type, capa, mas) => ({ id, type, source: 'osm', 'source-layer': capa, ...mas })

export const estilo = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    dem: DEM,
    dem3d: { ...DEM },
    osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    unidades: { type: 'geojson', data: vacio },
    estados: { type: 'geojson', data: vacio, attribution: 'Fronteras: Natural Earth' },
    rayas: { type: 'geojson', data: vacio },
    puntos: { type: 'geojson', data: vacio },
    dependencias: { type: 'geojson', data: vacio },
    frentes: { type: 'geojson', data: vacio },
    provincias: { type: 'geojson', data: ruta('provincias') },
    regiones: { type: 'geojson', data: vacio },
    pueblos: { type: 'geojson', data: vacio },
    rotulos: { type: 'geojson', data: ruta(ROTULOS) },
    'rotulos-pueblos': { type: 'geojson', data: ruta('rotulos-pueblos') }
  },
  sky: { 'sky-color': '#16242c', 'horizon-color': '#49626a', 'fog-color': '#2c434c', 'atmosphere-blend': z(0, 0.7, 5, 0) },
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': '#2a4a57' } },
    { id: 'altura', type: 'color-relief', source: 'dem', paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], -8000, '#122733', -4500, '#1b3845', -2000, '#244855', -200, '#356270', -5, '#42727d', 2, '#84815f', 1500, '#9c8f6c', 4000, '#d5cdbb'] } },
    { id: 'unidades', type: 'fill', source: 'unidades', paint: { 'fill-opacity': 0 } },
    { id: 'estados', type: 'fill', source: 'estados', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': z(2, 0.86, 6, 0.72, 8, 0.32, 10, 0.12, 14, 0.07), 'fill-antialias': false } },
    // De cerca, el borde del color se difumina: las fronteras de la fuente no coinciden al metro con las de OpenStreetMap
    { id: 'difuminado', type: 'line', source: 'estados', minzoom: 6, layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(6, 6, 9, 40, 13, 90), 'line-blur': z(6, 6, 9, 40, 13, 90), 'line-offset': z(6, 3, 9, 20, 13, 45), 'line-opacity': z(6, 0, 7.5, 0.45, 13, 0.35) } },
    { id: 'rayas', type: 'fill', source: 'rayas', paint: { 'fill-pattern': 'raya', 'fill-opacity': z(8, 0.75, 12, 0.25) } },
    { id: 'regiones', type: 'fill', source: 'regiones', paint: { 'fill-pattern': ['match', ['get', 'tipo'], 'armado', 'r-armado', 'autonomia', 'r-autonomia', 'r-politico'], 'fill-opacity': z(8, 0.85, 12, 0.25) } },
    { id: 'sombra', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': z(2, 0.55, 8, 0.42, 13, 0.25), 'hillshade-shadow-color': '#1a1c18', 'hillshade-highlight-color': '#fff6dc', 'hillshade-accent-color': '#3a3a2c', 'hillshade-illumination-direction': 315 } },
    { id: 'provincias', type: 'line', source: 'provincias', minzoom: 3, paint: { 'line-color': '#14181a', 'line-width': z(3, 0.35, 7, 1), 'line-opacity': z(3, 0.12, 4.5, 0.4, 8, 0.5, 9, 0) } },
    { id: 'halo', type: 'line', source: 'estados', layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'borde'], 'line-width': z(2, 2, 5, 9, 8, 18), 'line-offset': z(2, 1, 5, 4.5, 8, 9), 'line-blur': z(2, 1, 5, 6, 8, 13), 'line-opacity': z(7, 0.75, 9.5, 0) } },
    { id: 'elegido', type: 'line', source: 'estados', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffe9a6', 'line-width': z(2, 3, 5, 8, 8, 14), 'line-offset': z(2, 1.5, 5, 4, 8, 7), 'line-blur': z(2, 1, 5, 5, 8, 9), 'line-opacity': z(8, 0.95, 10, 0) } },
    { id: 'frontera', type: 'line', source: 'estados', layout: { 'line-join': 'round' }, paint: { 'line-color': '#101314', 'line-width': z(1, 0.4, 4, 1.1, 7, 2), 'line-opacity': z(7.5, 0.95, 9, 0) } },
    { id: 'regiones-l', type: 'line', source: 'regiones', paint: { 'line-color': ['match', ['get', 'tipo'], 'armado', '#e0452f', 'autonomia', '#f0b840', '#f4efe0'], 'line-width': z(3, 0.8, 7, 2.2), 'line-opacity': z(8, 0.95, 12, 0.3) } },
    // Vista «Pueblos»: zonas de pueblos y naciones culturales (ocultas en las demás vistas)
    { id: 'pueblos', type: 'fill', source: 'pueblos', layout: { visibility: 'none', 'fill-sort-key': ['case', ['has', 'minoria'], 1, 0] }, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': z(2, 0.82, 8, 0.5, 12, 0.18) } },
    { id: 'pueblos-l', type: 'line', source: 'pueblos', filter: ['!', ['has', 'minoria']], layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#f4efe0', 'line-width': z(2, 0.6, 7, 2), 'line-opacity': 0.8 } },
    osm('agua', 'fill', 'water', { minzoom: 6, paint: { 'fill-color': '#3c6b78', 'fill-opacity': z(6, 0, 8, 1) } }),
    osm('rios', 'line', 'waterway', { minzoom: 5, filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'line-color': '#3c6b78', 'line-width': z(5, 0.5, 10, 1.6, 15, 4), 'line-opacity': z(5, 0, 7, 0.85) } }),
    osm('edificios', 'fill', 'building', { minzoom: 13, paint: { 'fill-color': '#4a4a40', 'fill-opacity': z(13, 0, 15, 0.55) } }),
    osm('calles', 'line', 'transportation', { minzoom: 11, filter: ['match', ['get', 'class'], ['secondary', 'tertiary', 'minor', 'service'], true, false], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#e6dcc0', 'line-width': z(11, 0.3, 14, 1.4, 18, 10), 'line-opacity': z(11, 0.2, 13, 0.7) } }),
    osm('carreteras', 'line', 'transportation', { minzoom: 7, filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#f2dfa8', 'line-width': z(7, 0.5, 11, 1.8, 14, 3.5, 18, 16), 'line-opacity': z(7, 0.2, 9, 0.75) } }),
    osm('osm-prov', 'line', 'boundary', { minzoom: 8, filter: ['all', ['>=', ['get', 'admin_level'], 3], ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': '#14181a', 'line-width': 1.2, 'line-opacity': z(8, 0, 9, 0.55) } }),
    osm('osm-front', 'line', 'boundary', { minzoom: 7.5, filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], layout: { 'line-join': 'round' }, paint: { 'line-color': ['case', ['==', ['get', 'disputed'], 1], '#e0452f', '#101314'], 'line-width': z(8, 2, 14, 5), 'line-opacity': z(7.5, 0, 9, 0.95) } }),
    { id: 'puntos', type: 'line', source: 'puntos', paint: { 'line-color': '#f4efe0', 'line-width': z(2, 0.8, 6, 2), 'line-dasharray': [2, 2] } },
    { id: 'frentes-b', type: 'line', source: 'frentes', layout: { 'line-join': 'round' }, paint: { 'line-color': '#2a0c08', 'line-width': z(2, 2, 6, 8, 10, 11), 'line-opacity': 0.85 } },
    { id: 'frentes', type: 'line', source: 'frentes', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f0503a', 'line-width': z(2, 1.1, 6, 4.5, 10, 6), 'line-dasharray': [1.6, 0.5] } },
    { id: 'rotulos', type: 'symbol', source: 'rotulos', maxzoom: 9, layout: { 'text-field': ['get', 'c'], 'text-font': ['Noto Sans Bold'], 'text-size': tam, 'text-rotate': ['get', 'r'], 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'map', 'text-allow-overlap': true, 'text-ignore-placement': true, 'text-padding': 0 }, paint: { 'text-color': '#121516', 'text-opacity': op, 'text-halo-color': 'rgba(255,250,230,0.28)', 'text-halo-width': 1 } },
    osm('ciudades', 'symbol', 'place', { minzoom: 4.2, filter: ['all', ['match', ['get', 'class'], ['city', 'town', 'village', 'suburb'], true, false], ['step', ['zoom'], ['==', ['get', 'capital'], 2], 5.5, ['<=', rango, 6], 7, ['<=', rango, 10], 9, ['<=', rango, 14], 11, true]], layout: { 'icon-image': ['case', ['==', ['get', 'capital'], 2], 'capital', 'ciudad'], 'icon-size': z(4, 0.7, 9, 1), 'text-field': nombre, 'text-font': ['Noto Sans Regular'], 'text-size': z(4, 10.5, 9, 13, 14, 16), 'text-anchor': 'left', 'text-offset': [0.7, 0], 'symbol-sort-key': rango, 'text-optional': true }, paint: { 'text-color': '#fffaf0', 'text-halo-color': 'rgba(12,16,17,0.85)', 'text-halo-width': 1.4 } }),
    { id: 'dependencias', type: 'circle', source: 'dependencias', minzoom: 4.5, maxzoom: 10, paint: { 'circle-color': ['get', 'color'], 'circle-radius': z(4.5, 3, 8, 5), 'circle-stroke-color': '#101314', 'circle-stroke-width': 1.5 } },
    { id: 'dependencias-t', type: 'symbol', source: 'dependencias', minzoom: 5, maxzoom: 13, layout: { 'text-field': ['get', 't'], 'text-font': ['Noto Sans Bold'], 'text-size': z(5, 10.5, 9, 14), 'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-max-width': 12 }, paint: { 'text-color': '#fffaf0', 'text-halo-color': '#23292c', 'text-halo-width': 1.6 } },
    { id: 'regiones-t', type: 'symbol', source: 'regiones', minzoom: 4, layout: { 'text-field': ['coalesce', ['get', 'rotulo'], ['get', 'nombre']], 'text-font': ['Noto Sans Bold'], 'text-size': z(4, 10.5, 8, 16), 'text-max-width': 7 }, paint: { 'text-color': '#fff', 'text-halo-color': ['match', ['get', 'tipo'], 'armado', '#7d1c10', 'autonomia', '#6b4705', '#23292c'], 'text-halo-width': 1.8 } },
    { id: 'pueblos-t', type: 'symbol', source: 'rotulos-pueblos', maxzoom: 9, layout: { visibility: 'none', 'text-field': ['get', 'c'], 'text-font': ['Noto Sans Bold'], 'text-size': tam, 'text-rotate': ['get', 'r'], 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'map', 'text-allow-overlap': true, 'text-ignore-placement': true, 'text-padding': 0 }, paint: { 'text-color': '#121516', 'text-opacity': op, 'text-halo-color': 'rgba(255,250,230,0.28)', 'text-halo-width': 1 } },
  ]
}

function lienzo(n, f) {
  const c = document.createElement('canvas')
  c.width = c.height = n
  const x = c.getContext('2d')
  f(x, n)
  return x.getImageData(0, 0, n, n)
}
const raya = (color, ancho, inv) => lienzo(32, (x, n) => {
  x.strokeStyle = color
  x.lineWidth = ancho
  if (inv) { x.translate(n, 0); x.scale(-1, 1) }
  for (const d of [-n, -n / 2, 0, n / 2, n]) { x.beginPath(); x.moveTo(d - 4, n + 4); x.lineTo(d + n + 4, -4); x.stroke() }
})
const punto = (r, f) => lienzo(28, (x, n) => {
  x.beginPath(); x.arc(n / 2, n / 2, r, 0, 7)
  x.fillStyle = f; x.fill()
  x.lineWidth = 3; x.strokeStyle = '#101314'; x.stroke()
})
export const imagenes = {
  raya: raya('rgba(20,22,22,.75)', 4),
  'r-armado': raya('rgba(224,62,40,.8)', 6),
  'r-autonomia': raya('rgba(240,184,64,.75)', 5, true),
  'r-politico': raya('rgba(250,245,228,.5)', 3, true),
  capital: punto(8, '#ffd75e'),
  ciudad: punto(5, '#f4efe0')
}

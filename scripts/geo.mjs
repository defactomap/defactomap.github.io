// Genera las fronteras: reparte el mundo en "unidades" sin solapes que cada vista asigna a un dueño.
import fs from 'node:fs'
import pc from 'polygon-clipping'
import { topology } from 'topojson-server'
import { presimplify, simplify, quantile } from 'topojson-simplify'
import { mesh, merge, quantize } from 'topojson-client'

const leer = n => JSON.parse(fs.readFileSync(`data-src/ne_10m_${n}.geojson`)).features
const escribir = (n, d) => {
  fs.writeFileSync(`public/data/${n}.json`, JSON.stringify(d))
  console.log(n, (fs.statSync(`public/data/${n}.json`).size / 1e6).toFixed(2), 'MB')
}
const multi = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
const paises = leer('admin_0_countries'), disputas = leer('admin_0_disputed_areas'), prov = leer('admin_1_states_provinces')

const SOV = { DN1: 'DNK', FR1: 'FRA', GB1: 'GBR', US1: 'USA', NL1: 'NLD', AU1: 'AUS', NZ1: 'NZL', FI1: 'FIN', CH1: 'CHN', CU1: 'CUB', KA1: 'KAZ', IS1: 'ISR' }
const FIJOS = { CNM: 'CYP', WSB: 'GBR', ESB: 'GBR', KAB: 'KAZ', KAS: 'IND', BRI: 'BRA', USG: 'USA', SOL: 'SOL', CYN: 'CYN', KOS: 'KOS', SAH: 'SAH', PSX: 'PSX', TWN: 'TWN' }
const NOMBRES = { SAH: 'Sáhara Occidental', MMR: 'Myanmar (Birmania)' }
const unidades = new Map()
for (const f of paises) {
  const p = f.properties, id = p.ADM0_A3
  unidades.set(id, { id, nombre: NOMBRES[id] || p.NAME_ES || p.NAME, qid: p.WIKIDATAID, iso: p.ISO_A2_EH, sov: FIJOS[id] || SOV[p.SOV_A3] || (paises.some(q => q.properties.ADM0_A3 === p.SOV_A3) ? p.SOV_A3 : id), g: multi(f.geometry) })
}
const provs = (pais, fn) => prov.filter(f => f.properties.adm0_a3 === pais && fn(f.properties)).map(f => multi(f.geometry))
const disp = c => disputas.filter(f => f.properties.BRK_A3 === c).map(f => multi(f.geometry))
// Trazado aproximado a mano: hay que sustituirlo por una fuente con fecha.
const FRENTE_UCR = [[[[38, 50.3], [37.95, 49.95], [37.85, 49.6], [37.8, 49.2], [37.9, 48.95], [37.8, 48.6], [37.55, 48.35], [37.1, 48.27], [36.75, 47.97], [36.3, 47.75], [36.1, 47.6], [35.6, 47.45], [35.2, 47.5], [34.6, 47.52], [34, 47.2], [33.4, 46.77], [32.7, 46.6], [32.2, 46.5], [31.5, 46.4], [31.5, 45.9], [33, 45.4], [36, 45.8], [38.2, 46.8], [41, 47], [41, 50.3], [38, 50.3]]]]
const PIEZAS = [
  ['MAR', 'X_SOC', 'Sáhara Occidental (zona marroquí)', disp('B19')],
  ['UKR', 'X_UCR', 'Ucrania ocupada', [FRENTE_UCR]],
  ['RUS', 'X_CRI', 'Crimea', disp('B89')],
  ['GEO', 'X_ABJ', 'Abjasia', disp('B35')],
  ['GEO', 'X_OSE', 'Osetia del Sur', disp('B37')],
  ['MDA', 'X_TRA', 'Transnistria', disp('B36')],
  ['ISR', 'X_GOL', 'Altos del Golán', disp('B16')],
  ['SDN', 'X_FAR', 'Sudán (FAR)', provs('SDN', p => p.region === 'Darfur')],
  ['YEM', 'X_HUT', 'Yemen (hutíes)', provs('YEM', p => /^(Sa`dah|Hajjah|Al Hudaydah|Sana'a|Raymah|Amran|Ibb|Al Mahwit|Dhamar|Amanat|Al Bayda)/.test(p.name))],
  ['LBY', 'X_LNA', 'Libia (este)', provs('LBY', p => /^(Al Kufrah|Murzuq|Al Butnan|Ajdabiya|Ash Shati|Surt|Al Qubbah|Al Jabal|Al Marj|Benghazi|Al Jufrah|Sabha|Wadi)/.test(p.name))]
]
for (const [de, id, nombre, gs] of PIEZAS) {
  const m = [...unidades.values()].find(u => u.id === de)
  const zona = pc.union(...gs)
  let g = pc.intersection(m.g, zona)
  if (!g.length) { for (const u of unidades.values()) { g = pc.intersection(u.g, zona); if (g.length) { console.log(id, 'estaba en', u.id); u.g = pc.difference(u.g, zona); break } } }
  else m.g = pc.difference(m.g, zona)
  if (!g.length) console.log('SIN GEOMETRÍA', id)
  unidades.set(id, { id, nombre, sov: id, g })
}
// El Golán y Siria no encajan en la fuente: se cierran los huecos entre ambos y se reparte el conjunto
{
  const gol = unidades.get('X_GOL'), sir = unidades.get('SYR'), isr = unidades.get('ISR')
  const ar = r => { let t = 0; for (let i = 1; i < r.length; i++) t += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(t / 2) }
  const todo = pc.union(sir.g, gol.g).map(p => [p[0]])
  gol.g = pc.difference(todo, sir.g).map(p => [p[0]]).sort((x, y) => ar(y[0]) - ar(x[0])).slice(0, 1)
  sir.g = pc.difference(todo, gol.g).filter(p => ar(p[0]) > 1e-3)
  isr.g = pc.difference(isr.g, todo)
}
// Lo mismo a los dos lados del muro del Sáhara
{
  const oeste = unidades.get('X_SOC'), este = [...unidades.values()].find(u => u.id === 'SAH'), mar = [...unidades.values()].find(u => u.id === 'MAR')
  const todo = pc.union(este.g, oeste.g).map(p => [p[0]])
  oeste.g = pc.difference(todo, este.g)
  este.g = pc.difference(todo, oeste.g)
  mar.g = pc.difference(mar.g, todo)
}
const fc = fs => ({ type: 'FeatureCollection', features: fs })
let t = topology({ u: fc([...unidades.values()].filter(u => u.g.length).map(({ g, ...p }) => ({ type: 'Feature', id: p.id, properties: p, geometry: { type: 'MultiPolygon', coordinates: g } }))) }, 1e6)
t = presimplify(t); t = simplify(t, quantile(t, 0.35)); escribir('unidades', quantize(t, 2e5))

// Límites de provincias en todo el mundo
let tp = topology({ p: fc(prov.filter(f => f.geometry).map(f => ({ type: 'Feature', properties: { c: f.properties.adm0_a3 }, geometry: f.geometry }))) }, 1e5)
tp = presimplify(tp); tp = simplify(tp, quantile(tp, 0.72))
const ml = mesh(tp, tp.objects.p, (a, b) => a !== b && a.properties.c === b.properties.c)
ml.coordinates = ml.coordinates.map(l => l.map(c => c.map(v => +v.toFixed(3))))
escribir('provincias', ml)

// Regiones internas en tensión. tipo: politico | autonomia | armado
const nom = (...n) => p => n.includes(p.name), reg = (...n) => p => n.includes(p.region)
const REG = [
  ['ESP', 'Cataluña', 'politico', reg('Cataluña')], ['ESP', 'País Vasco', 'politico', reg('País Vasco')], ['ESP', 'Galicia', 'politico', reg('Galicia')], ['ESP', 'Canarias', 'politico', reg('Canary Is.')], ['ESP', 'Andalucía', 'politico', reg('Andalucía')],
  ['ITA', 'Cerdeña', 'politico', reg('Sardegna')], ['ITA', 'Sicilia', 'politico', reg('Sicily')], ['DEU', 'Baviera', 'politico', nom('Bayern')], ['CAN', 'Alberta', 'politico', nom('Alberta')],
  ['PNG', 'Bougainville', 'autonomia', nom('North Solomons')], ['MDA', 'Gagauzia', 'autonomia', nom('Comrat')], ['CMR', 'Ambazonia', 'armado', nom('Nord-Ouest', 'Sud-Ouest')],
  ['NGA', 'Biafra', 'politico', nom('Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo')], ['AGO', 'Cabinda', 'armado', nom('Cabinda')], ['UZB', 'Karakalpakistán', 'autonomia', nom('Karakalpakstan')],
  ['THA', 'Patani', 'armado', nom('Pattani', 'Yala', 'Narathiwat')], ['IRN', 'Kurdistán iraní', 'armado', nom('Kordestan', 'Kermanshah')], ['USA', 'Texas', 'politico', nom('Texas')], ['USA', 'Hawái', 'politico', nom('Hawaii')],
  ['FRA', 'Córcega', 'politico', reg('Corse')], ['FRA', 'Bretaña', 'politico', reg('Bretagne')],
  ['GBR', 'Escocia', 'politico', p => p.geonunit === 'Scotland'], ['GBR', 'Irlanda del Norte', 'politico', p => p.geonunit === 'Northern Ireland'], ['GBR', 'Gales', 'politico', p => p.geonunit === 'Wales'],
  ['BEL', 'Flandes', 'politico', reg('Flemish')], ['ITA', 'Véneto', 'politico', reg('Veneto')], ['ITA', 'Tirol del Sur', 'autonomia', p => /Bozen|Bolzano/.test(p.name)],
  ['BIH', 'República Srpska', 'autonomia', reg('Repuplika Srpska')], ['TUR', 'Sureste kurdo', 'autonomia', nom('Sirnak', 'Hakkari', 'Van', 'Mardin', 'Mus', 'Bitlis', 'Diyarbakir', 'Batman', 'Siirt')],
  ['IRQ', 'Kurdistán iraquí', 'autonomia', reg('Kurdistan')], ['CHN', 'Xinjiang', 'autonomia', nom('Xinjiang')], ['CHN', 'Tíbet', 'autonomia', nom('Xizang')],
  ['CAN', 'Quebec', 'politico', nom('Québec')], ['RUS', 'Chechenia', 'autonomia', nom('Chechnya')], ['IDN', 'Papúa Occidental', 'armado', nom('Papua', 'Papua Barat')],
  ['IND', 'Jammu y Cachemira', 'armado', nom('Jammu and Kashmir', 'Ladakh')], ['PAK', 'Baluchistán', 'armado', nom('Baluchistan')], ['PAK', 'Jaiber Pastunjuá', 'armado', nom('K.P.', 'F.A.T.A.')],
  ['ETH', 'Tigray', 'armado', nom('Tigray')], ['ETH', 'Amhara', 'armado', nom('Amhara')], ['COD', 'Kivu (M23)', 'armado', nom('Nord-Kivu', 'Sud-Kivu')],
  ['NGA', 'Borno y Yobe', 'armado', nom('Borno', 'Yobe')], ['MOZ', 'Cabo Delgado', 'armado', nom('Cabo Delgado')],
  ['MLI', 'Norte de Malí (Azawad)', 'armado', nom('Timbuktu', 'Gao', 'Kidal')], ['MLI', 'Centro de Malí', 'armado', nom('Mopti', 'Ségou')],
  ['BFA', 'Norte y este de Burkina Faso', 'armado', reg('Sahel', 'Est', 'Nord', 'Centre-Nord', 'Boucle du Mouhoun')],
  ['NER', 'Tillabéri y Tahoua', 'armado', nom('Tillabéri', 'Tahoua')], ['NER', 'Diffa', 'armado', nom('Diffa')],
  ['SOM', 'Sur y centro de Somalia', 'armado', nom('Galguduud', 'Hiiraan', 'Bakool', 'Gedo', 'Jubbada Hoose', 'Jubbada Dhexe', 'Shabeellaha Hoose', 'Shabeellaha Dhexe', 'Bay')],
  ['CAF', 'Norte y este centroafricano', 'armado', nom('Vakaga', 'Bamingui-Bangoran', 'Haute-Kotto', 'Haut-Mbomou', 'Nana-Grébizi')],
  ['SDS', 'Alto Nilo, Jonglei y Unidad', 'armado', nom('Upper Nile', 'Jonglei', 'Unity')],
  ['MMR', 'Rakáin', 'armado', nom('Rakhine')], ['MMR', 'Kachin', 'armado', nom('Kachin')], ['MMR', 'Shan', 'armado', nom('Shan')], ['MMR', 'Kayin y Kayah', 'armado', nom('Kayin', 'Kayah')]
]
const regs = []
for (const [pais, nombre, tipo, fn] of REG) {
  const fs_ = prov.filter(f => f.properties.adm0_a3 === pais && fn(f.properties))
  if (!fs_.length) { console.log('SIN REGIÓN', nombre); continue }
  let r = topology({ r: fc(fs_) }, 1e5); r = presimplify(r); r = simplify(r, quantile(r, 0.5))
  const g = merge(r, r.objects.r.geometries)
  g.coordinates = g.coordinates.map(p => p.map(a => a.map(c => c.map(v => +v.toFixed(4)))))
  const xs = g.coordinates.flat(2)
  regs.push({ type: 'Feature', properties: { pais, nombre, tipo, caja: [Math.min(...xs.map(c => c[0])), Math.min(...xs.map(c => c[1])), Math.max(...xs.map(c => c[0])), Math.max(...xs.map(c => c[1]))] }, geometry: g })
}
escribir('regiones', fc(regs))

// Rótulos estirados y curvados: una letra por punto, siguiendo el eje del territorio
const R = 180 / Math.PI
const px = ([x, y]) => [(x + 180) / 360 * 512, (1 - Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, y)) / R / 2)) / Math.PI) / 2 * 512]
const ll = ([x, y]) => [x / 512 * 360 - 180, (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * y / 512))) - Math.PI / 2) * R]
const area = a => { let s = 0; for (let i = 0, j = a.length - 1; i < a.length; j = i++) s += (a[j][0] * a[i][1] - a[i][0] * a[j][1]); return Math.abs(s / 2) }
const CORTO = { X_SOC: 0, MMR: 'Myanmar', USA: 'Estados Unidos', GBR: 'Reino Unido', RUS: 'Rusia', CHN: 'China', COD: 'R. D. Congo', COG: 'Congo', CAF: 'Centroáfrica', ARE: 'Emiratos Árabes', BIH: 'Bosnia', PRK: 'Corea del Norte', KOR: 'Corea del Sur', ZAF: 'Sudáfrica', CZE: 'Chequia', SAH: 'Sáhara Occidental', CYN: 'Chipre del Norte', PSX: 'Palestina', TWN: 'Taiwán', SAU: 'Arabia Saudí', X_UCR: 0, X_CRI: 0, X_GOL: 0 }
function rotular(nombre) {
const letras = []
for (const u of unidades.values()) {
  if (CORTO[u.id] === 0 || !u.g.length || ['ATA', 'CNM', 'KAS', 'KAB', 'USG', 'WSB', 'ESB', 'SPI', 'BRI', 'BRT'].includes(u.id)) continue
  const texto = nombre(u)?.toLocaleUpperCase()
  if (!texto) continue
  const n = [...texto].length
  const an = u.g.map(p => p[0].map(px)).sort((a, b) => area(b) - area(a))[0]
  const x0 = Math.min(...an.map(c => c[0])), x1 = Math.max(...an.map(c => c[0])), y0 = Math.min(...an.map(c => c[1])), y1 = Math.max(...an.map(c => c[1]))
  const dentro = (x, y) => { let d = false; for (let i = 0, j = an.length - 1; i < an.length; j = i++) if ((an[i][1] > y) !== (an[j][1] > y) && x < (an[j][0] - an[i][0]) * (y - an[i][1]) / (an[j][1] - an[i][1]) + an[i][0]) d = !d; return d }
  const pts = []; for (let i = 0; i < 46; i++) for (let j = 0; j < 46; j++) { const x = x0 + (x1 - x0) * (i + .5) / 46, y = y0 + (y1 - y0) * (j + .5) / 46; if (dentro(x, y)) pts.push([x, y]) }
  if (pts.length < 5) continue
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length
  let a = 0, b = 0, c = 0; for (const [x, y] of pts) { a += (x - mx) ** 2; b += (x - mx) * (y - my); c += (y - my) ** 2 }
  let mejor = null
  const ppal = Math.atan2(2 * b, a - c) / 2
  for (const ang of [0, ppal, ppal / 2]) {
    if (Math.abs(ang) > 1.25) continue
    const co = Math.cos(ang), si = Math.sin(ang)
    const q = pts.map(([x, y]) => [(x - mx) * co + (y - my) * si, -(x - mx) * si + (y - my) * co])
    const u0 = Math.min(...q.map(p => p[0])), u1 = Math.max(...q.map(p => p[0])), N = 15, bins = Array.from({ length: N }, () => [])
    q.forEach(p => bins[Math.min(N - 1, Math.floor((p[0] - u0) / (u1 - u0) * N))].push(p[1]))
    const m = bins.map((v, i) => v.length ? { u: u0 + (u1 - u0) * (i + .5) / N, v: v.reduce((s, z) => s + z, 0) / v.length, w: Math.max(...v) - Math.min(...v), k: v.length } : null).filter(Boolean)
    // ajuste v = A + B u + C u²
    const S = [0, 0, 0, 0, 0], Z = [0, 0, 0]; m.forEach(p => { for (let i = 0; i < 5; i++) S[i] += p.k * p.u ** i; for (let i = 0; i < 3; i++) Z[i] += p.k * p.v * p.u ** i })
    const det = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    const M = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], D = det(M)
    const sol = [0, 1, 2].map(k => det(M.map((f, i) => f.map((v, j) => j === k ? Z[i] : v))) / D)
    const L0 = (u1 - u0), lim = .35 / L0; sol[2] = Math.max(-lim, Math.min(lim, sol[2] || 0))
    const f = u => sol[0] + sol[1] * u + sol[2] * u * u
    const enc = u => { const v = f(u); return dentro(mx + u * co - v * si, my + u * si + v * co) }
    let ini = 0, fin = 0, best = [0, 0], cur = null
    for (let i = 0; i <= 80; i++) { const z = u0 + L0 * i / 80; if (enc(z)) { cur ??= z; if (z - cur > best[1] - best[0]) best = [cur, z] } else cur = null }
    ;[ini, fin] = best; const L = (fin - ini) * .84; if (L <= 0) continue
    const ws = m.filter(p => p.u >= ini && p.u <= fin).map(p => p.w).sort((x, y) => x - y), w = ws[Math.floor(ws.length * .35)] || L0 / 5
    const s = Math.min(w * .5, L / n / .72), pts2 = s * (1 - Math.abs(ang) * .18)
    if (!mejor || pts2 > mejor.p) mejor = { p: pts2, s, L, cen: (ini + fin) / 2, f, d: u => sol[1] + 2 * sol[2] * u, co, si, ang }
  }
  if (!mejor) continue
  const paso = Math.min(mejor.L / n, mejor.s * 1.9)
  ;[...texto].forEach((ch, i) => {
    if (ch === ' ') return
    const uu = mejor.cen + (i - (n - 1) / 2) * paso, v = mejor.f(uu)
    const [x, y] = ll([mx + uu * mejor.co - v * mejor.si, my + uu * mejor.si + v * mejor.co])
    letras.push({ type: 'Feature', properties: { id: u.id, c: ch, s: +mejor.s.toFixed(4), r: +((mejor.ang + Math.atan(mejor.d(uu))) * R).toFixed(1) }, geometry: { type: 'Point', coordinates: [+x.toFixed(4), +y.toFixed(4)] } })
  })
}
return fc(letras)
}
escribir('rotulos', rotular(u => CORTO[u.id] || u.nombre))
// Un juego de rótulos por idioma, con los nombres de public/data/idioma-XX.json (scripts/idiomas.mjs)
for (const lg of ['ca', 'en', 'fr', 'de', 'pt', 'it']) {
  const f = `public/data/idioma-${lg}.json`
  if (!fs.existsSync(f)) continue
  const { t, paises } = JSON.parse(fs.readFileSync(f))
  escribir('rotulos-' + lg, rotular(u => CORTO[u.id] ? t[CORTO[u.id]] || paises[u.id] || CORTO[u.id] : paises[u.id] || t[u.nombre] || u.nombre))
}

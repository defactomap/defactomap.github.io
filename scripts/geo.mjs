// Genera las fronteras: reparte el mundo en "unidades" sin solapes que cada vista asigna a un dueño.
import fs from 'node:fs'
import pc from 'polygon-clipping'
import { topology } from 'topojson-server'
import { presimplify, simplify, quantile } from 'topojson-simplify'
import { mesh, merge, quantize } from 'topojson-client'
import { MINORIAS } from '../src/pueblos-minorias.js'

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
// Frente de Ucrania: trazado a mano con las localidades clave, situación aproximada a principios de 2026
// (rusas: Vovchansk, Siversk, Chasiv Yar, Toretsk, Pokrovsk, Myrnohrad, Velyka Novosilka, Huliaipole, Enerhodar, Oleshky;
// ucranianas: Kupiansk, Lyman, Kostiantynivka, Kramatorsk, Dobropillia, Orikhiv, Zaporiyia, Jersón). Fuera de Ucrania no recorta nada.
// Si cambia, actualizar también FRENTES_FECHA en src/reconocimiento.js
const FRENTE_UCR = [[[[36.95, 50.45], [36.9, 50.27], [37.35, 50.12], [37.62, 49.88], [37.72, 49.7], [37.8, 49.45], [37.95, 49.18], [37.95, 48.9], [37.98, 48.75], [37.8, 48.62], [37.75, 48.5], [37.6, 48.42], [37.3, 48.45], [37.05, 48.38], [36.95, 48.22], [36.8, 48.05], [36.55, 47.9], [36.45, 47.78], [36.1, 47.68], [35.95, 47.6], [35.8, 47.5], [35.5, 47.58], [35.25, 47.52], [35.05, 47.58], [34.55, 47.53], [34.1, 47.35], [33.95, 47.22], [33.55, 46.92], [33.4, 46.8], [33.1, 46.72], [32.8, 46.64], [32.62, 46.61], [32.45, 46.56], [32.2, 46.55], [31.45, 46.57], [31.4, 45], [39.5, 45], [41, 47], [41, 50.6], [37.2, 50.6], [36.95, 50.45]]]]
// Rakáin: el Ejército de Arakán controla 14 de sus 17 municipios; la junta conserva Sittwe, Kyaukphyu y la isla de Manaung (recuadros aproximados)
const caja = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]
const JUNTA_RAKAIN = [caja(92.78, 20.04, 93.06, 20.32), caja(93.35, 19.25, 93.8, 19.66), caja(93.48, 18.7, 93.85, 19.06)]
const PIEZAS = [
  ['MAR', 'X_SOC', 'Sáhara Occidental (zona marroquí)', disp('B19')],
  // Sin Crimea, que va aparte: así los dos territorios no se pisan
  ['UKR', 'X_UCR', 'Ucrania ocupada', [pc.difference(FRENTE_UCR, ...disp('B89'))]],
  ['RUS', 'X_CRI', 'Crimea', disp('B89')],
  ['GEO', 'X_ABJ', 'Abjasia', disp('B35')],
  ['GEO', 'X_OSE', 'Osetia del Sur', disp('B37')],
  ['MDA', 'X_TRA', 'Transnistria', disp('B36')],
  ['ISR', 'X_GOL', 'Altos del Golán', disp('B16')],
  // FAR: Darfur y Kordofán Occidental (Babanusa, Heglig, El Fula, En Nahud), según Wikipedia en diciembre de 2026.
  // Natural Earth no separa Kordofán Occidental: se dibuja un contorno aproximado y se recorta con la frontera de Sudán.
  ['SDN', 'X_FAR', 'Sudán (FAR)', [...provs('SDN', p => p.region === 'Darfur'), [[[26.5, 14.0], [28.3, 14.0], [28.9, 13.2], [29.4, 12.4], [29.3, 11.2], [29.7, 10.4], [29.7, 9.0], [26.5, 9.0], [26.5, 14.0]]]]],
  ['YEM', 'X_HUT', 'Yemen (hutíes)', provs('YEM', p => /^(Sa`dah|Hajjah|Al Hudaydah|Sana'a|Raymah|Amran|Ibb|Al Mahwit|Dhamar|Amanat|Al Bayda)/.test(p.name))],
  ['MMR', 'X_AA', 'Rakáin (Ejército de Arakán)', [pc.difference(...provs('MMR', p => p.name === 'Rakhine'), ...JUNTA_RAKAIN)]],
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
t = presimplify(t)
// Los territorios muy pequeños (Gibraltar, Mónaco…) se quedarían en una línea sin área: sus arcos no se simplifican
for (const g of t.objects.u.geometries) {
  const u = unidades.get(g.properties.id), xs = u.g.flat(2).map(c => c[0]), ys = u.g.flat(2).map(c => c[1])
  if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) > 0.3) continue
  const marcar = a => Array.isArray(a) ? a.forEach(marcar) : t.arcs[a < 0 ? ~a : a].forEach(p => { p[2] = Infinity })
  marcar(g.arcs)
}
t = simplify(t, quantile(t, 0.35)); escribir('unidades', quantize(t, 2e5))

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
  ['MMR', 'Rakáin', 'armado', nom('Rakhine')], ['MMR', 'Kachin', 'armado', nom('Kachin')], ['MMR', 'Shan', 'armado', nom('Shan')], ['MMR', 'Kayin y Kayah', 'armado', nom('Kayin', 'Kayah')],
  // Comunidades zapatistas: dispersas por los Altos, el norte y la Selva de Chiapas (caracoles de Oventic, Roberto Barrios,
  // La Garrucha, Morelia y La Realidad, según Wikipedia). Contorno aproximado de la zona, no un territorio continuo.
  ['MEX', 'Chiapas zapatista', 'autonomia', nom('Chiapas'), [[[-92.9, 16.65], [-92.9, 17.5], [-91.85, 17.6], [-91.15, 16.9], [-91.15, 16.1], [-91.7, 15.95], [-92.35, 16.35], [-92.9, 16.65]]]]
]
const regs = []
for (const [pais, nombre, tipo, fn, recorte] of REG) {
  let fs_ = prov.filter(f => f.properties.adm0_a3 === pais && fn(f.properties))
  if (!fs_.length) { console.log('SIN REGIÓN', nombre); continue }
  if (recorte) fs_ = fs_.map(f => ({ ...f, geometry: { type: 'MultiPolygon', coordinates: pc.intersection(multi(f.geometry), recorte) } }))
  let r = topology({ r: fc(fs_) }, 1e5); r = presimplify(r); r = simplify(r, quantile(r, 0.5))
  const g = merge(r, r.objects.r.geometries)
  g.coordinates = g.coordinates.map(p => p.map(a => a.map(c => c.map(v => +v.toFixed(4)))))
  const xs = g.coordinates.flat(2)
  regs.push({ type: 'Feature', properties: { pais, nombre, tipo, caja: [Math.min(...xs.map(c => c[0])), Math.min(...xs.map(c => c[1])), Math.max(...xs.map(c => c[0])), Math.max(...xs.map(c => c[1]))] }, geometry: g })
}
escribir('regiones', fc(regs))

// Pueblos y naciones culturales: uniones aproximadas de provincias donde el pueblo es mayoritario o tiene su territorio histórico.
// tipo: sinestado (nación sin Estado propio) | indigena | regional (identidad regional dentro de un Estado) | estado (nación mayoritaria de un Estado)
const N = (pais, ...n) => [pais, p => n.includes(p.name)], RG = (pais, ...n) => [pais, p => n.includes(p.region)], TODO = pais => [pais, () => true]
const ULTRAMAR = ['Guyane française', 'Martinique', 'Guadeloupe', 'La Réunion', 'Mayotte']
const PUEBLOS = [
  ['Catalanes', 'sinestado', [RG('ESP', 'Cataluña')]],
  ['Valencianos', 'regional', [RG('ESP', 'Valenciana')]],
  ['Baleares', 'regional', [RG('ESP', 'Islas Baleares')]],
  ['Andorranos', 'estado', [TODO('AND')]],
  ['Vascos', 'sinestado', [RG('ESP', 'País Vasco', 'Foral de Navarra'), N('FRA', 'Pyrénées-Atlantiques')]],
  ['Gallegos', 'sinestado', [RG('ESP', 'Galicia')]],
  ['Asturleoneses', 'regional', [N('ESP', 'Asturias', 'León', 'Zamora')]],
  ['Aragoneses', 'regional', [RG('ESP', 'Aragón')]],
  ['Andaluces', 'regional', [RG('ESP', 'Andalucía')]],
  ['Canarios', 'regional', [RG('ESP', 'Canary Is.')]],
  ['Portugueses', 'estado', [TODO('PRT')]],
  ['Castellanos', 'estado', [['ESP', 'resto']]],
  ['Occitanos', 'sinestado', [RG('FRA', 'Occitanie', "Provence-Alpes-Côte-d'Azur"), N('FRA', 'Gironde', 'Dordogne', 'Lot-et-Garonne', 'Landes', 'Corrèze', 'Haute-Vienne', 'Creuse', 'Cantal', 'Haute-Loire', 'Puy-de-Dôme', 'Drôme', 'Ardèche'), N('ITA', 'Cuneo')]],
  ['Bretones', 'sinestado', [RG('FRA', 'Bretagne')]],
  ['Corsos', 'sinestado', [RG('FRA', 'Corse')]],
  ['Alsacianos', 'sinestado', [N('FRA', 'Bas-Rhin', 'Haute-Rhin', 'Haut-Rhin')]],
  ['Franceses', 'estado', [['FRA', 'resto']]],
  ['Sardos', 'sinestado', [RG('ITA', 'Sardegna')]],
  ['Tiroleses del Sur', 'sinestado', [N('ITA', 'Bozen')]],
  ['Friulanos', 'sinestado', [N('ITA', 'Udine', 'Pordenone', 'Gorizia')]],
  ['Sicilianos', 'regional', [['ITA', p => p.region === 'Sicily']]],
  ['Vénetos', 'regional', [['ITA', p => p.region === 'Veneto']]],
  ['Valdostanos', 'regional', [['ITA', p => p.region === "Valle d'Aosta"]]],
  ['Frisones', 'regional', [N('NLD', 'Friesland')]],
  ['Bávaros', 'regional', [N('DEU', 'Bayern')]],
  ['Alandeses', 'regional', [TODO('ALD')]],
  ['Suecofinlandeses', 'regional', [N('FIN', 'Ostrobothnia')]],
  ['Gagauzos', 'sinestado', [N('MDA', 'Comrat')]],
  ['Transnistrios', 'regional', [N('MDA', 'Transnistria', 'Stîngă Nistrului', 'Bender', 'Camenca', 'Grigoriopol')]],
  ['Abjasios', 'sinestado', [N('GEO', 'Abkhazia')]],
  ['Sami', 'indigena', [N('NOR', 'Finnmark', 'Troms', 'Nordland'), N('SWE', 'Norrbotten', 'Västerbotten'), N('FIN', 'Lapland'), N('RUS', 'Murmansk')]],
  ['Escoceses', 'sinestado', [['GBR', p => p.geonunit === 'Scotland']]],
  ['Galeses', 'sinestado', [['GBR', p => p.geonunit === 'Wales']]],
  ['Irlandeses', 'estado', [TODO('IRL')]],
  ['Norirlandeses', 'regional', [['GBR', p => p.geonunit === 'Northern Ireland']]],
  ['Flamencos', 'sinestado', [RG('BEL', 'Flemish')]],
  ['Valones', 'sinestado', [RG('BEL', 'Walloon')]],
  ['Kurdos', 'sinestado', [N('TUR', 'Sirnak', 'Hakkari', 'Van', 'Mardin', 'Mus', 'Bitlis', 'Diyarbakir', 'Batman', 'Siirt', 'Agri', 'Bingöl', 'Tunceli', 'Igdir', 'Sanliurfa'), RG('IRQ', 'Kurdistan'), N('IRN', 'Kordestan', 'Kermanshah', 'West Azarbaijan', 'Ilam'), N('SYR', 'Hasaka (Al Haksa)')]],
  ['Chechenos', 'sinestado', [N('RUS', 'Chechnya')]],
  ['Ingushes', 'sinestado', [N('RUS', 'Ingush')]],
  ['Daguestaníes', 'sinestado', [N('RUS', 'Dagestan')]],
  ['Osetios', 'sinestado', [N('RUS', 'North Ossetia')]],
  ['Kabardinos y balkarios', 'sinestado', [N('RUS', 'Kabardin-Balkar')]],
  ['Karachayos y circasianos', 'sinestado', [N('RUS', 'Karachay-Cherkess')]],
  ['Kalmukos', 'sinestado', [N('RUS', 'Kalmyk')]],
  ['Bashkires', 'sinestado', [N('RUS', 'Bashkortostan')]],
  ['Chuvasios', 'sinestado', [N('RUS', 'Chuvash')]],
  ['Maris', 'sinestado', [N('RUS', 'Mariy-El')]],
  ['Mordvinos', 'sinestado', [N('RUS', 'Mordovia')]],
  ['Udmurtos', 'sinestado', [N('RUS', 'Udmurt')]],
  ['Tuvanos', 'sinestado', [N('RUS', 'Tuva')]],
  ['Altáis', 'indigena', [N('RUS', 'Gorno-Altay')]],
  ['Tártaros', 'sinestado', [N('RUS', 'Tatarstan')]],
  ['Yakutos', 'indigena', [N('RUS', 'Sakha (Yakutia)')]],
  ['Buriatos', 'indigena', [N('RUS', 'Buryat')]],
  ['Tibetanos', 'sinestado', [N('CHN', 'Xizang', 'Qinghai')]],
  ['Uigures', 'sinestado', [N('CHN', 'Xinjiang')]],
  ['Pastunes', 'sinestado', [N('PAK', 'K.P.', 'F.A.T.A.'), N('AFG', 'Kandahar', 'Hilmand', 'Zabul', 'Uruzgan', 'Paktika', 'Paktya', 'Khost', 'Nangarhar', 'Kunar', 'Laghman', 'Logar', 'Wardak', 'Ghazni')]],
  ['Baluchis', 'sinestado', [N('PAK', 'Baluchistan'), N('IRN', 'Sistan and Baluchestan')]],
  ['Tamiles', 'sinestado', [N('IND', 'Tamil Nadu', 'Puducherry'), RG('LKA', 'Uturu paḷāta', 'Næ̆gĕnahira paḷāta')]],
  ['Cabileños', 'sinestado', [N('DZA', 'Tizi Ouzou', 'Béjaïa', 'Bouira')]],
  ['Tuaregs', 'sinestado', [N('MLI', 'Kidal', 'Timbuktu', 'Gao'), N('NER', 'Agadez'), N('DZA', 'Tamanghasset', 'Illizi')]],
  ['Somalíes', 'estado', [TODO('SOM'), N('ETH', 'Somali')]],
  ['Igbo', 'sinestado', [N('NGA', 'Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo')]],
  ['Yoruba', 'sinestado', [N('NGA', 'Lagos', 'Ogun', 'Oyo', 'Osun', 'Ondo', 'Ekiti')]],
  ['Hausa', 'sinestado', [N('NGA', 'Kano', 'Kaduna', 'Katsina', 'Jigawa', 'Zamfara', 'Sokoto', 'Kebbi'), N('NER', 'Maradi', 'Zinder')]],
  ['Zulúes', 'regional', [N('ZAF', 'KwaZulu-Natal')]],
  ['Inuit', 'indigena', [N('CAN', 'Nunavut'), TODO('GRL')]],
  ['Hawaianos', 'indigena', [N('USA', 'Hawaii')]],
  ['Mayas', 'indigena', [N('MEX', 'Yucatán', 'Quintana Roo', 'Campeche', 'Chiapas'), N('GTM', 'Huehuetenango', 'Quiché', 'Alta Verapaz', 'Totonicapán', 'Sololá', 'Quezaltenango', 'San Marcos', 'Chimaltenango', 'Baja Verapaz', 'Sacatepéquez')]],
  ['Zapotecos y mixtecos', 'indigena', [N('MEX', 'Oaxaca')]],
  ['Quechuas', 'indigena', [N('PER', 'Cusco', 'Apurímac', 'Ayacucho', 'Huancavelica', 'Áncash'), N('BOL', 'Cochabamba', 'Potosí', 'Chuquisaca'), N('ECU', 'Chimborazo', 'Cotopaxi', 'Imbabura', 'Bolivar', 'Tungurahua', 'Cañar')]],
  ['Aimaras', 'indigena', [N('BOL', 'La Paz', 'Oruro'), N('PER', 'Puno')]],
  ['Mapuches', 'indigena', [N('CHL', 'La Araucanía', 'Los Ríos'), N('ARG', 'Neuquén')]],
  ['Wayuu', 'indigena', [N('COL', 'La Guajira')]],
  ['Miskitos', 'indigena', [N('NIC', 'Atlántico Norte'), N('HND', 'Gracias a Dios')]],
  ['Gunas, emberá y ngöbe', 'indigena', [N('PAN', 'Kuna Yala', 'Emberá', 'Ngöbe Buglé')]],
  ['Aborígenes australianos', 'indigena', [N('AUS', 'Northern Territory')]],
  ['Palestinos', 'sinestado', [TODO('PSX')]],
  ['Drusos', 'regional', [N('SYR', "As Suwayda'")]],
  ['Alauíes', 'regional', [N('SYR', 'Lattakia', 'Tartus')]],
  ['Azeríes de Irán', 'regional', [N('IRN', 'East Azarbaijan', 'Ardebil', 'Zanjan')]],
  ['Hazaras', 'sinestado', [N('AFG', 'Bamyan')]],
  ['Karakalpakos', 'sinestado', [N('UZB', 'Karakalpakstan')]],
  ['Sindhis', 'regional', [N('PAK', 'Sind')]],
  ['Cachemires', 'sinestado', [N('IND', 'Jammu and Kashmir'), N('PAK', 'Azad Kashmir')]],
  ['Punyabíes', 'regional', [N('IND', 'Punjab')]],
  ['Nagas', 'sinestado', [N('IND', 'Nagaland')]],
  ['Mizos', 'regional', [N('IND', 'Mizoram')]],
  ['Shan', 'sinestado', [N('MMR', 'Shan')]],
  ['Kachin', 'sinestado', [N('MMR', 'Kachin')]],
  ['Karen', 'sinestado', [N('MMR', 'Kayin')]],
  ['Karenni', 'sinestado', [N('MMR', 'Kayah')]],
  ['Chin', 'sinestado', [N('MMR', 'Chin')]],
  ['Mon', 'sinestado', [N('MMR', 'Mon')]],
  ['Arakaneses', 'sinestado', [N('MMR', 'Rakhine')]],
  ['Malayos de Patani', 'sinestado', [N('THA', 'Pattani', 'Yala', 'Narathiwat')]],
  ['Moros', 'sinestado', [['PHL', p => /ARMM/.test(p.region)]]],
  ['Acehneses', 'sinestado', [N('IDN', 'Aceh')]],
  ['Papúes occidentales', 'sinestado', [N('IDN', 'Papua', 'Papua Barat')]],
  ['Sabahanos', 'regional', [N('MYS', 'Sabah')]],
  ['Sarawakianos', 'regional', [N('MYS', 'Sarawak')]],
  ['Hongkoneses', 'regional', [TODO('HKG')]],
  ['Ryukyuenses', 'regional', [N('JPN', 'Okinawa')]],
  ['Maoríes', 'indigena', [N('NZL', 'Gisborne District')]],
  ['Bougainvilleses', 'sinestado', [N('PNG', 'North Solomons')]],
  ['Saharauis', 'sinestado', [TODO('SAH')]],
  ['Rifeños', 'regional', [N('MAR', 'Taza - Al Hoceima - Taounate')]],
  ['Oromos', 'sinestado', [N('ETH', 'Oromiya')]],
  ['Amharas', 'sinestado', [N('ETH', 'Amhara')]],
  ['Tigrinos', 'sinestado', [N('ETH', 'Tigray')]],
  ['Afar', 'sinestado', [N('ETH', 'Afar')]],
  ['Pueblos de Darfur', 'sinestado', [RG('SDN', 'Darfur')]],
  ['Zanzibareños', 'regional', [N('TZA', 'Zanzibar South and Central', 'Kaskazini-Unguja', 'Zanzibar West', 'Kusini-Pemba', 'Kaskazini-Pemba')]],
  ['Cabindeses', 'sinestado', [N('AGO', 'Cabinda')]],
  ['Anglófonos de Camerún', 'regional', [N('CMR', 'Nord-Ouest', 'Sud-Ouest')]],
  ['Ijaw', 'sinestado', [N('NGA', 'Bayelsa')]],
  ['Casamanceses', 'regional', [N('SEN', 'Ziguinchor', 'Sédhiou', 'Kolda')]],
  ['Ashanti', 'regional', [N('GHA', 'Ashanti')]],
  ['Ndebele', 'regional', [N('ZWE', 'Matabeleland North', 'Matabeleland South', 'Bulawayo')]],
  ['Xhosas', 'regional', [N('ZAF', 'Eastern Cape')]],
  ['Quebequeses', 'sinestado', [N('CAN', 'Québec')]],
  ['Puertorriqueños', 'sinestado', [TODO('PRI')]],
  ['Cambas', 'regional', [N('BOL', 'Santa Cruz', 'El Beni', 'Pando')]],
  ['Gaúchos', 'regional', [N('BRA', 'Rio Grande do Sul')]],
  // Naciones de Estado que se extienden por países vecinos (van al final: usan 'resto')
  ['Rusos', 'estado', [['RUS', 'resto'], N('EST', 'Ida-Viru'), N('LVA', 'Daugavpils')]],
  ['Húngaros', 'estado', [['HUN', 'resto'], N('ROU', 'Harghita', 'Covasna')]],
  ['Albaneses', 'estado', [['ALB', 'resto'], ['KOS', 'resto'], N('MKD', 'Tetovo', 'Gostivar', 'Tearce', 'Bogovinje', 'Želino', 'Vrapcište', 'Lipkovo', 'Aračinovo', 'Saraj', 'Čair', 'Struga', 'Debar', 'Kičevo', 'Zajas', 'Oslomej', 'Studeničani')]],
  ['Serbios', 'estado', [['SRB', 'resto'], RG('BIH', 'Repuplika Srpska')]],
  ['Croatas', 'estado', [['HRV', 'resto'], N('BIH', 'West Herzegovina', 'Herzegovina-Neretva', 'West Bosnia')]],
  ['Tayikos', 'estado', [['TJK', 'resto'], N('AFG', 'Badakhshan', 'Takhar', 'Parwan', 'Kapisa', 'Hirat')]],
  ['Uzbekos', 'estado', [['UZB', 'resto'], N('AFG', 'Jawzjan', 'Faryab')]],
  ['Bengalíes', 'estado', [['BGD', 'resto'], N('IND', 'West Bengal', 'Tripura')]]
]
// Nación mayoritaria de cada Estado: ocupa lo que no tenga ya otro pueblo (va al final para eso).
// Mismo nombre en varios países = un solo pueblo repartido entre ellos.
const NACIONES = {
  // Europa
  DEU: 'Alemanes', AUT: 'Austriacos', CHE: 'Suizos', LIE: 'Liechtensteinianos', LUX: 'Luxemburgueses', NLD: 'Neerlandeses', BEL: 'Belgas', GBR: 'Ingleses', ITA: 'Italianos', SMR: 'Sanmarinenses', VAT: 'Italianos', MCO: 'Monegascos', MLT: 'Malteses',
  DNK: 'Daneses', NOR: 'Noruegos', SWE: 'Suecos', FIN: 'Finlandeses', ISL: 'Islandeses', EST: 'Estonios', LVA: 'Letones', LTU: 'Lituanos', POL: 'Polacos', CZE: 'Checos', SVK: 'Eslovacos', HUN: 'Húngaros',
  ROU: 'Rumanos', MDA: 'Moldavos', BGR: 'Búlgaros', GRC: 'Griegos', CYP: 'Grecochipriotas', CYN: 'Turcochipriotas', SVN: 'Eslovenos', HRV: 'Croatas', BIH: 'Bosníacos', SRB: 'Serbios', MNE: 'Montenegrinos', MKD: 'Macedonios', ALB: 'Albaneses', KOS: 'Albaneses',
  UKR: 'Ucranianos', BLR: 'Bielorrusos', RUS: 'Rusos', GEO: 'Georgianos', ARM: 'Armenios', AZE: 'Azerbaiyanos', TUR: 'Turcos',
  // Asia
  KAZ: 'Kazajos', UZB: 'Uzbekos', TKM: 'Turcomanos', KGZ: 'Kirguises', TJK: 'Tayikos', AFG: 'Afganos', IRN: 'Persas', IRQ: 'Árabes iraquíes', SYR: 'Árabes sirios', LBN: 'Libaneses', ISR: 'Judíos israelíes', JOR: 'Jordanos',
  SAU: 'Saudíes', YEM: 'Yemeníes', OMN: 'Omaníes', ARE: 'Emiratíes', QAT: 'Cataríes', BHR: 'Bareiníes', KWT: 'Kuwaitíes',
  PAK: 'Pakistaníes', IND: 'Indios', NPL: 'Nepalíes', BTN: 'Butaneses', BGD: 'Bengalíes', LKA: 'Cingaleses', MDV: 'Maldivos',
  CHN: 'Chinos han', TWN: 'Taiwaneses', MNG: 'Mongoles', KOR: 'Coreanos', PRK: 'Coreanos', JPN: 'Japoneses',
  MMR: 'Bamar', THA: 'Tailandeses', LAO: 'Laosianos', KHM: 'Jemeres', VNM: 'Vietnamitas', MYS: 'Malayos', SGP: 'Singapurenses', BRN: 'Bruneanos', IDN: 'Indonesios', TLS: 'Timorenses', PHL: 'Filipinos',
  // Oceanía
  AUS: 'Australianos', NZL: 'Neozelandeses', PNG: 'Papúes', FJI: 'Fiyianos', SLB: 'Salomonenses', VUT: 'Vanuatuenses', WSM: 'Samoanos', TON: 'Tonganos', KIR: 'Kiribatianos', TUV: 'Tuvaluanos', NRU: 'Nauruanos', MHL: 'Marshaleses', FSM: 'Micronesios', PLW: 'Palauanos',
  // África
  MAR: 'Marroquíes', DZA: 'Argelinos', TUN: 'Tunecinos', LBY: 'Libios', EGY: 'Egipcios', SDN: 'Sudaneses', SDS: 'Sursudaneses', ERI: 'Eritreos', ETH: 'Etíopes', DJI: 'Yibutianos', SOL: 'Somalilandeses', KEN: 'Kenianos', UGA: 'Ugandeses', TZA: 'Tanzanos', RWA: 'Ruandeses', BDI: 'Burundeses',
  MRT: 'Mauritanos', SEN: 'Senegaleses', GMB: 'Gambianos', GNB: 'Guineanos (Bisáu)', GIN: 'Guineanos', SLE: 'Sierraleoneses', LBR: 'Liberianos', CIV: 'Marfileños', GHA: 'Ghaneses', TGO: 'Togoleses', BEN: 'Beninenses', BFA: 'Burkineses', MLI: 'Malienses', NER: 'Nigerinos', NGA: 'Nigerianos', TCD: 'Chadianos', CPV: 'Caboverdianos',
  CMR: 'Cameruneses', CAF: 'Centroafricanos', GNQ: 'Ecuatoguineanos', GAB: 'Gaboneses', COG: 'Congoleños', COD: 'Congoleños (RDC)', STP: 'Santotomenses', AGO: 'Angoleños', ZMB: 'Zambianos', MWI: 'Malauíes', MOZ: 'Mozambiqueños', ZWE: 'Zimbabuenses', NAM: 'Namibios', BWA: 'Botsuanos', ZAF: 'Sudafricanos', LSO: 'Basotos', SWZ: 'Suazis', MDG: 'Malgaches', COM: 'Comorenses', MUS: 'Mauricianos', SYC: 'Seychellenses',
  // América
  USA: 'Estadounidenses', CAN: 'Canadienses', MEX: 'Mexicanos', GTM: 'Guatemaltecos', BLZ: 'Beliceños', HND: 'Hondureños', SLV: 'Salvadoreños', NIC: 'Nicaragüenses', CRI: 'Costarricenses', PAN: 'Panameños', CUB: 'Cubanos', HTI: 'Haitianos', DOM: 'Dominicanos', JAM: 'Jamaicanos', BHS: 'Bahameños', TTO: 'Trinitenses',
  BRB: 'Barbadenses', GRD: 'Granadinos', VCT: 'Sanvicentinos', LCA: 'Santalucenses', DMA: 'Dominiqueses', ATG: 'Antiguanos', KNA: 'Sancristobaleños', COL: 'Colombianos', VEN: 'Venezolanos', GUY: 'Guyaneses', SUR: 'Surinameses', ECU: 'Ecuatorianos', PER: 'Peruanos', BOL: 'Bolivianos', BRA: 'Brasileños', PRY: 'Paraguayos', URY: 'Uruguayos', ARG: 'Argentinos', CHL: 'Chilenos'
}
const conNacion = new Set(PUEBLOS.filter(p => p[1] === 'estado').flatMap(p => p[2].filter(([pais, fn]) => fn === 'resto' || prov.filter(f => f.properties.adm0_a3 === pais).every(f => fn(f.properties))).map(s => s[0])))
const porNombre = {}
for (const [pais, nombre] of Object.entries(NACIONES)) if (!conNacion.has(pais)) (porNombre[nombre] ||= []).push([pais, 'resto'])
for (const [nombre, sel] of Object.entries(porNombre)) PUEBLOS.push([nombre, 'estado', sel])
const usadas = new Set(), pueblos = []
for (const [nombre, tipo, sel] of PUEBLOS) {
  const fs_ = sel.flatMap(([pais, fn]) => prov.filter(f => f.geometry && f.properties.adm0_a3 === pais && (fn === 'resto' ? !usadas.has(f) && !ULTRAMAR.includes(f.properties.region) && !ULTRAMAR.includes(f.properties.name) && f.properties.name !== 'Ceuta' && f.properties.name !== 'Melilla' : fn(f.properties))))
  const faltan = sel.filter(([pais, fn]) => fn !== 'resto' && !prov.some(f => f.properties.adm0_a3 === pais && fn(f.properties)))
  if (faltan.length) console.log('PUEBLO SIN PROVINCIAS', nombre, faltan.map(f => f[0]))
  if (!fs_.length) continue
  fs_.forEach(f => usadas.add(f))
  let r = topology({ r: fc(fs_) }, 1e5); r = presimplify(r); r = simplify(r, quantile(r, tipo === 'estado' ? 0.04 : 0.15)) // cuantil bajo = más simplificado; las naciones de Estado son grandes y se ven de lejos
  const g = merge(r, r.objects.r.geometries)
  // Sin islotes diminutos: no se ven y pesan
  const area = a => { let t = 0; for (let i = 0, j = a.length - 1; i < a.length; j = i++) t += a[j][0] * a[i][1] - a[i][0] * a[j][1]; return Math.abs(t / 2) }
  const sup = p => area(p[0]), mayor = Math.max(...g.coordinates.map(sup))
  g.coordinates = g.coordinates.filter(p => sup(p) >= Math.min(0.05, mayor)).map(p => p.map(a => a.map(c => c.map(v => +v.toFixed(2)))))
  const xs = g.coordinates.flat(2)
  pueblos.push({ type: 'Feature', properties: { nombre, tipo, paises: [...new Set(fs_.map(f => f.properties.adm0_a3))], caja: [Math.min(...xs.map(c => c[0])), Math.min(...xs.map(c => c[1])), Math.max(...xs.map(c => c[0])), Math.max(...xs.map(c => c[1]))] }, geometry: g })
}
// Minorías importantes (src/pueblos-minorias.js): rayas diagonales recortadas a sus provincias, con el tipo del pueblo para que tengan su color
const tipoDe = Object.fromEntries(pueblos.map(f => [f.properties.nombre, f.properties.tipo]))
const rayas = []
for (const m of MINORIAS) {
  // un pueblo que solo es minoría (sin zona propia) lleva su tipo en la lista
  if (!tipoDe[m.pueblo] && !m.tipo) { console.log('MINORÍA DE UN PUEBLO QUE NO ESTÁ EN EL MAPA', m.pueblo); continue }
  const zona = prov.filter(f => f.geometry && f.properties.adm0_a3 === m.pais && ((m.provincias || []).includes(f.properties.name) || (m.regiones || []).includes(f.properties.region)) && !(m.sin || []).includes(f.properties.name)).flatMap(f => multi(f.geometry))
  if (!zona.length) { console.log('MINORÍA SIN PROVINCIAS', m.pueblo, m.donde); continue }
  const xs = zona.flat(2), x0 = Math.min(...xs.map(c => c[0])), x1 = Math.max(...xs.map(c => c[0])), y0 = Math.min(...xs.map(c => c[1])), y1 = Math.max(...xs.map(c => c[1]))
  const paso = 0.25, ancho = 0.08, bandas = []
  for (let c = x0 - y1; c < x1 - y0; c += paso) bandas.push([[[y0 + c, y0], [y1 + c, y1], [y1 + c + ancho, y1], [y0 + c + ancho, y0], [y0 + c, y0]]])
  const g = pc.intersection(pc.union(...zona.map(p => [p])), bandas).map(p => p.map(a => a.map(c => c.map(v => +v.toFixed(3)))))
  if (g.length) rayas.push({ type: 'Feature', properties: { nombre: m.pueblo, tipo: tipoDe[m.pueblo] || m.tipo, minoria: 1, paises: [m.pais], caja: [x0, y0, x1, y1] }, geometry: { type: 'MultiPolygon', coordinates: g } })
}
// Las rayas van primero en el archivo para que, al buscar un pueblo por nombre, gane su zona principal; se dibujan encima con fill-sort-key
escribir('pueblos', fc([...rayas, ...pueblos]))

// Rótulos estirados y curvados: una letra por punto, siguiendo el eje del territorio
const R = 180 / Math.PI
const px = ([x, y]) => [(x + 180) / 360 * 512, (1 - Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, y)) / R / 2)) / Math.PI) / 2 * 512]
const ll = ([x, y]) => [x / 512 * 360 - 180, (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * y / 512))) - Math.PI / 2) * R]
const area = a => { let s = 0; for (let i = 0, j = a.length - 1; i < a.length; j = i++) s += (a[j][0] * a[i][1] - a[i][0] * a[j][1]); return Math.abs(s / 2) }
const CORTO = { X_SOC: 0, MMR: 'Myanmar', USA: 'Estados Unidos', GBR: 'Reino Unido', RUS: 'Rusia', CHN: 'China', COD: 'R. D. Congo', COG: 'Congo', CAF: 'Centroáfrica', ARE: 'Emiratos Árabes', BIH: 'Bosnia', PRK: 'Corea del Norte', KOR: 'Corea del Sur', ZAF: 'Sudáfrica', CZE: 'Chequia', SAH: 'Sáhara Occidental', CYN: 'Chipre del Norte', PSX: 'Palestina', TWN: 'Taiwán', SAU: 'Arabia Saudí', X_UCR: 0, X_CRI: 0, X_GOL: 0, X_AA: 'Rakáin' }
function rotular(nombre, lista = unidades.values()) {
const letras = []
for (const u of lista) {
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
// Rótulos de la vista «Pueblos», con el mismo estilo que los de los países
escribir('rotulos-pueblos', rotular(u => u.id, pueblos.map(f => ({ id: f.properties.nombre, g: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates }))))
// Un juego de rótulos por idioma, con los nombres de public/data/idioma-XX.json (scripts/idiomas.mjs)
for (const lg of ['ca', 'en', 'fr', 'de', 'pt', 'it']) {
  const f = `public/data/idioma-${lg}.json`
  if (!fs.existsSync(f)) continue
  const { t, paises } = JSON.parse(fs.readFileSync(f))
  escribir('rotulos-' + lg, rotular(u => CORTO[u.id] ? t[CORTO[u.id]] || paises[u.id] || CORTO[u.id] : paises[u.id] || t[u.nombre] || u.nombre))
}

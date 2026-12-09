// Banderas de todos los territorios del mapa y de las regiones con ficha: public/data/banderas.json
// Cada territorio lleva una o varias: la suya (Wikidata, P41) o, si no tiene, la de quien lo controla.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'

const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties)
const regiones = JSON.parse(fs.readFileSync('public/data/regiones.json')).features.map(f => f.properties)
const https = s => s.replace('http://', 'https://')

// Territorios cuya bandera no es la de su ficha de Natural Earth. Valores: QID o id de otro territorio del mapa.
const MANUAL = {
  PSX: ['Q219060'], SAH: ['Q40362'], X_SOC: ['MAR'], X_UCR: ['RUS'], X_CRI: ['Q15966495'], X_ABJ: ['Flag of the Republic of Abkhazia.svg'], X_OSE: ['Q23427'], X_TRA: ['Q907112'],
  X_GOL: ['ISR'], X_FAR: ['SDN'], X_HUT: ['YEM'], X_LNA: ['LBY'], CNM: ['Q1065'], KAS: ['IND'], KAB: ['KAZ', 'RUS'], USG: ['USA'], WSB: ['GBR'], ESB: ['GBR'],
  BRI: ['BRA'], SPI: ['ARG', 'CHL'], SCR: ['CHN', 'PHL'], BJN: ['COL'], SER: ['COL'], BRT: [], ATA: ['Flag of the Antarctic Treaty.svg']
}
// Archivo de Commons: cuando Wikidata no la tiene
const commons = n => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(n)
const ARCHIVO = { 'Flandes': 'Flag of Flanders.svg', 'Papúa Occidental': 'Morning Star flag.svg', 'Cabinda': 'Flag of Cabinda.svg' }
// Regiones con bandera propia, por su artículo en la Wikipedia en inglés
const REG = {
  'Cataluña': 'Catalonia', 'País Vasco': 'Basque Country (autonomous community)', 'Galicia': 'Galicia (Spain)', 'Cerdeña': 'Sardinia', 'Sicilia': 'Sicily', 'Baviera': 'Bavaria', 'Alberta': 'Alberta', 'Bougainville': 'Autonomous Region of Bougainville', 'Gagauzia': 'Gagauzia', 'Karakalpakistán': 'Karakalpakstan', 'Texas': 'Texas', 'Hawái': 'Hawaii', 'Canarias': 'Canary Islands', 'Andalucía': 'Andalusia', 'Córcega': 'Corsica', 'Bretaña': 'Brittany (administrative region)',
  'Escocia': 'Scotland', 'Gales': 'Wales', 'Flandes': 'Flanders', 'Véneto': 'Veneto', 'Tirol del Sur': 'South Tyrol', 'República Srpska': 'Republika Srpska',
  'Kurdistán iraquí': 'Kurdistan Region', 'Quebec': 'Quebec', 'Chechenia': 'Chechnya', 'Tigray': 'Tigray Region', 'Amhara': 'Amhara Region',
  'Norte de Malí (Azawad)': 'Azawad', 'Rakáin': 'Rakhine State', 'Kachin': 'Kachin State', 'Shan': 'Shan State', 'Cabo Delgado': 'Cabo Delgado Province',
  'Baluchistán': 'Balochistan, Pakistan', 'Jaiber Pastunjuá': 'Khyber Pakhtunkhwa', 'Papúa Occidental': 'Western New Guinea'
}

const qids = [...new Set([...us.map(u => u.qid), ...Object.values(MANUAL).flat()].filter(q => /^Q\d+$/.test(q || '')))]
const F = {}
for (const b of await sparql(`SELECT ?x ?f WHERE { VALUES ?x { ${qids.map(q => 'wd:' + q).join(' ')} } ?x p:P41 ?s. ?s ps:P41 ?f; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?fin } }`))
  F[b.x.value.split('/').pop()] ??= https(b.f.value)
const R = {}
for (const b of await sparql(`SELECT ?t ?f WHERE { VALUES ?t { ${Object.values(REG).map(t => JSON.stringify(t) + '@en').join(' ')} } ?a schema:about ?x; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t. ?x p:P41 ?s. ?s ps:P41 ?f; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?fin } }`))
  R[b.t.value] ??= https(b.f.value)

const U = Object.fromEntries(us.map(u => [u.id, u]))
const propia = id => F[U[id]?.qid]
const sal = {}
for (const u of us) {
  const m = MANUAL[u.id]
  const l = m ? m.map(v => /^Q\d+$/.test(v) ? F[v] : /\.svg$/.test(v) ? commons(v) : propia(v)) : [propia(u.id) || propia(u.sov)]
  sal[u.id] = l.filter(Boolean)
  if (!sal[u.id].length && u.id !== 'BRT') console.log('SIN BANDERA', u.id, u.nombre)
}
for (const r of regiones) if (REG[r.nombre]) { const b = R[REG[r.nombre]] || (ARCHIVO[r.nombre] && commons(ARCHIVO[r.nombre])); if (b) sal['region:' + r.nombre] = [b]; else console.log('SIN BANDERA', r.nombre) }
fs.writeFileSync('public/data/banderas.json', JSON.stringify(sal))
console.log(Object.keys(sal).length, 'territorios con bandera')

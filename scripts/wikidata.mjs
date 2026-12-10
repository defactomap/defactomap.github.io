// Líderes, capital, población... de todos los países desde Wikidata. Se puede lanzar a diario.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'
const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id)
const V = `VALUES ?p { ${us.map(u => 'wd:' + u.qid).join(' ')} }`, ET = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "es,ca,en,mul". }'
const cargo = P => sparql(`SELECT ?p ?x ?xLabel ?img ?ini ?muerte ?partido ?partidoLabel WHERE { ${V} ?p p:${P} ?s. ?s ps:${P} ?x; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?fin } OPTIONAL { ?s pq:P580 ?ini } OPTIONAL { ?x wdt:P18 ?img } OPTIONAL { ?x wdt:P570 ?muerte } OPTIONAL { ?x p:P102 ?m. ?m ps:P102 ?partido; a wikibase:BestRank. FILTER NOT EXISTS { ?m pq:P582 ?f2 } } ${ET} }`)
const uno = (P, l) => sparql(`SELECT ?p ?v ${l ? '?vLabel' : ''} WHERE { ${V} ?p wdt:${P} ?v. ${l ? ET : ''} }`)
const datos = {}; const por = Object.fromEntries(us.map(u => ['http://www.wikidata.org/entity/' + u.qid, u.id]))
for (const u of us) datos[u.id] = {}
const https = s => s?.replace('http://', 'https://')
for (const [k, P] of [['estado', 'P35'], ['gobierno', 'P6']]) for (const b of await cargo(P)) {
  // A veces Wikidata tarda en quitar del cargo a quien ha muerto (Myint Swe, Myanmar, 2025): no se muestra
  if (b.muerte) { console.log('Fallecido, no se muestra:', b.xLabel.value); continue }
  const d = datos[por[b.p.value]], n = { q: b.x.value.split('/').pop(), nombre: b.xLabel.value, foto: https(b.img?.value), desde: b.ini?.value?.slice(0, 10), partido: b.partidoLabel?.value, partidoId: b.partido?.value.split('/').pop() }
  // Jefaturas compartidas (Andorra, San Marino, Bosnia): se guardan todas
  if (k === 'estado' && !(d.estados ??= []).some(e => e.nombre === n.nombre)) d.estados.push(n)
  if (!d[k] || (n.desde || '') > (d[k].desde || '')) d[k] = n
}
for (const [k, P, l] of [['capital', 'P36', 1], ['poblacion', 'P1082'], ['pib', 'P2131'], ['sistema', 'P122', 1], ['bandera', 'P41']])
  for (const b of await uno(P, l)) { const d = datos[por[b.p.value]]; d[k] ??= l ? b.vLabel.value : k === 'bandera' ? https(b.v.value) : Math.round(+b.v.value) }
for (const d of Object.values(datos)) if (d.estados?.length < 2) delete d.estados
for (const e of datos.AND.estados || []) e.cargo = e.nombre === datos.FRA.estado?.nombre ? 'Copríncipe, por la presidencia de Francia' : 'Copríncipe, por el obispado de Urgel'
// Correcciones a mano mientras Wikidata no esté al día (revisar de vez en cuando si siguen haciendo falta)
// Myanmar: Min Aung Hlaing es presidente desde julio de 2024 (en funciones, y elegido por el parlamento tras las elecciones de 2025-2026);
// la Constitución de 2008 une la jefatura de Estado y la de Gobierno
if (datos.MMR && (!datos.MMR.estado || datos.MMR.estado.nombre === datos.MMR.gobierno?.nombre || !datos.MMR.estado.desde || datos.MMR.estado.desde < '2024-07-22')) {
  const m = datos.MMR.gobierno?.q === 'Q3462649' ? datos.MMR.gobierno : null
  if (m) { m.desde = '2024-07-22'; datos.MMR.estado = { ...m } }
}
// Esuatini: Mbabane es la capital administrativa; Lobamba, la legislativa y real (Wikipedia)
if (datos.SWZ) datos.SWZ.capital = 'Mbabane'
for (const e of datos.SMR.estados || []) e.cargo = 'Capitanía regente'
for (const e of datos.BIH.estados || []) e.cargo = 'Presidencia colegiada'
// Si Wikidata responde a medias, es mejor conservar los datos de ayer
const con = k => Object.values(datos).filter(d => d[k]).length
if (con('estado') < 180 || con('gobierno') < 175 || con('capital') < 180) throw new Error('Datos incompletos: no se guardan')
fs.writeFileSync('public/data/paises.json', JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), paises: datos }))
const v = Object.values(datos); console.log(v.length, 'países;', v.filter(d => d.estado).length, 'con jefe de Estado;', v.filter(d => d.gobierno).length, 'con jefe de Gobierno')
for (const k of ['ESP', 'FRA', 'DEU', 'JPN', 'KOS']) console.log(k, JSON.stringify(datos[k]))

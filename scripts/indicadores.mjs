// Datos demográficos y militares de cada país: public/data/indicadores.json
// Cifras: Banco Mundial (último año con dato). Alianzas: Wikidata (miembro de, P463). Armas nucleares: lista fija.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'

const IND = {
  poblacion: ['SP.POP.TOTL', 'Población', 'personas', 'demografia'],
  densidad: ['EN.POP.DNST', 'Densidad', 'hab./km²', 'demografia'],
  fecundidad: ['SP.DYN.TFRT.IN', 'Hijos por mujer', 'hijos', 'demografia'],
  esperanza: ['SP.DYN.LE00.IN', 'Esperanza de vida', 'años', 'demografia'],
  mayores: ['SP.POP.65UP.TO.ZS', 'Mayores de 65 años', '%', 'demografia'],
  urbana: ['SP.URB.TOTL.IN.ZS', 'Población urbana', '%', 'demografia'],
  migrantes: ['SM.POP.TOTL.ZS', 'Nacidos en el extranjero', '%', 'demografia'],
  pibpc: ['NY.GDP.PCAP.CD', 'PIB por habitante', '$', 'demografia'],
  gastopib: ['MS.MIL.XPND.GD.ZS', 'Gasto militar', '% del PIB', 'militar'],
  gasto: ['MS.MIL.XPND.CD', 'Gasto militar', '$', 'militar'],
  efectivos: ['MS.MIL.TOTL.P1', 'Efectivos de las fuerzas armadas', 'personas', 'militar']
}
const us = JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries.map(g => g.properties)
const ids = new Set(us.map(u => u.id))
const espera = ms => new Promise(r => setTimeout(r, ms))

const paises = {}
for (const [k, [codigo]] of Object.entries(IND)) {
  let datos
  for (let i = 0; i < 4 && !datos; i++) {
    const r = await fetch(`https://api.worldbank.org/v2/country/all/indicator/${codigo}?format=json&mrnev=1&per_page=400`)
    if (r.ok) datos = (await r.json())[1]
    else await espera(5000)
  }
  if (!datos) throw new Error('Banco Mundial sin respuesta: ' + codigo)
  let n = 0
  for (const d of datos) if (d.value != null && ids.has(d.countryiso3code)) { (paises[d.countryiso3code] ??= {})[k] = [+d.value.toPrecision(4), +d.date]; n++ }
  console.log(k, n, 'países')
  await espera(800)
}

// Alianzas militares y bloques, por su artículo en la Wikipedia en inglés
const BLOQUES = { OTAN: 'NATO', OTSC: 'Collective Security Treaty Organization', UE: 'European Union', OCS: 'Shanghai Cooperation Organisation', BRICS: 'BRICS', ASEAN: 'ASEAN', 'Liga Árabe': 'Arab League', 'Unión Africana': 'African Union' }
const porTitulo = Object.fromEntries(Object.entries(BLOQUES).map(([k, t]) => [t, k]))
const porQ = Object.fromEntries(us.filter(u => u.qid).map(u => [u.qid, u.id]))
for (const b of await sparql(`SELECT ?p ?t WHERE { VALUES ?t { ${Object.values(BLOQUES).map(t => JSON.stringify(t) + '@en').join(' ')} } ?a schema:about ?o; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t.
  ?p p:P463 ?s. ?s ps:P463 ?o. FILTER NOT EXISTS { ?s pq:P582 ?fin } }`)) {
  const id = porQ[b.p.value.split('/').pop()]
  if (id) { const l = (paises[id] ??= {}).bloques ??= []; const k = porTitulo[b.t.value]; if (!l.includes(k)) l.push(k) }
}
// Potencias nucleares (SIPRI). Israel no lo reconoce oficialmente.
const NUCLEAR = { USA: 'Declarada', RUS: 'Declarada', CHN: 'Declarada', FRA: 'Declarada', GBR: 'Declarada', IND: 'Declarada', PAK: 'Declarada', PRK: 'Declarada', ISR: 'No declarada' }
for (const [id, v] of Object.entries(NUCLEAR)) (paises[id] ??= {}).nuclear = v

const fecha = new Date().toISOString().slice(0, 10)
fs.writeFileSync('public/data/indicadores.json', JSON.stringify({ fecha, ind: Object.fromEntries(Object.entries(IND).map(([k, [c, n, u, g]]) => [k, { n, u, g, c }])), bloques: Object.keys(BLOQUES), paises }))
console.log(Object.keys(paises).length, 'países con datos;', Object.values(paises).filter(p => p.bloques).length, 'en algún bloque')

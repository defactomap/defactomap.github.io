// Poderes de facto que no son el gobierno reconocido. Los nombres, fotos y fallecimientos salen de Wikidata;
// quién ocupa cada cargo, la sede y los apoyos están fijados a mano y hay que revisarlos.
import fs from 'node:fs'
import { sparql } from './sparql.mjs'
const F = {
  X_LNA: { tipo: 'Administración rival, con sede en el este', sede: 'Bengasi', fuerza: 'Ejército Nacional Libio', apoyos: 'Rusia, Emiratos Árabes Unidos y Egipto', rival: 'Gobierno de Unidad Nacional, en Trípoli', lideres: [['Q2298768', 'Mando del Ejército Nacional Libio', 'Jalifa Haftar'], ['Q118903129', 'Jefatura del Gobierno del este', 'Osama Hammad'], ['Q17485808', 'Presidencia de la Cámara de Representantes', 'Aguila Saleh'], ['Q116754004', 'Segundo mando del Ejército']] },
  X_HUT: { tipo: 'Movimiento armado que gobierna el noroeste', sede: 'Saná', fuerza: 'Ansar Alá (hutíes)', apoyos: 'Irán', rival: 'Consejo de Liderazgo Presidencial, en Adén', lideres: [['Q2558262', 'Liderazgo de Ansar Alá'], ['Q52156087', 'Presidencia del Consejo Político Supremo'], ['Q136026273', 'Jefatura de Gobierno en funciones']] },
  X_FAR: { tipo: 'Fuerza paramilitar con gobierno paralelo', sede: 'Nyala', fuerza: 'Fuerzas de Apoyo Rápido', apoyos: 'Emiratos Árabes Unidos, según la ONU y varios gobiernos; el país lo niega', rival: 'Fuerzas Armadas de Sudán', lideres: [['Q63145660', 'Mando de las FAR'], ['Q4664790', 'Aliado, al frente del SPLM-N']] },
  X_ABJ: { tipo: 'Estado de facto', sede: 'Sujumi', fuerza: 'Fuerzas propias y tropas rusas', apoyos: 'Rusia', rival: 'Georgia', lideres: [['Q4152132', 'Presidencia']], pais: 'Q23334' },
  X_OSE: { tipo: 'Estado de facto', sede: 'Tsjinval', fuerza: 'Fuerzas propias y tropas rusas', apoyos: 'Rusia', rival: 'Georgia', lideres: [], pais: 'Q23427' },
  X_TRA: { tipo: 'Estado de facto', sede: 'Tiráspol', fuerza: 'Fuerzas propias y tropas rusas', apoyos: 'Rusia', rival: 'Moldavia', lideres: [], pais: 'Q907112' },
  // cargos: nombre del cargo que se lee del territorio, si no es una presidencia o jefatura de gobierno corriente
  X_CRI: { tipo: 'Anexionada por Rusia en 2014', sede: 'Simferópol', fuerza: 'Fuerzas Armadas de Rusia', rival: 'Ucrania', lideres: [], pais: 'Q15966495', cargos: { P35: 'Jefatura de la república', P6: 'Presidencia del Consejo de Ministros' } },
  X_UCR: { tipo: 'Cuatro regiones que Rusia declaró anexionadas en 2022', fuerza: 'Fuerzas Armadas de Rusia', rival: 'Ucrania', lideres: [['Q16514790', 'Donetsk, jefatura impuesta por Rusia'], ['Q43590358', 'Lugansk, jefatura impuesta por Rusia'], ['Q12080634', 'Zaporiyia, jefatura impuesta por Rusia'], ['Q2650738', 'Jersón, jefatura impuesta por Rusia']] },
  SAH: { tipo: 'República Árabe Saharaui Democrática, reconocida por parte de los países', sede: 'Tifariti; administración en Rabuni (Argelia)', fuerza: 'Frente Polisario', apoyos: 'Argelia', rival: 'Marruecos', lideres: [], pais: 'Q40362' },
  X_SOC: { tipo: 'Ocupado por Marruecos desde 1975', sede: 'El Aaiún', fuerza: 'Fuerzas Armadas Reales de Marruecos', apoyos: 'Estados Unidos, Francia e Israel respaldan su soberanía', rival: 'Frente Polisario, apoyado por Argelia', lideres: [] },
  X_AA: { tipo: 'Guerrilla étnica que gobierna casi todo el estado', fuerza: 'Ejército de Arakán', rival: 'Junta militar de Myanmar', lideres: [['Q23760967', 'Mando supremo del Ejército de Arakán'], ['Q70280477', 'Segundo mando']] },
  X_GOL: { tipo: 'Ocupados en 1967 y anexionados por Israel en 1981', fuerza: 'Fuerzas de Defensa de Israel', rival: 'Siria', lideres: [] }
}
const ids = Object.values(F).flatMap(f => f.lideres.map(l => l[0]))
const q = `SELECT ?x ?xLabel ?xDescription ?muerte ?img ?cargoLabel ?ini ?fin WHERE { VALUES ?x { ${ids.map(i => 'wd:' + i).join(' ')} } OPTIONAL { ?x wdt:P570 ?muerte } OPTIONAL { ?x wdt:P18 ?img } OPTIONAL { ?x p:P39 ?s. ?s ps:P39 ?cargo. OPTIONAL { ?s pq:P580 ?ini } OPTIONAL { ?s pq:P582 ?fin } } SERVICE wikibase:label { bd:serviceParam wikibase:language "es,ca,en,mul". } }`
const P = {}
for (const b of await sparql(q)) {
  const id = b.x.value.split('/').pop()
  const p = P[id] ??= { nombre: b.xLabel.value, foto: b.img?.value.replace('http://', 'https://'), muerte: b.muerte?.value.slice(0, 10), cargos: new Set() }
  if (b.cargoLabel) p.cargos.add(`${b.cargoLabel.value} ${b.ini?.value.slice(0, 10) || '?'}→${b.fin?.value.slice(0, 10) || ''}`)
}
const sal = {}
for (const [k, f] of Object.entries(F)) {
  const { cargos, ...resto } = f
  sal[k] = { ...resto, lideres: f.lideres.filter(([i]) => P[i] && !P[i].muerte).map(([i, cargo, n]) => ({ q: i, nombre: n || P[i].nombre, foto: P[i].foto, cargo })) }
  for (const [i, cargo] of f.lideres) console.log(k, '|', cargo, '|', P[i]?.nombre, P[i]?.muerte ? 'FALLECIDO ' + P[i].muerte : '', P[i]?.foto ? '' : 'sin foto', '|', [...(P[i]?.cargos || [])].join('; '))
}
// En los Estados de facto, el cargo vigente se lee del propio territorio
const qs = Object.values(F).filter(f => f.pais).map(f => 'wd:' + f.pais).join(' ')
for (const [p, normal] of [['P35', 'Presidencia'], ['P6', 'Jefatura de Gobierno']]) {
  for (const b of await sparql(`SELECT ?e ?eLabel ?x ?xLabel ?img ?ini WHERE { VALUES ?e { ${qs} } ?e p:${p} ?s. ?s ps:${p} ?x; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?fin } OPTIONAL { ?s pq:P580 ?ini } OPTIONAL { ?x wdt:P18 ?img } SERVICE wikibase:label { bd:serviceParam wikibase:language "es,ca,en,mul". } } ORDER BY DESC(?ini)`)) {
    const k = Object.keys(F).find(k => F[k].pais === b.e.value.split('/').pop()), cargo = F[k].cargos?.[p] || normal
    console.log(k, b.eLabel.value, cargo, b.xLabel.value, b.ini?.value.slice(0, 10))
    if (!sal[k].lideres.some(l => l.cargo === cargo || l.nombre === b.xLabel.value)) sal[k].lideres.push({ q: b.x.value.split('/').pop(), nombre: b.xLabel.value, foto: b.img?.value.replace('http://', 'https://'), cargo, desde: b.ini?.value.slice(0, 10) })
  }
}
for (const l of sal.X_CRI.lideres) l.cargo += ', impuesta por Rusia'
fs.writeFileSync('public/data/facciones.json', JSON.stringify(sal))

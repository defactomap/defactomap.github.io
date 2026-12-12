// Grupos armados y autonomías que actúan dentro de un país. La clave es el nombre de la región en regiones.json.
// Nombres, fotos y fallecimientos salen de Wikidata; el resto es un borrador hecho a mano que hay que verificar.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'

// lideres: [QID o nombre, cargo, nombre preferido]. entidad: el cargo vigente se lee del propio territorio.
const G = {
  'Norte de Malí (Azawad)': { situacion: 'El FLA y el JNIM lanzaron una ofensiva conjunta en abril de 2026 y tomaron Kidal. El ejército la recuperó en octubre con ayuda rusa.', grupos: [
    { nombre: 'Frente de Liberación de Azawad (FLA)', meta: 'Autodeterminación de Azawad', lideres: [['Q28497466', 'Liderazgo', 'Alghabass Ag Intalla']] },
    { nombre: 'JNIM (Al Qaeda en el Sahel)', meta: 'Imponer un régimen islamista en el Sahel', lideres: [['Q25520', 'Emir', 'Iyad Ag Ghali']] },
    { nombre: 'Estado Islámico en el Sahel', meta: 'Extender el Estado Islámico en la región', lideres: [] }] },
  'Centro de Malí': { situacion: 'La Katiba Macina, integrada en el JNIM, actúa en las zonas rurales de Mopti y Segú.', grupos: [
    // Wikidata lo da por muerto en 2018, pero reapareció: por eso va por nombre y no por QID
    { nombre: 'JNIM (Al Qaeda en el Sahel)', meta: 'Imponer un régimen islamista en el Sahel', lideres: [['Q25520', 'Emir', 'Iyad Ag Ghali'], ['Amadou Koufa', 'Katiba Macina']] }] },
  'Norte y este de Burkina Faso': { situacion: 'Se estima que cerca del 30 % del país está bajo control yihadista. Hay más de dos millones de desplazados.', grupos: [
    { nombre: 'JNIM (Al Qaeda en el Sahel)', meta: 'Imponer un régimen islamista en el Sahel', fuerza: 'Incluye a Ansarul Islam', lideres: [['Q48774251', 'Liderazgo en Burkina Faso', 'Jafar Dicko']] },
    { nombre: 'Estado Islámico en el Sahel', meta: 'Extender el Estado Islámico en la región', lideres: [] }] },
  'Tillabéri y Tahoua': { situacion: 'Ataques yihadistas en la triple frontera con Malí y Burkina Faso.', grupos: [
    { nombre: 'Estado Islámico en el Sahel', meta: 'Extender el Estado Islámico en la región', lideres: [] },
    { nombre: 'JNIM (Al Qaeda en el Sahel)', meta: 'Imponer un régimen islamista en el Sahel', lideres: [['Q25520', 'Emir', 'Iyad Ag Ghali']] }] },
  'Diffa': { situacion: 'La insurgencia del lago Chad cruza la frontera desde Nigeria.', grupos: [
    { nombre: 'Estado Islámico en África Occidental (ISWAP)', meta: 'Extender el Estado Islámico en la cuenca del lago Chad', lideres: [] }] },
  'Sur y centro de Somalia': { situacion: 'Al Shabab controla una red discontinua de zonas rurales. El gobierno conserva las ciudades principales.', grupos: [
    { nombre: 'Al Shabab', meta: 'Derribar al gobierno federal e imponer un régimen islamista', apoyos: 'Rama de Al Qaeda en África Oriental', lideres: [['Q18161715', 'Emir', 'Ahmed Diriye']] }] },
  'Norte y este centroafricano': { situacion: 'La guerra sigue con menor intensidad. Dos de los grandes grupos, 3R y UPC, acordaron disolverse en julio de 2025.', grupos: [
    { nombre: 'Coalición de Patriotas por el Cambio (CPC)', meta: 'Derribar al gobierno de Bangui', lideres: [['Q57452', 'Coordinación, desde el exilio']] },
    { nombre: 'Azande Ani Kpi Gbe', meta: 'Milicia de autodefensa azande, en Haut-Mbomou', lideres: [] }] },
  'Alto Nilo, Jonglei y Unidad': { situacion: 'Los combates se reavivaron en Jonglei en diciembre de 2025, con Riek Machar detenido y juzgado por traición.', grupos: [
    { nombre: 'SPLM en la Oposición', meta: 'Liberar a Machar y disputar el poder a Salva Kiir', lideres: [['Q444994', 'Liderazgo, procesado por traición']] }] },
  'Kivu (M23)': { situacion: 'El M23 controla Goma y Bukavu desde principios de 2025.', grupos: [
    { nombre: 'Alianza Río Congo y M23', meta: 'Derribar o forzar a negociar al gobierno de Kinsasa', apoyos: 'Ruanda, según la ONU; Kigali lo niega', lideres: [['Q100388017', 'Coordinación política de la alianza'], ['Q16727488', 'Presidencia del M23'], ['Q247457', 'Mando militar del M23']] }] },
  'Rakáin': { situacion: 'El Ejército de Arakán domina la mayor parte del estado.', grupos: [
    { nombre: 'Ejército de Arakán', meta: 'Autogobierno del pueblo arakanés', lideres: [['Q23760967', 'Mando supremo'], ['Q70280477', 'Segundo mando']] }] },
  'Kachin': { situacion: 'La guerrilla kachin controla zonas fronterizas con China y minas de tierras raras.', grupos: [
    { nombre: 'Ejército para la Independencia Kachin', meta: 'Autonomía dentro de un Myanmar federal', lideres: [['Q52802460', 'Dirección de la organización']] }] },
  'Shan': { situacion: 'Varios ejércitos étnicos se reparten el estado, a veces enfrentados entre sí.', grupos: [
    { nombre: 'Ejército Unido del Estado Wa', meta: 'Mantener su territorio autónomo', apoyos: 'China', lideres: [['Q8925134', 'Liderazgo']] },
    { nombre: 'Ejército de la Alianza Democrática Nacional (Kokang)', meta: 'Control de la región de Kokang', apoyos: 'Vínculos con China', lideres: [['Q123357041', 'Mando']] },
    { nombre: "Ejército de Liberación Nacional Ta'ang", meta: "Autogobierno del pueblo ta'ang", lideres: [['Q28086116', 'Presidencia']] },
    { nombre: 'Consejo de Restauración del Estado Shan', meta: 'Autonomía shan', lideres: [['Q23304594', 'Liderazgo']] }] },
  'Kayin y Kayah': { situacion: 'Guerrillas karen y karenni combaten a la junta junto a la frontera tailandesa.', grupos: [
    { nombre: 'Unión Nacional Karen', meta: 'Autonomía karen en un Myanmar federal', lideres: [['Kwe Htoo Win', 'Presidencia']] },
    { nombre: 'Partido Progresista Nacional Karenni', meta: 'Autogobierno karenni', lideres: [['Khu Oo Reh', 'Presidencia']] }] },
  'Sureste kurdo': { situacion: 'El PKK anunció en mayo de 2025 su disolución y el fin de la lucha armada.', grupos: [
    { nombre: 'Partido de los Trabajadores de Kurdistán (PKK)', meta: 'Derechos y autonomía kurdos', lideres: [['Q191530', 'Fundador, encarcelado desde 1999'], ['Q611767', 'Mando militar'], ['Q616132', 'Dirección de la KCK'], ['Q25476922', 'Dirección de la KCK']] }] },
  'Kurdistán iraquí': { situacion: 'Región autónoma reconocida por la Constitución, con fuerzas propias y disputas con Bagdad por el petróleo y Kirkuk.', grupos: [
    { nombre: 'Gobierno Regional del Kurdistán', meta: 'Mantener y ampliar su autonomía', fuerza: 'Peshmerga', lideres: [['Nechirvan Barzani', 'Presidencia'], ['Masrour Barzani', 'Jefatura de Gobierno']] }] },
  'Baluchistán': { situacion: 'Insurgencia secesionista con ataques a fuerzas de seguridad e intereses chinos.', grupos: [
    { nombre: 'Ejército de Liberación de Baluchistán', meta: 'Independencia de Baluchistán', lideres: [['Bashir Zeb', 'Mando']] },
    { nombre: 'Frente de Liberación de Baluchistán', meta: 'Independencia de Baluchistán', lideres: [['Q4076852', 'Liderazgo', 'Allah Nazar Baloch']] }] },
  'Jaiber Pastunjuá': { situacion: 'Insurgencia yihadista en la frontera con Afganistán.', grupos: [
    { nombre: 'Tehrik-e-Taliban Pakistan', meta: 'Imponer un régimen islamista', apoyos: 'Refugio en Afganistán, según Pakistán y la ONU; los talibanes lo niegan', lideres: [['Q70794947', 'Emir']] }] },
  'Jammu y Cachemira': { situacion: 'Administrada por la India y reclamada por Pakistán. Actúan en ella grupos armados.', autoridad: 'Administración india', entidad: 'Q66278313', grupos: [
    { nombre: 'Lashkar-e-Taiba', meta: 'Unión de Cachemira a Pakistán', apoyos: 'Pakistán, según la India; Islamabad lo niega', lideres: [['Q2735272', 'Fundador, condenado en Pakistán']] }] },
  'Tigray': { situacion: 'El acuerdo de Pretoria cerró la guerra en 2022, con tensiones internas y con el gobierno federal desde entonces.', grupos: [
    { nombre: 'Frente de Liberación Popular de Tigray', meta: 'Autogobierno de Tigray', lideres: [['Q16728456', 'Presidencia del partido']] },
    { nombre: 'Administración provisional', lideres: [['Q9081451', 'Presidencia desde 2025']] }] },
  'Amhara': { situacion: 'Las milicias Fano combaten al ejército federal desde 2023.', grupos: [
    { nombre: 'Fano', meta: 'Defensa de los intereses amhara; sin mando único', lideres: [['Q130857739', 'Mando de una de las facciones'], ['Q3058057', 'Mando de una de las facciones']] }] },
  'Borno y Yobe': { situacion: 'Dos grupos yihadistas rivales actúan en torno al lago Chad.', grupos: [
    { nombre: 'Estado Islámico en África Occidental (ISWAP)', meta: 'Crear un Estado islamista', lideres: [] },
    { nombre: 'Boko Haram (JAS)', meta: 'Crear un Estado islamista', lideres: [] }] },
  'Cabo Delgado': { situacion: 'Insurgencia yihadista desde 2017 en una provincia rica en gas.', grupos: [
    { nombre: 'Estado Islámico de Mozambique', meta: 'Crear un Estado islamista', lideres: [] }] },
  'Papúa Occidental': { situacion: 'Insurgencia independentista de baja intensidad desde los años sesenta.', grupos: [
    { nombre: 'Ejército de Liberación Nacional de Papúa Occidental', meta: 'Independencia', lideres: [['Q109436745', 'Mando en Nduga']] },
    { nombre: 'Movimiento Unido de Liberación (ULMWP)', meta: 'Independencia por vía política', lideres: [['Q2562259', 'Liderazgo en el exilio']] }] },
  'Xinjiang': { situacion: 'Región autónoma bajo estricto control de Pekín. La ONU ha denunciado graves abusos contra los uigures; China lo niega.', autoridad: 'Gobierno regional', entidad: 'Q34800', grupos: [
    { nombre: 'Partido Comunista en Xinjiang', lideres: [['Q24834283', 'Secretaría del partido']] }] },
  'Tíbet': { situacion: 'Región autónoma bajo control de Pekín, con una administración en el exilio en la India.', autoridad: 'Gobierno regional', entidad: 'Q17269', grupos: [
    { nombre: 'Partido Comunista en el Tíbet', lideres: [['Q15939698', 'Secretaría del partido']] },
    { nombre: 'Administración Central Tibetana', meta: 'Autonomía real dentro de China', lideres: [['Q3374810', 'Sikyong, en el exilio'], ['Q17293', 'Líder espiritual']] }] },
  'Chechenia': { situacion: 'República rusa con un poder muy personalista y fuerzas propias leales a su líder.', autoridad: 'Gobierno de la república', entidad: 'Q5187', grupos: [] },
  'República Srpska': { situacion: 'Entidad serbia de Bosnia, con amenazas periódicas de secesión.', autoridad: 'Gobierno de la entidad', entidad: 'Q11196', grupos: [] },
  'Tirol del Sur': { situacion: 'Provincia autónoma de mayoría germanófona, con un movimiento secesionista minoritario.', autoridad: 'Gobierno provincial', entidad: 'Q15124', grupos: [] },
  'Chiapas zapatista': { situacion: 'Desde el levantamiento de 1994, las comunidades zapatistas se gobiernan solas: tienen sus propias autoridades, escuelas, salud y justicia, y rechazan los programas del gobierno. No es un territorio cerrado: conviven con pueblos no zapatistas y el ejército circula por la zona. En noviembre de 2023 el EZLN disolvió sus municipios autónomos y sus Juntas de Buen Gobierno, los sustituyó por gobiernos autónomos locales y cerró los caracoles a los visitantes por la violencia de los cárteles.', grupos: [
    { nombre: 'Ejército Zapatista de Liberación Nacional (EZLN)', meta: 'Autonomía de las comunidades indígenas zapatistas', lideres: [['Subcomandante Moisés', 'Portavoz y mando del EZLN'], ['Subcomandante Galeano (antes Marcos)', 'Portavoz']] }] },
}

const regiones = JSON.parse(fs.readFileSync('public/data/regiones.json')).features.map(f => f.properties)
for (const k of Object.keys(G)) if (!regiones.some(r => r.nombre === k)) throw new Error('No existe la región ' + k)
console.log('Sin ficha:', regiones.filter(r => !G[r.nombre] && r.tipo !== 'politico').map(r => r.nombre).join(', ') || 'ninguna')

const https = s => s?.replace('http://', 'https://')
const ids = [...new Set(Object.values(G).flatMap(r => r.grupos.flatMap(g => g.lideres.map(l => l[0]))).filter(i => /^Q\d+$/.test(i)))]
const P = {}
for (const b of await sparql(`SELECT ?x ?xLabel ?muerte ?img WHERE { VALUES ?x { ${ids.map(i => 'wd:' + i).join(' ')} } OPTIONAL { ?x wdt:P570 ?muerte } OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} }`))
  P[b.x.value.split('/').pop()] ??= { nombre: b.xLabel.value, foto: https(b.img?.value), muerte: b.muerte?.value }

const E = {}
const ents = Object.values(G).filter(r => r.entidad).map(r => 'wd:' + r.entidad).join(' ')
for (const [p, cargo] of [['P35', 'Presidencia'], ['P6', 'Jefatura de Gobierno']])
  for (const b of await sparql(`SELECT ?e ?x ?xLabel ?img ?ini WHERE { VALUES ?e { ${ents} } ?e p:${p} ?s. ?s ps:${p} ?x; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?fin } OPTIONAL { ?s pq:P580 ?ini } OPTIONAL { ?x wdt:P18 ?img } ${ETIQUETAS} } ORDER BY DESC(?ini)`)) {
    const l = E[b.e.value.split('/').pop()] ??= []
    if (!l.some(x => x.cargo === cargo)) l.push({ nombre: b.xLabel.value, foto: https(b.img?.value), desde: b.ini?.value.slice(0, 10), cargo })
  }
for (const l of E.Q66278313 || []) if (l.cargo === 'Presidencia') l.cargo = 'Gobernación, nombrada por Nueva Delhi'

const sal = {}
for (const [k, r] of Object.entries(G)) {
  const grupos = r.grupos.map(g => ({ ...g, lideres: g.lideres.filter(([i]) => !P[i]?.muerte).map(([i, cargo, n]) => ({ nombre: n || P[i]?.nombre || i, foto: P[i]?.foto, cargo })) }))
  if (r.entidad) grupos.unshift({ nombre: r.autoridad, lideres: E[r.entidad] || [] })
  sal[k] = { situacion: r.situacion, grupos }
  console.log(k, '|', grupos.map(g => g.nombre + ': ' + g.lideres.map(l => l.nombre + (l.foto ? '' : '*')).join(', ')).join(' | '))
}
fs.writeFileSync('public/data/grupos.json', JSON.stringify(sal))

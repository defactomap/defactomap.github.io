// Movimientos secesionistas: motivos, y partidos u organizaciones con su ideología y sus líderes.
// Partidos y personas se escriben con su título en la Wikipedia inglesa; de ahí salen el QID, el nombre,
// la ideología (P1142 y P1387), la foto y, si no se dan líderes a mano, el presidente actual (P488).
// Motivos, posturas y cargos son un borrador hecho a mano que hay que verificar.
import fs from 'node:fs'
import { sparql, ETIQUETAS } from './sparql.mjs'

// [título o nombre, tipo, postura, líderes a mano [[título, cargo]]]
const M = {
  'Cataluña': { motivos: ['Identidad nacional propia, con lengua y cultura catalanas', 'Déficit fiscal: Cataluña aporta al Estado más de lo que recibe', 'Recorte del Estatuto de autonomía por el Tribunal Constitucional en 2010', 'Respuesta del Estado al referéndum del 1 de octubre de 2017'], e: [
    ['Junts per Catalunya', 'Partido', 'Independencia', [['Carles Puigdemont', 'Presidencia del partido']], { ideo: ['Centre-right politics', 'Catalan nationalism'] }],
    ['Republican Left of Catalonia', 'Partido', 'Independencia', [['Oriol Junqueras', 'Presidencia del partido']]],
    ['Popular Unity Candidacy', 'Partido', 'Independencia'],
    ['Catalan Alliance', 'Partido', 'Independencia', [['Sílvia Orriols', 'Presidencia del partido']]],
    ['Catalan National Assembly', 'Organización', 'Independencia'],
    ['Òmnium Cultural', 'Organización', 'Autodeterminación']] },
  'País Vasco': { motivos: ['Identidad nacional vasca y lengua propia, el euskera', 'Derecho a decidir: reclamación de un referéndum', 'Tradición de autogobierno: fueros y concierto económico'], e: [
    ['EH Bildu', 'Partido', 'Independencia'],
    ['Basque Nationalist Party', 'Partido', 'Más autogobierno, sin pedir la independencia inmediata', [['Aitor Esteban', 'Presidencia del partido']]]] },
  'Galicia': { motivos: ['Identidad y lengua gallegas', 'Sensación de abandono económico y despoblación'], e: [
    ['Galician Nationalist Bloc', 'Partido', 'Soberanía de Galicia']] },
  'Canarias': { motivos: ['Lejanía de la Península e insularidad', 'Pasado colonial y origen guanche, reivindicados por el independentismo', 'Paro y dependencia del turismo'], e: [
    ['Ahora Canarias', 'Partido', 'Independencia', null, { ideo: ['Left-wing politics', 'Canarian nationalism'] }]] },
  'Córcega': { motivos: ['Identidad y lengua corsas', 'Muerte de Yvan Colonna en prisión en 2022, que desató protestas', 'Reclamación de una autonomía con poder legislativo'], e: [
    ['Femu a Corsica', 'Partido', 'Autonomía', [['Gilles Simeoni', 'Presidencia del Consejo Ejecutivo de Córcega']]],
    ['Corsica Libera', 'Partido', 'Independencia', [['Jean-Guy Talamoni', 'Liderazgo']]]] },
  'Bretaña': { motivos: ['Identidad celta y lengua bretona', 'Reclamación de reunificar Bretaña con el Loira Atlántico'], e: [
    ['Breton Democratic Union', 'Partido', 'Autonomía']] },
  'Escocia': { motivos: ['Identidad nacional escocesa', 'Brexit: el 62 % de Escocia votó seguir en la UE en 2016', 'Gobiernos de Londres que Escocia no votó', 'Recursos del mar del Norte'], e: [
    ['Scottish National Party', 'Partido', 'Independencia'],
    ['Scottish Greens', 'Partido', 'Independencia'],
    ['Alba Party', 'Partido', 'Independencia']] },
  'Gales': { motivos: ['Identidad y lengua galesas', 'Menos inversión y salarios más bajos que la media británica', 'Desafección tras el Brexit'], e: [
    ['Plaid Cymru', 'Partido', 'Independencia', [['Rhun ap Iorwerth', 'Liderazgo']]],
    ['YesCymru', 'Organización', 'Independencia']] },
  'Irlanda del Norte': { motivos: ['Reunificación de Irlanda, dividida en 1921', 'Identidad nacionalista irlandesa', 'Brexit: Irlanda del Norte votó seguir en la UE', 'El Acuerdo de Viernes Santo permite un referéndum de unificación'], e: [
    ['Sinn Féin', 'Partido', 'Unión con Irlanda', [['Mary Lou McDonald', 'Presidencia del partido'], ["Michelle O'Neill", 'Ministra principal de Irlanda del Norte']]],
    ['Social Democratic and Labour Party', 'Partido', 'Unión con Irlanda', [['Claire Hanna', 'Liderazgo']]]] },
  'Flandes': { motivos: ['Identidad y lengua neerlandesas', 'Transferencias fiscales de Flandes a Valonia', 'Mayorías políticas distintas de las de Valonia'], e: [
    ['New Flemish Alliance', 'Partido', 'Confederalismo, con la independencia como meta final', [['Valerie Van Peel', 'Presidencia del partido'], ['Bart De Wever', 'Primer ministro de Bélgica']]],
    ['Vlaams Belang', 'Partido', 'Independencia']] },
  'Véneto': { motivos: ['Residuo fiscal: el Véneto aporta mucho más de lo que recibe', 'Identidad heredera de la República de Venecia', 'Referéndum de autonomía de 2017: 98 % a favor, con un 57 % de participación'], e: [] },
  'Tirol del Sur': { motivos: ['Población germanófona anexionada por Italia en 1919', 'Reunificación con el Tirol austriaco'], e: [
    ['South Tyrolean Freedom', 'Partido', 'Autodeterminación y unión con Austria', [['Sven Knoll', 'Liderazgo']]],
    ['Die Freiheitlichen', 'Partido', 'Autodeterminación']] },
  'República Srpska': { motivos: ['Identidad serbia y rechazo al Estado central bosnio', 'Rechazo a la autoridad del Alto Representante internacional', 'Aspiración a unirse a Serbia'], e: [
    ['Alliance of Independent Social Democrats', 'Partido', 'Secesión de Bosnia', [['Milorad Dodik', 'Presidencia del partido']]]] },
  'Quebec': { motivos: ['Defensa del francés en una Norteamérica anglófona', 'Identidad nacional quebequesa', 'Constitución de 1982, que Quebec nunca firmó'], e: [
    ['Parti Québécois', 'Partido', 'Independencia'],
    ['Bloc Québécois', 'Partido', 'Independencia']] },
  'Cerdeña': { motivos: ['Identidad y lengua sardas', 'Insularidad y bases militares en la isla'], e: [
    ['Sardinian Action Party', 'Partido', 'Autonomía']] },
  'Sicilia': { motivos: ['Menor desarrollo económico que el norte de Italia', 'Tradición autonomista: estatuto especial desde 1946'], e: [
    ['Siciliani Liberi', 'Partido', 'Independencia']] },
  'Alberta': { motivos: ['Transferencias federales: Alberta aporta mucho más de lo que recibe', 'Políticas climáticas federales que afectan al petróleo y al gas', 'Sentimiento de alienación del oeste frente a Ottawa'], e: [
    ['Republican Party of Alberta', 'Partido', 'Independencia', null, { nombre: 'Partido Republicano de Alberta', ideo: ['Right-wing politics'] }], ['Alberta separatism', 'Organización', 'Referéndum de independencia', null, { nombre: 'Alberta Prosperity Project' }]] },
  'Bougainville': { motivos: ['Referéndum de 2019: el 97,7 % votó por la independencia', 'Guerra civil de 1988-1998 por la mina de Panguna', 'Identidad cercana a las vecinas Islas Salomón'], e: [
    ['Autonomous Bougainville Government', 'Gobierno', 'Independencia', [['Ishmael Toroama', 'Presidencia de Bougainville']]]] },
  'Gagauzia': { motivos: ['Identidad túrquica y uso del ruso', 'Rechazo a una posible unión de Moldavia con Rumanía', 'Orientación prorrusa frente al gobierno proeuropeo'], e: [
    ['Gobierno de Gagauzia', 'Gobierno', 'Autodeterminación si Moldavia pierde su independencia', [['Evghenia Guțul', 'Gobernadora elegida en 2023, condenada en 2025']]]] },
  'Groenlandia': { motivos: ['Identidad inuit y pasado colonial danés', 'Riqueza minera que podría financiar la independencia', 'Presión de Estados Unidos, que quiere hacerse con la isla'], e: [
    ['Democrats (Greenland)', 'Partido', 'Independencia gradual', [['Jens-Frederik Nielsen', 'Primer ministro de Groenlandia']]],
    ['Naleraq', 'Partido', 'Independencia rápida'],
    ['Inuit Ataqatigiit', 'Partido', 'Independencia gradual', [['Múte Bourup Egede', 'Liderazgo']]]] },
  'Nueva Caledonia': { motivos: ['Reivindicación del pueblo kanak, colonizado por Francia en 1853', 'Reforma del censo electoral de 2024, que provocó graves disturbios', 'Control del níquel'], e: [
    ['Kanak and Socialist National Liberation Front', 'Partido', 'Independencia', [['Christian Tein', 'Presidencia']]],
    ['Caledonian Union', 'Partido', 'Independencia']] },
  'Puerto Rico': { motivos: ['Relación colonial: territorio sin voto en el Congreso de EE. UU.', 'Junta de Supervisión Fiscal impuesta por Washington en 2016', 'Identidad nacional puertorriqueña'], e: [
    ['Puerto Rican Independence Party', 'Partido', 'Independencia', [['Rubén Berríos', 'Presidencia del partido'], ['Juan Dalmau', 'Secretaría general']]]] },
  'Kurdistán iraquí': { motivos: ['Identidad nacional kurda', 'Persecución bajo Sadam Husein, incluida la campaña de Anfal', 'Disputas con Bagdad por el petróleo y Kirkuk', 'Referéndum de 2017: 92,7 % a favor de la independencia'], e: [
    ['Kurdistan Democratic Party', 'Partido', 'Independencia a largo plazo', [['Masoud Barzani', 'Presidencia del partido'], ['Nechirvan Barzani', 'Presidencia de la región']]],
    ['Patriotic Union of Kurdistan', 'Partido', 'Autonomía', [['Bafel Talabani', 'Presidencia del partido']]]] },
  'Baviera': { motivos: ['Identidad y tradición bávaras: fue un reino hasta 1918', 'Aportación al reparto financiero entre estados federados'], e: [
    ['Bavaria Party', 'Partido', 'Independencia']] },
  'Texas': { motivos: ['Historia como república independiente (1836-1845)', 'Rechazo al gobierno federal'], e: [
    ['Texas Nationalist Movement', 'Organización', 'Independencia']] },
  'Islas Feroe': { motivos: ['Identidad y lengua feroesas', 'Autonomía amplia, con pesca y recursos propios', 'Dependencia de la subvención danesa'], e: [
    ['Republic (Faroe Islands)', 'Partido', 'Independencia']] },
  'Andalucía': { motivos: ['Identidad andaluza', 'Paro y renta por debajo de la media española'], e: [
    ['Nación Andaluza', 'Partido', 'Independencia']] },
  'Sureste kurdo': { motivos: ['Identidad y lengua kurdas, restringidas durante décadas', 'Conflicto armado con el PKK desde 1984'], e: [] },
  'Xinjiang': { motivos: ['Identidad uigur, de lengua túrquica y religión musulmana', 'Represión y vigilancia masivas', 'Inmigración han'], e: [] },
  'Tíbet': { motivos: ['Identidad, religión y lengua tibetanas', 'Incorporación a China en 1950 y exilio del Dalái Lama en 1959', 'Control religioso y cultural de Pekín'], e: [] },
  'Chechenia': { motivos: ['Identidad chechena', 'Guerras con Rusia de 1994-1996 y 1999-2009'], e: [] },
  'Papúa Occidental': { motivos: ['Incorporación a Indonesia en 1969 con una consulta muy cuestionada', 'Identidad melanesia', 'Inmigración y explotación minera'], e: [] },
  'Jammu y Cachemira': { motivos: ['Mayoría musulmana en un territorio disputado desde 1947', 'Fin de la autonomía especial en 2019'], e: [] },
  'Baluchistán': { motivos: ['Identidad baluche', 'Explotación de gas y minerales sin beneficio local', 'Desapariciones forzadas atribuidas al Estado'], e: [] },
  'Tigray': { motivos: ['Guerra de 2020-2022 con el gobierno federal', 'Identidad tigriña y autonomía étnica'], e: [] },
  'Rakáin': { motivos: ['Identidad arakanesa y antiguo reino de Arakán', 'Guerra contra la junta militar'], e: [] },
  'Kachin': { motivos: ['Identidad kachin', 'Control de recursos como el jade'], e: [] },
  'Shan': { motivos: ['Promesa de autonomía del Acuerdo de Panglong de 1947', 'Diversidad étnica del estado'], e: [] },
  'Kayin y Kayah': { motivos: ['Lucha karen desde 1949, una de las más largas del mundo', 'Ofensivas del ejército contra la población civil'], e: [] },
  'Chiapas zapatista': { motivos: ['Pobreza y marginación de los pueblos indígenas de Chiapas', 'Levantamiento armado del 1 de enero de 1994, el día que entró en vigor el TLCAN', 'Incumplimiento de los Acuerdos de San Andrés de 1996 sobre derechos indígenas'], e: [
    ['Zapatista Army of National Liberation', 'Organización', 'Autonomía indígena', [['Subcomandante Marcos', 'Portavoz, hoy como Subcomandante Galeano']]]] },
  'Hawái': { motivos: ['Derrocamiento de la monarquía hawaiana en 1893', 'Identidad nativa hawaiana'], e: [
    ['Hawaiian sovereignty movement', 'Organización', 'Soberanía hawaiana']] },
  'Ambazonia': { motivos: ['Marginación de la minoría anglófona de Camerún', 'Imposición del francés en tribunales y escuelas, que provocó protestas en 2016'], e: [
    ['Ambazonia Interim Government', 'Gobierno', 'Independencia', [['Sisiku Julius Ayuk Tabe', 'Presidencia, encarcelado desde 2018']]]] },
  'Biafra': { motivos: ['Identidad igbo', 'Recuerdo de la guerra de Biafra (1967-1970)', 'Marginación del sureste de Nigeria'], e: [
    ['Indigenous People of Biafra', 'Organización', 'Independencia', [['Nnamdi Kanu', 'Liderazgo, condenado a cadena perpetua en 2025']]]] },
  'Cabinda': { motivos: ['Enclave separado del resto de Angola', 'Petróleo, con escaso beneficio local', 'Tratado de Simulambuco de 1885 con Portugal'], e: [
    ['Front for the Liberation of the Enclave of Cabinda', 'Organización', 'Independencia']] },
  'Karakalpakistán': { motivos: ['Identidad karakalpaka', 'Intento de suprimir su autonomía en 2022, con protestas reprimidas', 'Desastre del mar de Aral'], e: [] },
  'Patani': { motivos: ['Identidad malaya y musulmana en una Tailandia budista', 'Antiguo sultanato de Patani, anexionado en 1909'], e: [
    ['Barisan Revolusi Nasional', 'Organización', 'Independencia', null, { ideo: ['Malay nationalism', 'Islamism'] }]] },
  'Kurdistán iraní': { motivos: ['Identidad kurda', 'Represión, también de las protestas de 2022 tras la muerte de Mahsa Amini'], e: [
    ['Democratic Party of Iranian Kurdistan', 'Partido', 'Autonomía en un Irán federal', [['Mustafa Hijri', 'Liderazgo']]],
    ['Kurdistan Free Life Party', 'Partido', 'Autonomía'],
    ['Komala', 'Partido', 'Autonomía', null, { ideo: ['Socialism'] }]] },
  'Norte de Malí (Azawad)': { motivos: ['Identidad tuareg', 'Abandono del norte por parte de Bamako', 'Rebeliones repetidas desde 1963'], e: [] }
}

const regiones = JSON.parse(fs.readFileSync('public/data/regiones.json')).features.map(f => f.properties.nombre)
const unidades = Object.values(JSON.parse(fs.readFileSync('public/data/unidades.json')).objects.u.geometries).map(g => g.properties.nombre)
for (const k of Object.keys(M)) if (!regiones.includes(k) && !unidades.includes(k)) throw new Error('No existe la región ' + k)

// Títulos de la Wikipedia inglesa → QID
const titulos = [...new Set(Object.values(M).flatMap(r => r.e.flatMap(([n, , , ls, op]) => [n, ...(ls || []).map(l => l[0]), ...(op?.ideo || [])])))]
const Q = {}
for (let i = 0; i < titulos.length; i += 50) {
  const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=' + encodeURIComponent(titulos.slice(i, i + 50).join('|'))
  const j = await (await fetch(u, { headers: { 'user-agent': 'map-data-script/0.1' } })).json()
  const red = Object.fromEntries([...(j.query.normalized || []), ...(j.query.redirects || [])].map(r => [r.from, r.to]))
  const pq = Object.fromEntries(Object.values(j.query.pages).map(p => [p.title, p.pageprops?.wikibase_item]))
  for (const t of titulos.slice(i, i + 50)) { let x = t; while (red[x]) x = red[x]; if (pq[x]) Q[t] = pq[x] }
}
const https = s => s?.replace('http://', 'https://')
const VAL = qs => `VALUES ?x { ${qs.map(q => 'wd:' + q).join(' ')} }`
const ents = [...new Set(Object.values(M).flatMap(r => r.e.map(e => Q[e[0]]).filter(Boolean)))]

// Entidades: nombre, ideología y presidente actual
const N = {}, IDEO = {}, PRES = {}
for (const b of await sparql(`SELECT ?x ?xLabel WHERE { ${VAL(ents)} ${ETIQUETAS} }`)) N[b.x.value.split('/').pop()] = b.xLabel.value
for (const P of ['P1142', 'P1387'])
  for (const b of await sparql(`SELECT ?x ?v WHERE { ${VAL(ents)} ?x wdt:${P} ?v }`)) { const l = IDEO[b.x.value.split('/').pop()] ??= []; const v = b.v.value.split('/').pop(); if (!l.includes(v)) l.push(v) }
for (const b of await sparql(`SELECT ?x ?c WHERE { ${VAL(ents)} ?x p:P488 ?s. ?s ps:P488 ?c; a wikibase:BestRank. FILTER NOT EXISTS { ?s pq:P582 ?f } }`)) (PRES[b.x.value.split('/').pop()] ??= []).push(b.c.value.split('/').pop())

// Personas: nombre, foto y fallecimiento
const personas = [...new Set([...Object.values(M).flatMap(r => r.e.flatMap(e => (e[3] || []).map(l => Q[l[0]]))), ...Object.values(PRES).flat()].filter(Boolean))]
const P = {}
for (const b of await sparql(`SELECT ?x ?xLabel ?img ?muerte WHERE { ${VAL(personas)} OPTIONAL { ?x wdt:P18 ?img } OPTIONAL { ?x wdt:P570 ?muerte } ${ETIQUETAS} }`))
  P[b.x.value.split('/').pop()] ??= { nombre: b.xLabel.value, foto: https(b.img?.value), muerte: b.muerte?.value }
const ideos = [...new Set([...Object.values(IDEO).flat(), ...Object.values(M).flatMap(r => r.e.flatMap(e => (e[4]?.ideo || []).map(t => Q[t]))).filter(Boolean)])]
const NI = {}
// Solo las que tienen nombre en castellano, y sin repetir la propia postura secesionista ni rasgos secundarios
const FUERA = /^(independentismo|separatismo|movimiento por la soberanía|feminismo|pacifismo|humanismo|democracia directa|sionismo|independencia|linguistic|unionismo|partido atrapalotodo)/i
for (const b of await sparql(`SELECT ?x ?l WHERE { ${VAL(ideos)} ?x rdfs:label ?l FILTER(LANG(?l) = "es") }`)) if (!FUERA.test(b.l.value)) NI[b.x.value.split('/').pop()] = b.l.value
const vivo = q => !P[q]?.muerte

const sal = {}
for (const [k, r] of Object.entries(M)) {
  const entidades = r.e.map(([n, tipo, postura, ls, op = {}]) => {
    const q = Q[n]
    const lideres = ls ? ls.filter(([t]) => vivo(Q[t])).map(([t, cargo]) => ({ nombre: P[Q[t]]?.nombre || t, foto: P[Q[t]]?.foto, cargo }))
      : (PRES[q] || []).filter(vivo).slice(0, 2).map(p => ({ nombre: P[p]?.nombre || p, foto: P[p]?.foto, cargo: 'Presidencia' }))
    // Las ideologías: primero la posición (P1142), luego hasta tres más, sin repetir el propio secesionismo
    const ideologia = [...new Set([...(IDEO[q] || []), ...(op.ideo || []).map(t => Q[t])].map(i => NI[i]).filter(Boolean))].slice(0, 4)
    return { nombre: op.nombre || N[q] || n, tipo, postura, ideologia, lideres }
  })
  sal[k] = { motivos: r.motivos, entidades }
  console.log(k, '|', entidades.map(e => e.nombre + ' [' + e.ideologia.join(', ') + '] ' + e.lideres.map(l => l.nombre + (l.foto ? '' : '*')).join(', ')).join(' | '))
}
const sinQ = titulos.filter(t => !Q[t])
if (sinQ.length) console.log('Sin Wikidata:', sinQ.join(', '))
fs.writeFileSync('public/data/movimientos.json', JSON.stringify(sal))
// Para scripts/idiomas.mjs: nombres de partidos e ideologías en cada idioma
fs.mkdirSync('data-src', { recursive: true })
fs.writeFileSync('data-src/movimientos-q.json', JSON.stringify([...ents, ...ideos]))

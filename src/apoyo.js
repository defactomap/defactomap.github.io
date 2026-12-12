// Apoyo a la independencia en cada región, en %. Cifras leídas en Wikipedia el 9/12/2026, que cita cada encuesta.
const W = 'https://en.wikipedia.org/wiki/'
export const APOYO = {
  'Cataluña': { si: 45, no: 51, fecha: 'junio de 2026', quien: 'Centre d\'Estudis d\'Opinió', url: W + 'Opinion_polling_on_Catalan_independence' },
  'País Vasco': { si: 24, no: 37, fecha: '2026', quien: 'Gobierno Vasco (Sociómetro)', nota: 'El resto dice que depende de las circunstancias o no contesta. En noviembre de 2024 la misma encuesta daba un 19 % a favor y un 43 % en contra. El 39 % se siente tan vasco como español y el 18 %, solo vasco.', url: W + 'Basque_nationalism' },
  'Galicia': { tema: 'Preferencia por seguir en España', si: 80.2, etiqueta: 'prefieren seguir en España', contra: true, corto: 'Seguir en España: 80,2 % (2020)', fecha: '2020', quien: 'Centro de Investigaciones Sociológicas (CIS)', nota: 'Es el porcentaje que prefiere seguir formando parte de España; no hay una cifra publicada de apoyo a la independencia. El BNG, donde conviven partidarios de la independencia y de una confederación, obtuvo el 31,3 % en las elecciones de 2024, pero su voto no equivale a apoyo a la independencia.', url: W + 'Galician_nationalism' },
  'Canarias': { si: 3.4, fecha: '2021', quien: 'UNED', nota: 'Coalición Canaria y Nueva Canarias son nacionalistas, no independentistas. Hubo una organización armada independentista, el MPAIAC, en los años setenta.', url: W + 'Canarian_nationalism' },
  'Córcega': { si: 15, fecha: 'octubre de 2026', quien: 'Ifop para Régions et Peuples Solidaires', nota: 'Encuesta telefónica a 516 residentes (28 sept.-3 oct. 2026). En 2009 la independencia rondaba el 7 %. El 64 % de quienes votarían en un referéndum apoyaría el estatuto de autonomía.', url: 'https://www.ici.fr/corse/autonomie-de-la-corse-64-des-electeurs-voteraient-oui-a-un-referendum-selon-un-sondage-ifop-7075048' },
  'Bretaña': { si: 18, fecha: '2013', quien: 'Encuesta citada por Wikipedia', url: W + 'Breton_nationalism' },
  'Escocia': { si: 46, no: 45, fecha: 'noviembre de 2026', quien: 'Ipsos', nota: 'Las encuestas de octubre daban entre un 41 % y un 49 % a favor.', url: W + 'Opinion_polling_on_Scottish_independence' },
  'Gales': { si: 26, no: 51, fecha: 'agosto de 2026', quien: 'Survation', nota: 'Encargada por YesCymru, favorable a la independencia. YouGov daba un 20 % en septiembre.', url: W + 'Opinion_polling_on_Welsh_independence' },
  'Irlanda del Norte': { tema: 'Apoyo a la unión con Irlanda', si: 42, no: 46, fecha: 'octubre de 2026', quien: 'LucidTalk', nota: 'Otros sondeos recientes dan en torno al 36 % a favor.', url: W + 'Opinion_polling_on_a_United_Ireland' },
  'Flandes': { si: 37, fecha: 'diciembre de 2019', quien: 'Le Soir y RTL', url: W + 'Flemish_Movement' },
  'Véneto': { si: 48, no: 47, fecha: 'septiembre de 2016', quien: 'Demos & Pi (Osservatorio sul Nord Est)', nota: 'Nueve puntos menos que en 2015. Al preguntar qué entendían por independencia, solo el 12 % quería un Estado separado de Italia; el 25 % pensaba en más autonomía. Las encuestas recientes miden la autonomía (75 % a favor), no la independencia.', url: 'http://www.demos.it/a01301.php' },
  'Tirol del Sur': { si: 46, fecha: '2013', quien: 'Karmasin', nota: 'Mide el apoyo a separarse de Italia entre toda la población. Entre germanófonos y ladinos era del 54 %.', url: W + 'South_Tyrolean_independence_movement' },
  'República Srpska': { si: 41, no: 33, fecha: 'diciembre de 2021', quien: 'National Democratic Institute', url: W + 'Secession_of_Republika_Srpska' },
  'Quebec': { si: 32, no: 68, fecha: 'mayo de 2026', quien: 'Léger', nota: 'Sin contar indecisos. Es anterior a las elecciones de 2026.', url: W + 'Quebec_sovereignty_movement' },
  'Cerdeña': { si: 45, fecha: 'octubre de 2014', quien: 'Demos & Pi', nota: 'Una encuesta de 2012 de las universidades de Cagliari y Edimburgo daba el 41 %.', url: W + 'Sardinian_nationalism' },
  'Sicilia': { si: 44, fecha: 'octubre de 2014', quien: 'Demos & Pi', nota: 'Cifra citada en el artículo de Wikipedia sobre el nacionalismo véneto.', url: W + 'Venetian_nationalism' },
  'Alberta': { tema: 'Referéndum para iniciar el proceso de independencia', si: 25.1, no: 74.9, fecha: '19 de octubre de 2026', quien: 'Referéndum no vinculante', etiqueta: 'a favor de iniciarlo', nota: 'Votaron unos 2,08 millones de personas. «En contra» es la opción de seguir siendo una provincia de Canadá.', url: W + '2026_Alberta_independence_referendum' },
  'Bougainville': { si: 97.7, no: 2.3, fecha: 'diciembre de 2019', quien: 'Referéndum no vinculante', nota: 'El parlamento de Papúa Nueva Guinea rechazó el resultado el 2 de diciembre de 2026. Los líderes de Bougainville proponen la independencia para 2030.', url: W + '2019_Bougainvillean_independence_referendum' },
  'Gagauzia': { si: 98.9, fecha: 'febrero de 2014', quien: 'Referéndum local', nota: 'Preguntaba por el derecho a declarar la independencia si Moldavia perdiera la suya o se uniera a Rumanía. Moldavia lo declaró ilegal. La zona marcada es aproximada: solo el distrito de Comrat.', url: W + 'Gagauzia' },
  'Groenlandia': { si: 84, no: 9, fecha: '2025', quien: 'Encuesta citada por Wikipedia', nota: 'En 2017, el 78 % se oponía si la independencia suponía perder nivel de vida.', url: W + 'Greenlandic_independence' },
  'Nueva Caledonia': { si: 46.7, no: 53.3, fecha: 'octubre de 2020', quien: 'Referéndum', nota: 'En 2018 el sí obtuvo el 43,3 %. En el tercer referéndum (2021), boicoteado por los independentistas, bajó al 3,5 %. En 2024 hubo graves disturbios.', url: W + 'New_Caledonia' },
  'Puerto Rico': { tema: 'Independencia en el referéndum de estatus', si: 11.8, fecha: 'noviembre de 2024', quien: 'Referéndum no vinculante', etiqueta: 'votó independencia', nota: 'Ganó la opción de ser un estado de EE. UU. (58,6 %); la libre asociación obtuvo el 29,6 %.', url: W + 'Puerto_Rico_status_referendums' },
  'Kurdistán iraquí': { si: 92.7, no: 7.3, fecha: 'septiembre de 2017', quien: 'Referéndum', nota: 'No es una encuesta: votó el 72 % del censo y Bagdad no reconoció el resultado.', url: W + '2017_Kurdistan_Region_independence_referendum' },
  'Baviera': { si: 32, fecha: '2017', quien: 'YouGov', nota: 'El Partido de Baviera, que defiende la independencia, no tiene escaños en el parlamento regional desde 1966.', url: W + 'Bavarian_nationalism' },
  'Texas': { si: 33, no: 39, fecha: 'febrero de 2024', quien: 'Redfield & Wilton Strategies', nota: 'El Texas Nationalist Movement presentó en 2024 más de 140.000 firmas para votar la secesión. En 2016, Public Policy Polling daba un 26 % a favor y un 59 % en contra.', url: W + 'Texas_secession_movements' },
  'Islas Feroe': { si: 41, fecha: 'septiembre de 2026', quien: 'Spyr para Kringvarp Føroya (KVF)', nota: 'Pregunta parecida a la del referéndum de 1946. Ante opciones concretas de futuro, el 30 % elige separarse de Dinamarca y el 13 % mantener el estatus actual. Una encuesta de Spyr de 2023, encargada por el independentista Tjóðveldi, daba un 60 %.', url: 'https://www.dailynorthern.com/31715/faroese-independence-vote-still-divides-opinion-80-years-on/' }
}
// Lugares con un movimiento secesionista o autonomista del que no tengo ninguna encuesta fiable
// Lugares con un movimiento activo del que no hay encuestas fiables: se explica por qué se incluyen
const SIN = {
  'Andalucía': 'Hay organizaciones independentistas activas, como Nación Andaluza y la Asamblea Nacional de Andalucía, pero sin escaños. No hay encuestas sobre independencia; en 2025, el 83,7 % se declaraba muy o bastante orgulloso de ser español (Fundación Centro de Estudios Andaluces).',
  'Sureste kurdo': 'Cuatro décadas de insurgencia del PKK, que anunció su disolución en 2025, y partidos prokurdos con millones de votos. En Turquía no se publican encuestas sobre independencia.',
  'Xinjiang': 'Movimientos uigures en el exilio y una represión masiva documentada por la ONU. No se pueden hacer encuestas libres.',
  'Tíbet': 'Gobierno tibetano en el exilio, en Dharamsala, que pide una autonomía real más que la independencia. No se pueden hacer encuestas libres.',
  'Chechenia': 'Dos guerras de independencia (1994-1996 y 1999-2009). Hoy hay un gobierno de Ichkeria en el exilio y batallones chechenos que combaten en Ucrania. Bajo Kadírov no se pueden hacer encuestas libres.',
  'Papúa Occidental': 'Guerrilla independentista activa y protestas frecuentes. Indonesia no permite encuestas sobre la cuestión.',
  'Jammu y Cachemira': 'Insurgencia desde 1989 y territorio reclamado por India y Pakistán. No hay encuestas recientes y fiables sobre la independencia.',
  'Baluchistán': 'Insurgencia armada secesionista con ataques frecuentes. No hay encuestas fiables.',
  'Tigray': 'Guerra con el gobierno etíope entre 2020 y 2022; algunos sectores piden la independencia. No hay encuestas.',
  'Rakáin': 'El Ejército de Arakán controla casi todo el estado en plena guerra civil. Pide autogobierno; no hay encuestas.',
  'Kachin': 'Guerrilla que controla parte del estado. Pide autonomía en un Myanmar federal más que la independencia; no hay encuestas.',
  'Shan': 'Varios ejércitos étnicos controlan territorio. La mayoría pide autonomía en un Myanmar federal; no hay encuestas.',
  'Kayin y Kayah': 'Guerrillas karen y karenni que controlan territorio. Piden autonomía en un Myanmar federal; no hay encuestas.',
  'Chiapas zapatista': 'Comunidades indígenas que se gobiernan solas desde 1994. Piden autonomía, no independencia; no hay encuestas.',
  'Hawái': 'Movimiento por la soberanía hawaiana, que cuestiona el derrocamiento del reino en 1893 y la anexión a EE. UU. Va de la autonomía indígena a la independencia; no hay encuestas fiables.',
  'Ambazonia': 'Guerra secesionista desde 2017 en las regiones anglófonas de Camerún; las milicias controlan zonas rurales. No hay encuestas.',
  'Biafra': 'El IPOB pide la independencia de Biafra, que ya se proclamó entre 1967 y 1970. Su líder, Nnamdi Kanu, ha sido juzgado en Nigeria. No hay encuestas fiables.',
  'Cabinda': 'El FLEC lucha desde 1975 por la independencia de este enclave petrolero, separado del resto de Angola. No hay encuestas.',
  'Karakalpakistán': 'República autónoma. En 2022 hubo protestas con decenas de muertos cuando Uzbekistán intentó quitarle el derecho a separarse por referéndum. No se pueden hacer encuestas libres.',
  'Patani': 'Insurgencia malaya musulmana desde 2004 en el sur de Tailandia, con miles de muertos. No hay encuestas sobre la independencia.',
  'Kurdistán iraní': 'Partidos kurdos armados con bases en Irak y grandes protestas en 2022. No se pueden hacer encuestas libres.',
  'Norte de Malí (Azawad)': 'El FLA reclama la autodeterminación y combate en el norte; en 2012 se proclamó la independencia de Azawad. No hay encuestas.'
}
for (const [n, porque] of Object.entries(SIN)) APOYO[n] = { sin: true, porque }

import { t, lengua } from './idioma.js'
const antiguo = f => new Date().getFullYear() - +f.match(/\d{4}/)[0] >= 4
const n = v => ['en'].includes(lengua) ? String(v) : String(v).replace('.', ',')
export const resumenApoyo = nombre => { const a = APOYO[nombre]; return a?.sin ? t('sin encuestas fiables') : a?.corto ? a.corto : a?.si ? `${n(a.si)}${a.hasta ? '-' + a.hasta : ''} % ${a.etiqueta || t('a favor')} (${a.quien}, ${a.fecha.match(/\d{4}/)[0]})` : '' }
export function bloqueApoyo(nombre) {
  const a = APOYO[nombre]
  if (!a) return ''
  if (a.sin) return `<section><h3>${t('Apoyo a la independencia')}</h3><p class="sub">${t('Sin encuestas fiables que pueda citar.')}</p>` + (a.porque ? `<p class="porque"><b>${t('Por qué se incluye:')}</b> ${a.porque}</p>` : '') + '</section>'
  const resto = a.no ? Math.max(0, +(100 - a.si - a.no).toFixed(1)) : 0
  return `<section><h3>${a.tema || t('Apoyo a la independencia')}</h3>
  <div class="apoyo" aria-hidden="true"><i class="${a.contra ? "no" : "si"}" style="width:${a.si}%"></i>${a.hasta ? `<i class="duda" style="width:${a.hasta - a.si}%"></i>` : ''}${a.no ? `<i class="ns" style="width:${resto}%"></i><i class="no" style="width:${a.no}%"></i>` : ''}</div>
  <p class="cifras"><span><b>${n(a.si)}${a.hasta ? "-" + a.hasta : ""} %</b> ${a.etiqueta || t('a favor')}</span>${resto ? `<span><b>${n(resto)} %</b> ${t('otros o no sabe')}</span>` : ''}${a.no ? `<span><b>${n(a.no)} %</b> ${t('en contra')}</span>` : ''}</p>
  <p class="fuente"><span>${t(/referéndum|referendum|référendum|referèndum/i.test(a.quien) ? 'Dónde se votó' : 'Dónde lo he visto')}</span><b>${a.quien}</b>, ${a.fecha} · <a href="${a.url}" target="_blank" rel="noopener">${t(/wikipedia\.org/.test(a.url) ? 'ver en Wikipedia, que cita la encuesta' : 'ver la fuente')}</a></p>${antiguo(a.fecha) ? `<p class="viejo">${t('Dato antiguo: puede no reflejar la opinión actual.')}</p>` : ''}${a.nota ? `<p class="sub"><b>${t('Otras encuestas y contexto:')}</b> ${a.nota}</p>` : ''}</section>`
}

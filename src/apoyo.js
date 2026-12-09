// Apoyo a la independencia en cada región, en %. Cifras leídas en Wikipedia el 9/12/2026, que cita cada encuesta.
const W = 'https://en.wikipedia.org/wiki/'
export const APOYO = {
  'Cataluña': { si: 45, no: 51, fecha: 'junio de 2026', quien: 'Centre d\'Estudis d\'Opinió', url: W + 'Opinion_polling_on_Catalan_independence' },
  'País Vasco': { si: 40.5, no: 29.2, fecha: 'noviembre de 2021', quien: 'Naziometroa', nota: 'En el supuesto de un referéndum pactado y reconocido.', url: W + 'Basque_Country_independence' },
  'Galicia': { tema: 'Preferencia por seguir en España', si: 80.2, etiqueta: 'prefieren seguir en España', corto: 'Seguir en España: 80,2 % (2020)', fecha: '2020', quien: 'Centro de Investigaciones Sociológicas (CIS)', nota: 'Es el porcentaje que prefiere seguir formando parte de España; no hay una cifra publicada de apoyo a la independencia. El BNG, donde conviven partidarios de la independencia y de una confederación, obtuvo el 31,3 % en las elecciones de 2024, pero su voto no equivale a apoyo a la independencia.', url: W + 'Galician_nationalism' },
  'Canarias': { si: 3.4, fecha: '2021', quien: 'UNED', nota: 'Coalición Canaria y Nueva Canarias son nacionalistas, no independentistas. Hubo una organización armada independentista, el MPAIAC, en los años setenta.', url: W + 'Canarian_nationalism' },
  'Córcega': { si: 10, hasta: 15, fecha: '2012', quien: 'Varias encuestas', nota: 'El apoyo a más autonomía llegaba al 51 %.', url: W + 'Corsican_nationalism' },
  'Bretaña': { si: 18, fecha: '2013', quien: 'Encuesta citada por Wikipedia', url: W + 'Breton_nationalism' },
  'Escocia': { si: 46, no: 45, fecha: 'noviembre de 2026', quien: 'Ipsos', nota: 'Las encuestas de octubre daban entre un 41 % y un 49 % a favor.', url: W + 'Opinion_polling_on_Scottish_independence' },
  'Gales': { si: 26, no: 51, fecha: 'agosto de 2026', quien: 'Survation', nota: 'Encargada por YesCymru, favorable a la independencia. YouGov daba un 20 % en septiembre.', url: W + 'Opinion_polling_on_Welsh_independence' },
  'Irlanda del Norte': { tema: 'Apoyo a la unión con Irlanda', si: 42, no: 46, fecha: 'octubre de 2026', quien: 'LucidTalk', nota: 'Otros sondeos recientes dan en torno al 36 % a favor.', url: W + 'Opinion_polling_on_a_United_Ireland' },
  'Flandes': { si: 37, fecha: 'diciembre de 2019', quien: 'Le Soir y RTL', url: W + 'Flemish_Movement' },
  'Véneto': { si: 57, fecha: 'marzo de 2015', quien: 'Demos & Pi', url: W + 'Venetian_nationalism' },
  'Tirol del Sur': { si: 46, fecha: '2013', quien: 'Karmasin', nota: 'Mide el apoyo a separarse de Italia entre toda la población. Entre germanófonos y ladinos era del 54 %.', url: W + 'South_Tyrolean_independence_movement' },
  'República Srpska': { si: 41, no: 33, fecha: 'diciembre de 2021', quien: 'National Democratic Institute', url: W + 'Secession_of_Republika_Srpska' },
  'Quebec': { si: 32, no: 68, fecha: 'mayo de 2026', quien: 'Léger', nota: 'Sin contar indecisos. Es anterior a las elecciones de 2026.', url: W + 'Quebec_sovereignty_movement' },
  'Kurdistán iraquí': { si: 92.7, no: 7.3, fecha: 'septiembre de 2017', quien: 'Referéndum', nota: 'No es una encuesta: votó el 72 % del censo y Bagdad no reconoció el resultado.', url: W + '2017_Kurdistan_Region_independence_referendum' }
}
// Lugares con un movimiento separatista o autonomista del que no tengo ninguna encuesta fiable
// Lugares con un movimiento activo del que no hay encuestas fiables: se explica por qué se incluyen
const SIN = {
  'Andalucía': 'Hay organizaciones independentistas activas, como Nación Andaluza y la Asamblea Nacional de Andalucía, pero sin escaños. No hay encuestas sobre independencia; en 2025, el 83,7 % se declaraba muy o bastante orgulloso de ser español (Fundación Centro de Estudios Andaluces).',
  'Sureste kurdo': 'Cuatro décadas de insurgencia del PKK, que anunció su disolución en 2025, y partidos prokurdos con millones de votos. En Turquía no se publican encuestas sobre independencia.',
  'Xinjiang': 'Movimientos uigures en el exilio y una represión masiva documentada por la ONU. No se pueden hacer encuestas libres.',
  'Tíbet': 'Gobierno tibetano en el exilio, en Dharamsala, que pide una autonomía real más que la independencia. No se pueden hacer encuestas libres.',
  'Chechenia': 'Dos guerras de independencia (1994-1996 y 1999-2009). Hoy hay un gobierno de Ichkeria en el exilio y batallones chechenos que combaten en Ucrania. Bajo Kadírov no se pueden hacer encuestas libres.',
  'Papúa Occidental': 'Guerrilla independentista activa y protestas frecuentes. Indonesia no permite encuestas sobre la cuestión.',
  'Jammu y Cachemira': 'Insurgencia desde 1989 y territorio reclamado por India y Pakistán. No hay encuestas recientes y fiables sobre la independencia.',
  'Baluchistán': 'Insurgencia armada separatista con ataques frecuentes. No hay encuestas fiables.',
  'Tigray': 'Guerra con el gobierno etíope entre 2020 y 2022; algunos sectores piden la independencia. No hay encuestas.',
  'Rakáin': 'El Ejército de Arakán controla casi todo el estado en plena guerra civil. Pide autogobierno; no hay encuestas.',
  'Kachin': 'Guerrilla que controla parte del estado. Pide autonomía en un Myanmar federal más que la independencia; no hay encuestas.',
  'Shan': 'Varios ejércitos étnicos controlan territorio. La mayoría pide autonomía en un Myanmar federal; no hay encuestas.',
  'Kayin y Kayah': 'Guerrillas karen y karenni que controlan territorio. Piden autonomía en un Myanmar federal; no hay encuestas.',
  'Norte de Malí (Azawad)': 'El FLA reclama la autodeterminación y combate en el norte; en 2012 se proclamó la independencia de Azawad. No hay encuestas.'
}
for (const [n, porque] of Object.entries(SIN)) APOYO[n] = { sin: true, porque }

const antiguo = f => new Date().getFullYear() - +f.match(/\d{4}/)[0] >= 4
const n = v => String(v).replace('.', ',')
export const resumenApoyo = nombre => { const a = APOYO[nombre]; return a?.corto ? a.corto : a?.si ? `Apoyo: ${n(a.si)}${a.hasta ? '-' + a.hasta : ''} % (${a.fecha.match(/\d{4}/)[0]})` : '' }
export function bloqueApoyo(nombre) {
  const a = APOYO[nombre]
  if (!a) return ''
  if (a.sin) return '<section><h3>Apoyo a la independencia</h3><p class="sub">Sin encuestas fiables que pueda citar.</p>' + (a.porque ? `<p class="porque"><b>Por qué se incluye:</b> ${a.porque}</p>` : '') + '</section>'
  const resto = a.no ? Math.max(0, +(100 - a.si - a.no).toFixed(1)) : 0
  return `<section><h3>${a.tema || 'Apoyo a la independencia'}</h3>
  <div class="apoyo" aria-hidden="true"><i class="si" style="width:${a.si}%"></i>${a.hasta ? `<i class="duda" style="width:${a.hasta - a.si}%"></i>` : ''}${a.no ? `<i class="ns" style="width:${resto}%"></i><i class="no" style="width:${a.no}%"></i>` : ''}</div>
  <p class="cifras"><span><b>${n(a.si)}${a.hasta ? "-" + a.hasta : ""} %</b> ${a.etiqueta || "a favor"}</span>${resto ? `<span><b>${n(resto)} %</b> otros o no sabe</span>` : ''}${a.no ? `<span><b>${n(a.no)} %</b> en contra</span>` : ''}</p>
  <p class="sub">${a.quien}, ${a.fecha}. <a href="${a.url}" target="_blank" rel="noopener">Ver fuente</a></p>${antiguo(a.fecha) ? '<p class="viejo">Dato antiguo: puede no reflejar la opinión actual.</p>' : ''}${a.nota ? `<p class="sub">${a.nota}</p>` : ''}</section>`
}

// Apoyo a la independencia en cada región, en %. Cifras leídas en Wikipedia el 9/12/2026, que cita cada encuesta.
const W = 'https://en.wikipedia.org/wiki/'
export const APOYO = {
  'Cataluña': { si: 45, no: 51, fecha: 'junio de 2026', quien: 'Centre d\'Estudis d\'Opinió', url: W + 'Opinion_polling_on_Catalan_independence' },
  'País Vasco': { si: 40.5, no: 29.2, fecha: 'noviembre de 2021', quien: 'Naziometroa', nota: 'En el supuesto de un referéndum pactado y reconocido.', url: W + 'Basque_Country_independence' },
  'Galicia': { si: 1.7, fecha: '2010', quien: 'Encuesta citada por Wikipedia', url: W + 'National_and_regional_identity_in_Spain' },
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
for (const n of ['Sureste kurdo', 'Xinjiang', 'Tíbet', 'Chechenia', 'Papúa Occidental', 'Jammu y Cachemira', 'Baluchistán', 'Tigray', 'Rakáin', 'Kachin', 'Shan', 'Kayin y Kayah', 'Norte de Malí (Azawad)']) APOYO[n] = { sin: true }

const antiguo = f => new Date().getFullYear() - +f.match(/\d{4}/)[0] >= 4
const n = v => String(v).replace('.', ',')
export const resumenApoyo = nombre => { const a = APOYO[nombre]; return a?.si ? `${n(a.si)}${a.hasta ? '-' + a.hasta : ''} % (${a.fecha.match(/\d{4}/)[0]})` : '' }
export function bloqueApoyo(nombre) {
  const a = APOYO[nombre]
  if (!a) return ''
  if (a.sin) return '<section><h3>Apoyo a la independencia</h3><p class="sub">Sin encuestas fiables que pueda citar.</p></section>'
  const resto = a.no ? Math.max(0, +(100 - a.si - a.no).toFixed(1)) : 0
  return `<section><h3>${a.tema || 'Apoyo a la independencia'}</h3>
  <div class="apoyo" aria-hidden="true"><i class="si" style="width:${a.si}%"></i>${a.hasta ? `<i class="duda" style="width:${a.hasta - a.si}%"></i>` : ''}${a.no ? `<i class="ns" style="width:${resto}%"></i><i class="no" style="width:${a.no}%"></i>` : ''}</div>
  <p class="cifras"><span><b>${n(a.si)}${a.hasta ? '-' + a.hasta : ''} %</b> a favor</span>${resto ? `<span><b>${n(resto)} %</b> otros o no sabe</span>` : ''}${a.no ? `<span><b>${n(a.no)} %</b> en contra</span>` : ''}</p>
  <p class="sub">${a.quien}, ${a.fecha}. <a href="${a.url}" target="_blank" rel="noopener">Ver fuente</a></p>${antiguo(a.fecha) ? '<p class="viejo">Dato antiguo: puede no reflejar la opinión actual.</p>' : ''}${a.nota ? `<p class="sub">${a.nota}</p>` : ''}</section>`
}

// Encuestas y censos sobre cuánta gente se identifica con cada pueblo del mapa.
// Cada dato: { donde, partes: [[etiqueta, %, otra?]], resto?, fuente, ano, url }. «resto» nombra lo que falta hasta 100 si no es solo «otros o no sabe». «otra» marca una identidad distinta (color frío).
// Las partes se dibujan en barra, como el apoyo a la independencia; lo que falta hasta 100 es «otros o no sabe».
// Solo datos con fuente; si no hay, la ficha lo dice.
export const ENCUESTAS = {
  'Catalanes': [
    { donde: 'Cataluña', partes: [['solo catalán', 18]], fuente: 'CEO, vía Ebre Digital', ano: 2024, url: 'https://ebredigital.cat/?p=283844' },
    { donde: 'Cataluña', partes: [['tan catalán como español', 44]], fuente: 'CEO, vía NacióDigital', ano: 2025, url: 'https://naciodigital.cat/politica/el-sentiment-didentificacio-catalana-entre-els-joves-cau-del-57-al-36-en-deu-anys.html' }
  ],
  'Vascos': [
    { donde: 'Euskadi', partes: [['solo vasco', 19], ['más vasco que español', 25], ['tan vasco como español', 40]], fuente: 'Sociómetro Vasco 85', ano: 2025, url: 'https://bideoak2.euskadi.eus/2025/02/14/news_99291/85_Euskal_Soziometroa.pdf' }
  ],
  'Gallegos': [
    { donde: 'Galicia', partes: [['solo gallego', 7], ['más gallego que español', 19.5], ['tan gallego como español', 65.3], ['más español que gallego', 2.7, true], ['solo español', 3.9, true]], fuente: 'CIS, estudio 3437 (preelectoral)', ano: 2024, url: 'https://cis.es/documents/d/cis/es3437mar_a' }
  ],
  'Valencianos': [
    { donde: 'Comunidad Valenciana', partes: [['solo valenciano', 1.7], ['más valenciano que español', 5.7], ['tan valenciano como español', 57.7], ['más español que valenciano', 9.4, true], ['solo español', 21.1, true]], fuente: 'CIS, estudio 3088 (postelectoral)', ano: 2015, url: 'https://www.cis.es/documents/d/cis/es3088mar_a' }
  ],
  'Andaluces': [
    { donde: 'Andalucía', partes: [['más andaluz que español', 10.7], ['tan andaluz como español', 75.2], ['más español que andaluz', 8.1, true], ['solo español', 5.3, true]], fuente: 'Encuesta ERSA, vía Universidad de La Rioja', ano: 2013, url: 'https://documat.unirioja.es/descarga/articulo/6012861.pdf' }
  ],
  'Canarios': [
    { donde: 'Canarias', partes: [['solo canario', 11.1], ['más canario que español', 41.3], ['más español que canario', 3.1, true], ['solo español', 0.5, true]], resto: 'tan canario como español, otros o no sabe', fuente: 'Gobierno de Canarias, estudio sobre identidad y patrimonio', ano: 2025, url: 'https://rtvc.es/canarias-presenta-mayor-estudio-identidad-patrimonio-2-diciembre-2025/' },
    { donde: 'Canarias', partes: [['solo canario', 5], ['más canario que español', 37.2], ['tan canario como español', 52.1]], fuente: 'Sociobarómetro de Canarias, vía La Voz de Lanzarote', ano: 2021, url: 'https://www.lavozdelanzarote.com/en/canary-islands/52-1-of-islanders-feel-as-canarian-as-they-do-spanish_204466_102.html' }
  ],
  'Baleares': [
    { donde: 'Islas Baleares', partes: [['más balear que español', 12.1], ['tan balear como español', 39.4]], fuente: 'CIS, vía Majorca Daily Bulletin', ano: 2018, url: 'https://majorcadailybulletin.com/news/local/2018/12/26/54155/increased-public-support-for-eliminating-regional-government.html' }
  ],
  'Aragoneses': [
    { donde: 'Aragón', partes: [['más aragonés que español', 4], ['tan aragonés como español', 72.7], ['más español que aragonés', 2, true], ['solo español', 16, true]], fuente: 'CIS, vía Heraldo de Aragón', ano: 2015, url: 'https://www.heraldo.es/noticias/aragon/2015/10/07/tan-espanoles-como-aragoneses-373255.html' }
  ],
  'Escoceses': [
    { donde: 'Escocia', partes: [['solo escocés', 65.5]], fuente: 'Censo de Escocia (NRS)', ano: 2022, url: 'https://www.scotlandscensus.gov.uk/census-results/at-a-glance/national-identity' }
  ],
  'Galeses': [
    { donde: 'Gales', partes: [['solo galés', 55.2]], fuente: 'Censo (ONS)', ano: 2021, url: 'https://www.ons.gov.uk/peoplepopulationandcommunity/culturalidentity/ethnicity/bulletins/nationalidentityenglandandwales/census2021' }
  ],
  'Norirlandeses': [
    { donde: 'Irlanda del Norte', partes: [['solo norirlandés', 19.8], ['solo irlandés', 29.1, true], ['solo británico', 31.9, true]], fuente: 'Censo (NISRA)', ano: 2021, url: 'https://build.nisra.gov.uk/en/standard/MS-B15' }
  ],
  'Tiroleses del Sur': [
    { donde: 'Provincia de Bolzano, grupo lingüístico declarado', partes: [['alemán', 69.4], ['ladino', 4.5], ['italiano', 26.1, true]], fuente: 'Censo (ASTAT)', ano: 2011, url: 'https://astat.provinz.bz.it' }
  ],
  'Tártaros': [
    { donde: 'Tatarstán, entre quienes declararon nacionalidad', partes: [['tártaros', 53.6]], fuente: 'Censo de Rusia, vía Wikipedia', ano: 2021, url: 'https://ru.wikipedia.org/wiki/Татарстан' }
  ],
  'Taiwaneses': [
    { donde: 'Taiwán', partes: [['taiwanés', 63.1], ['taiwanés y chino', 30.7], ['chino', 2.5, true]], fuente: 'Centro de Estudios Electorales (NCCU), vía Taipei Times', ano: 2026, url: 'https://www.taipeitimes.com/News/editorials/archives/2026/07/12/2003860595' }
  ],
  'Hongkoneses': [
    { donde: 'Hong Kong (suma de «hongkonés» y «hongkonés en China»)', partes: [['hongkonés', 66], ['chino', 32, true]], fuente: 'HKPORI, vía Wikipedia', ano: 2022, url: 'https://en.wikipedia.org/wiki/Opinion_polling_on_Hong_Kong_identity' }
  ],
  'Tibetanos': [
    { donde: 'Tíbet (Xizang)', partes: [['tibetanos', 86]], fuente: 'Censo de China', ano: 2020, url: 'http://www.stats.gov.cn' }
  ],
  'Uigures': [
    { donde: 'Xinjiang', partes: [['uigures', 45]], fuente: 'Censo de China', ano: 2020, url: 'http://www.stats.gov.cn' }
  ],
  'Mapuches': [
    { donde: 'Chile', partes: [['mapuches', 8.8]], fuente: 'Censo (INE Chile)', ano: 2024, url: 'https://www.elciudadano.com/en/census-2024-over-2-million-people-in-chile-identify-as-indigenous-with-the-mapuche-representing-77/12/21/' },
    { donde: 'La Araucanía', partes: [['indígenas (sobre todo mapuches)', 34.5]], fuente: 'Censo (INE Chile)', ano: 2024, url: 'https://www.elciudadano.com/en/census-2024-over-2-million-people-in-chile-identify-as-indigenous-with-the-mapuche-representing-77/12/21/' }
  ],
  'Mayas': [
    { donde: 'Yucatán', partes: [['se considera indígena', 65.2]], fuente: 'Censo (INEGI), cuestionario ampliado', ano: 2020, url: 'https://inmaya.qroo.gob.mx/wp-content/uploads/2025/02/ETNICIDAD-EN-QUINTANA-ROO0402-1.pdf' },
    { donde: 'Campeche', partes: [['se considera indígena', 47.3]], fuente: 'Censo (INEGI), cuestionario ampliado', ano: 2020, url: 'https://inmaya.qroo.gob.mx/wp-content/uploads/2025/02/ETNICIDAD-EN-QUINTANA-ROO0402-1.pdf' },
    { donde: 'Chiapas', partes: [['se considera indígena', 36.8]], fuente: 'Censo (INEGI), cuestionario ampliado', ano: 2020, url: 'https://inmaya.qroo.gob.mx/wp-content/uploads/2025/02/ETNICIDAD-EN-QUINTANA-ROO0402-1.pdf' },
    { donde: 'Quintana Roo', partes: [['se considera indígena', 33.2]], fuente: 'Censo (INEGI), cuestionario ampliado', ano: 2020, url: 'https://inmaya.qroo.gob.mx/wp-content/uploads/2025/02/ETNICIDAD-EN-QUINTANA-ROO0402-1.pdf' }
  ],
  'Quechuas': [
    { donde: 'Perú, de 12 años o más', partes: [['quechuas', 22.3]], fuente: 'Censo (INEI)', ano: 2017, url: 'https://www.inei.gob.pe' }
  ],
  'Aimaras': [
    { donde: 'Perú, de 12 años o más', partes: [['aimaras', 2.4]], fuente: 'Censo (INEI)', ano: 2017, url: 'https://www.inei.gob.pe' }
  ],
  'Aborígenes australianos': [
    { donde: 'Territorio del Norte', partes: [['aborígenes o isleños del estrecho de Torres', 26.3]], fuente: 'Censo (ABS)', ano: 2021, url: 'https://www.abs.gov.au' }
  ]
}

// Barra con las partes de cada dato, con el mismo estilo que el apoyo a la independencia
const num = v => String(v).replace('.', ',')
export function bloqueEncuestas(nombre, esc) {
  const ds = ENCUESTAS[nombre] || []
  if (!ds.length) return `<section><h3>Cuánta gente se siente así</h3><p class="sub">Sin encuesta ni censo de identidad conocidos.</p></section>`
  return `<section><h3>Cuánta gente se siente así</h3>${ds.map(d => {
    const propias = d.partes.filter(p => !p[2]), otras = d.partes.filter(p => p[2])
    const resto = Math.max(0, +(100 - d.partes.reduce((s, p) => s + p[1], 0)).toFixed(1))
    const tramos = [...propias.map((p, i) => [p, `s${Math.min(i, 3)}`]), ...(resto ? [[[d.resto || 'otros o no sabe', resto], 'ns']] : []), ...otras.map(p => [p, 'no'])]
    return `<p class="sub">${esc(d.donde)}</p>
  <div class="apoyo" aria-hidden="true">${tramos.map(([p, c]) => `<i class="${c}" style="width:${p[1]}%"></i>`).join('')}</div>
  <p class="cifras">${tramos.map(([p]) => `<span><b>${num(p[1])} %</b> ${esc(p[0])}</span>`).join('')}</p>
  <p class="fuente"><span>Fuente</span><b>${esc(d.fuente)}</b>, ${d.ano} · <a href="${esc(d.url)}" target="_blank" rel="noopener">ver la fuente</a></p>${new Date().getFullYear() - d.ano >= 4 ? `<p class="viejo">Dato antiguo: puede no reflejar la opinión actual.</p>` : ''}`
  }).join('')}</section>`
}

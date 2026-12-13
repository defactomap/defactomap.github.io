// Minorías importantes: zonas donde un pueblo es el 10 % o más de la población sin ser el mayoritario.
// Se dibujan rayadas con el color del pueblo encima de la zona (scripts/geo.mjs las genera a partir de esta lista).
// Cada una: { pueblo (nombre exacto del mapa), pais (código ADM0), provincias (nombres de Natural Earth) o regiones (campo region de Natural Earth), sin (provincias que se excluyen), donde, pct, base?, fuente, ano, url }.
// Solo datos con fuente; «base» aclara sobre qué se calcula el porcentaje si no es toda la población.
export const UMBRAL = 10
const NSI = 'https://www.nsi.bg/en/file/24020/Census2021-ethnos_en.pdf'
const turcosBG = (provincia, donde, pct) => ({ pueblo: 'Turcos', pais: 'BGR', provincias: [provincia], donde, pct, base: 'de quienes respondieron a la pregunta de etnia', fuente: 'Censo de Bulgaria (NSI)', ano: 2021, url: NSI })
const CSB = 'https://data.stat.gov.lv/pxweb/en/OSP_PUB/START__POP__IR__IRE/IRE031/'
const rusosLV = (region, donde, pct) => ({ pueblo: 'Rusos', pais: 'LVA', regiones: [region], sin: ['Daugavpils'], donde, pct, base: 'a principios de 2025', fuente: 'Oficina Central de Estadística de Letonia, tabla IRE031', ano: 2025, url: CSB })
const rusosEE = (provincia, donde, pct) => ({ pueblo: 'Rusos', pais: 'EST', provincias: [provincia], donde, pct, fuente: 'Censo de Estonia (Statistics Estonia, tabla RL21429)', ano: 2021, url: 'https://andmed.stat.ee/en/stat/rahvaloendus__rel2021__rahvastiku-demograafilised-ja-etno-kultuurilised-naitajad__rahvus-emakeel/RL21429' })
const rusosUA = (provincia, donde, pct) => ({ pueblo: 'Rusos', pais: 'UKR', provincias: [provincia], donde, pct, base: '(antes de la guerra; muchos se han ido o se declaran ahora ucranianos)', fuente: 'Censo de Ucrania, vía Wikipedia', ano: 2001, url: 'https://en.wikipedia.org/wiki/Russians_in_Ukraine' })
const rusosKZ = (provincia, donde, pct) => ({ pueblo: 'Rusos', pais: 'KAZ', provincias: [provincia], donde, pct, base: '(regiones de antes de la reforma de 2022)', fuente: 'Censo de Kazajistán, vía Wikipedia', ano: 2021, url: 'https://en.wikipedia.org/wiki/Russians_in_Kazakhstan' })
export const MINORIAS = [
  turcosBG('Kardzhali', 'Kardzhali (Bulgaria)', 64.5),
  turcosBG('Razgrad', 'Razgrad (Bulgaria)', 50.4),
  turcosBG('Targovishte', 'Targovishte (Bulgaria)', 37.7),
  turcosBG('Silistra', 'Silistra (Bulgaria)', 37.1),
  turcosBG('Shumen', 'Shumen (Bulgaria)', 31.3),
  rusosEE('Harju', 'Harju, con Tallin (Estonia)', 29.0),
  rusosEE('Valga', 'Valga (Estonia)', 12.7),
  rusosEE('Tartu', 'Tartu (Estonia)', 10.5),
  rusosLV('Latgale', 'Latgale (Letonia; Daugavpils ya sale como rusa)', 35.2),
  rusosLV('Riga', 'Riga y su entorno (Letonia)', 30.7),
  rusosLV('Zemgale', 'Zemgale (Letonia)', 15.3),
  rusosLV('Kurzeme', 'Curlandia (Letonia)', 11.7),
  { pueblo: 'Húngaros', pais: 'SRB', provincias: ['Severno-Banatski'], donde: 'Banato del Norte (Serbia)', pct: 43, fuente: 'Censo de Serbia, vía Wikipedia', ano: 2022, url: 'https://en.wikipedia.org/wiki/North_Banat_District' },
  { pueblo: 'Húngaros', pais: 'SRB', provincias: ['Severno-Backi'], donde: 'Bačka del Norte, con Subotica (Serbia)', pct: 35.6, fuente: 'Censo de Serbia, vía Wikipedia', ano: 2022, url: 'https://en.wikipedia.org/wiki/North_Ba%C4%8Dka_District' },
  { pueblo: 'Polacos', pais: 'LTU', provincias: ['Vilniaus'], donde: 'Condado de Vilna (Lituania)', pct: 21.1, fuente: 'Censo de Lituania, vía Wikipedia', ano: 2021, url: 'https://en.wikipedia.org/wiki/Vilnius_County' },
  { pueblo: 'Tártaros de Crimea', tipo: 'indigena', pais: 'RUS', provincias: ['Crimea', 'Sevastopol'], donde: 'Crimea y Sebastopol (Ucrania, ocupadas por Rusia)', pct: 10.8, base: '(el censo ruso de 2021, hecho bajo la ocupación, da un 12,7 % de quienes declararon nacionalidad)', fuente: 'Censo de Ucrania, vía Wikipedia', ano: 2001, url: 'https://en.wikipedia.org/wiki/Demographics_of_Crimea' },
  rusosKZ('North Kazakhstan', 'Kazajistán Septentrional (Kazajistán)', 44.5),
  rusosKZ('Qostanay', 'Kostanái (Kazajistán)', 33.7),
  rusosKZ('East Kazakhstan', 'Kazajistán Oriental (Kazajistán)', 32.1),
  rusosKZ('Pavlodar', 'Pavlodar (Kazajistán)', 29.6),
  rusosKZ('Qaraghandy', 'Karagandá (Kazajistán)', 29.1),
  rusosKZ('Aqmola', 'Akmola (Kazajistán)', 26.9),
  rusosKZ('Almaty City', 'Almaty ciudad (Kazajistán)', 20.5),
  rusosKZ('West Kazakhstan', 'Kazajistán Occidental (Kazajistán)', 16.2),
  rusosKZ('Almaty', 'región de Almaty (Kazajistán)', 10.7),
  { pueblo: 'Uzbekos', pais: 'KGZ', provincias: ['Osh'], donde: 'región de Osh (Kirguistán)', pct: 29.0, fuente: 'Censo de Kirguistán, vía Wikipedia', ano: 2022, url: 'https://en.wikipedia.org/wiki/Osh_Region' },
  { pueblo: 'Uzbekos', pais: 'KGZ', provincias: ['Jalal-Abad'], donde: 'Jalal-Abad (Kirguistán)', pct: 24.8, fuente: 'Censo de Kirguistán, vía Wikipedia', ano: 2022, url: 'https://en.wikipedia.org/wiki/Jalal-Abad_Region' },
  { pueblo: 'Uzbekos', pais: 'KGZ', provincias: ['Batken'], donde: 'Batken (Kirguistán)', pct: 13.8, fuente: 'Censo de Kirguistán, vía Wikipedia', ano: 2022, url: 'https://en.wikipedia.org/wiki/Batken_Region' },
  rusosUA("Luhans'k", 'Lugansk (Ucrania)', 39.0),
  rusosUA("Donets'k", 'Donetsk (Ucrania)', 38.2),
  rusosUA("Kharkiv", 'Járkov (Ucrania)', 25.6),
  rusosUA("Zaporizhzhya", 'Zaporiyia (Ucrania)', 24.7),
  rusosUA("Odessa", 'Odesa (Ucrania)', 20.7),
  rusosUA("Dnipropetrovs'k", 'Dnipropetrovsk (Ucrania)', 17.6),
  rusosUA("Mykolayiv", 'Mykolaiv (Ucrania)', 14.1),
  rusosUA("Kherson", 'Jersón (Ucrania)', 14.1),
  rusosUA("Kiev City", 'Kiev ciudad (Ucrania)', 13.1)
]

// Bloque de la ficha: dónde es minoría este pueblo y qué minorías viven en su territorio
const num = v => String(v).replace('.', ',')
export function bloqueMinorias(p, esc) {
  const paises = typeof p.paises === 'string' ? JSON.parse(p.paises) : p.paises || []
  const suyas = MINORIAS.filter(m => m.pueblo === p.nombre)
  const ajenas = MINORIAS.filter(m => m.pueblo !== p.nombre && paises.includes(m.pais))
  const fila = (m, quien) => `<p class="sub">${esc(quien)}: ${esc(m.donde)}</p>
  <div class="apoyo" aria-hidden="true"><i class="s0" style="width:${m.pct}%"></i><i class="ns" style="width:${100 - m.pct}%"></i></div>
  <p class="cifras"><span><b>${num(m.pct)} %</b> ${esc(m.pueblo.toLowerCase())}${m.base ? ' ' + esc(m.base) : ''}</span></p>
  <p class="fuente"><span>Fuente</span><b>${esc(m.fuente)}</b>, ${m.ano} · <a href="${esc(m.url)}" target="_blank" rel="noopener">ver la fuente</a></p>${new Date().getFullYear() - m.ano >= 4 ? `<p class="viejo">Dato antiguo: puede no reflejar la población actual.</p>` : ''}`
  if (!suyas.length && !ajenas.length) return ''
  return `<section><h3>Minorías importantes (${UMBRAL} % o más)</h3>${suyas.map(m => fila(m, 'También viven en')).join('')}${ajenas.map(m => fila(m, 'En su territorio')).join('')}<p class="sub">En el mapa salen rayadas con el color del pueblo.</p></section>`
}

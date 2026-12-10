import { ENCUESTAS } from './pueblos-encuestas.js'

// Pueblos y naciones culturales: textos de la ficha y colores de la vista «Pueblos».
// Las zonas (pueblos.json, de scripts/geo.mjs) son aproximadas: provincias donde el pueblo es mayoritario o tiene su territorio histórico.
export const TIPOS = { sinestado: 'Nación sin Estado propio', indigena: 'Pueblo indígena', regional: 'Identidad regional dentro de un Estado', estado: 'Nación mayoritaria de un Estado' }
const PALETA = {
  sinestado: ['#d8833f', '#c9573f', '#e0b04a', '#b8644e', '#d99a6c', '#c47a2c', '#e3c27a', '#a8503a'],
  indigena: ['#5f9a62', '#3f8a7a', '#8bb05a', '#4f7f4a', '#76b49a', '#9a9a4a'],
  regional: ['#9a7fb0', '#b08aa8', '#8a7ab8', '#a896c0', '#7f6a9e'],
  estado: ['#7f8fa8', '#8c95a0', '#6f86a6']
}
export function colorear(features) {
  const n = {}
  for (const f of features) { const t = f.properties.tipo, l = PALETA[t] || PALETA.estado; f.properties.color = l[(n[t] = (n[t] ?? -1) + 1) % l.length] }
  return features
}
export const leyendaPueblos = `<b>Pueblos y naciones</b>${Object.entries(TIPOS).map(([k, t]) => `<p><i style="background:${PALETA[k][0]}"></i>${t}</p>`).join('')}<p class="sub">Zonas aproximadas, por provincias: no son fronteras oficiales y casi siempre conviven varios pueblos. Pulsa uno para ver su ficha.</p>`

// lengua, y una frase de contexto
export const INFO = {
  'Catalanes': ['catalán', 'Cataluña. La lengua catalana se habla también en la Comunidad Valenciana, Baleares, Andorra, la Franja de Aragón, el Rosellón y l\'Alguer, pero allí la mayoría no se considera catalana: la idea de los «Países Catalanes» es minoritaria.'],
  'Valencianos': ['valenciano (catalán) y castellano', 'La mayoría se identifica como valenciana y española, no como catalana. Su lengua es una variedad del catalán, que el Estatuto llama valenciano.'],
  'Baleares': ['catalán (mallorquín, menorquín, ibicenco) y castellano', 'Identidad insular: la mayoría se siente mallorquina, menorquina o ibicenca y española, no catalana. El Estatuto llama catalán a su lengua.'],
  'Andorranos': ['catalán', 'Andorra es un Estado propio y el único con el catalán como lengua oficial única.'],
  'Vascos': ['euskera', 'Euskal Herria: el País Vasco y Navarra en España, y el País Vasco francés (dentro de Pirineos Atlánticos). En Navarra y en Francia el euskera es minoritario en buena parte del territorio.'],
  'Gallegos': ['gallego', 'Galicia, con lengua propia cercana al portugués. Hay hablantes también en zonas limítrofes de Asturias, León y Zamora.'],
  'Asturleoneses': ['asturleonés (asturiano, leonés)', 'Asturias y el antiguo reino de León. El asturiano tiene protección legal en Asturias, pero no es oficial.'],
  'Aragoneses': ['castellano; aragonés y catalán en zonas del norte y el este', 'Aragón, antiguo reino con fueros propios. El aragonés sobrevive en valles del Pirineo.'],
  'Andaluces': ['castellano (hablas andaluzas)', 'Andalucía tiene identidad regional fuerte y un nacionalismo andaluz minoritario.'],
  'Canarios': ['castellano (habla canaria)', 'Archipiélago con nacionalismo propio; los guanches fueron su población indígena antes de la conquista castellana.'],
  'Portugueses': ['portugués', 'Nación con Estado propio desde la Edad Media.'],
  'Castellanos': ['castellano', 'El resto de España, donde el castellano es la única lengua tradicional. Incluye regiones con identidad propia como Extremadura, Murcia o Cantabria.'],
  'Occitanos': ['occitano (provenzal, gascón, languedociano…)', 'El sur de Francia, el valle de Arán en Cataluña y valles del Piamonte. El occitano es hoy minoritario frente al francés.'],
  'Bretones': ['bretón y galó, junto al francés', 'Pueblo de origen celta, con la lengua bretona en retroceso.'],
  'Corsos': ['corso, junto al francés', 'Isla con fuerte nacionalismo; el corso es cercano al italiano.'],
  'Alsacianos': ['alsaciano (alemánico), junto al francés', 'Región que pasó varias veces entre Francia y Alemania.'],
  'Franceses': ['francés', 'Nación con Estado propio; Francia reconoce una sola lengua oficial.'],
  'Sardos': ['sardo, junto al italiano', 'El sardo es la mayor lengua minoritaria de Italia.'],
  'Tiroleses del Sur': ['alemán y ladino, junto al italiano', 'Provincia de Bolzano, de mayoría germanófona, con una autonomía muy amplia.'],
  'Friulanos': ['friulano, junto al italiano', 'Lengua retorrománica propia del Friul.'],
  'Sami': ['lenguas sami', 'Sápmi, el territorio del único pueblo indígena reconocido de la Unión Europea, repartido entre Noruega, Suecia, Finlandia y Rusia. Tienen parlamentos propios en los tres países nórdicos.'],
  'Escoceses': ['inglés, escocés y gaélico escocés', 'Nación del Reino Unido con parlamento propio.'],
  'Galeses': ['galés e inglés', 'Nación del Reino Unido con parlamento propio; el galés es cooficial.'],
  'Irlandeses': ['inglés e irlandés', 'Nación de la República de Irlanda. En Irlanda del Norte, una parte de la población también se siente irlandesa.'],
  'Norirlandeses': ['inglés (y algo de irlandés y escocés del Ulster)', 'Sociedad dividida: unos se sienten británicos, otros irlandeses y una parte creciente, norirlandeses. Ninguna identidad es mayoritaria.'],
  'Flamencos': ['neerlandés', 'Flandes, la mitad neerlandófona de Bélgica.'],
  'Valones': ['francés', 'Valonia, la mitad francófona de Bélgica.'],
  'Kurdos': ['kurdo (kurmanji, sorani…)', 'Uno de los mayores pueblos sin Estado, repartido entre Turquía, Irak, Irán y Siria. Solo el Kurdistán iraquí tiene autonomía reconocida.'],
  'Chechenos': ['checheno', 'Chechenia, en el Cáucaso ruso, tras dos guerras de independencia (1994-1996 y 1999-2009).'],
  'Tártaros': ['tártaro y ruso', 'Tartaristán, república de Rusia de tradición musulmana.'],
  'Yakutos': ['yakuto (sajá) y ruso', 'Pueblo túrquico de Siberia; su república es la mayor subdivisión del mundo.'],
  'Buriatos': ['buriato (mongólico) y ruso', 'Pueblo mongol de tradición budista junto al lago Baikal.'],
  'Tibetanos': ['tibetano', 'La meseta tibetana: el Tíbet y Qinghai, en China. El Gobierno tibetano está en el exilio en la India.'],
  'Uigures': ['uigur', 'Pueblo túrquico musulmán de Xinjiang, sometido a una represión masiva documentada por la ONU.'],
  'Pastunes': ['pastún', 'Pueblo repartido a los dos lados de la línea Durand, entre Afganistán y Pakistán.'],
  'Baluchis': ['baluchi', 'Territorio repartido entre Pakistán, Irán y Afganistán, con insurgencias activas.'],
  'Tamiles': ['tamil', 'Tamil Nadu, en la India, y el norte y el este de Sri Lanka, donde hubo una guerra hasta 2009.'],
  'Cabileños': ['cabilio (amazig) y árabe', 'La Cabilia, el principal núcleo bereber (amazig) de Argelia.'],
  'Tuaregs': ['tamasheq (amazig)', 'Pueblo nómada bereber del Sáhara y el Sahel; protagonizó varias rebeliones en Malí y Níger.'],
  'Somalíes': ['somalí', 'Somalia y la región somalí de Etiopía; también viven en Yibuti y Kenia.'],
  'Igbo': ['igbo', 'Sureste de Nigeria; su intento de independencia (Biafra, 1967-1970) acabó en una guerra.'],
  'Yoruba': ['yoruba', 'Suroeste de Nigeria y parte de Benín.'],
  'Hausa': ['hausa', 'Norte de Nigeria y sur de Níger; el hausa es lengua franca en buena parte de África occidental.'],
  'Zulúes': ['zulú', 'KwaZulu-Natal, en Sudáfrica; el zulú es la lengua materna más hablada del país.'],
  'Inuit': ['inuktitut y groenlandés', 'Nunavut, en Canadá, y Groenlandia. También viven en Alaska y el norte de Quebec.'],
  'Hawaianos': ['hawaiano e inglés', 'Pueblo nativo de Hawái, reino independiente hasta 1893.'],
  'Mayas': ['lenguas mayas (yucateco, quiché, tsotsil…)', 'Sureste de México y tierras altas de Guatemala, donde son cerca de la mitad de la población.'],
  'Zapotecos y mixtecos': ['zapoteco, mixteco y otras', 'Oaxaca es el estado de México con más pueblos y lenguas indígenas.'],
  'Quechuas': ['quechua', 'El pueblo indígena más numeroso de América, en los Andes de Perú, Bolivia y Ecuador.'],
  'Aimaras': ['aimara', 'Altiplano en torno al lago Titicaca, entre Bolivia y Perú.'],
  'Mapuches': ['mapudungun', 'Araucanía, en Chile, y Neuquén, en Argentina; mantienen un conflicto por la tierra.'],
  'Guaraníes': ['guaraní y castellano', 'En Paraguay el guaraní es oficial y lo habla la mayoría de la población; hay pueblos guaraníes también en Bolivia, Brasil y Argentina.'],
  'Wayuu': ['wayuunaiki', 'Península de La Guajira, entre Colombia y Venezuela.'],
  'Miskitos': ['miskito', 'La Mosquitia, en la costa caribeña de Nicaragua y Honduras.'],
  'Gunas, emberá y ngöbe': ['guna, emberá, ngäbere', 'Comarcas indígenas autónomas de Panamá.'],
  'Aborígenes australianos': ['lenguas aborígenes e inglés', 'El Territorio del Norte, donde viven en proporción más alta. Pueblos que habitan Australia desde hace más de 50.000 años.'],
  'Ingushes': ['ingush', 'Ingusetia, en el Cáucaso Norte. Pueblo emparentado con los chechenos.'],
  'Daguestaníes': ['ávaro, darguino, kumyko, lezguino y otras', 'Daguestán es la república más diversa de Rusia, con más de treinta pueblos. Los más numerosos son ávaros, darguinos, kumykos y lezguinos.'],
  'Osetios': ['osetio', 'Osetia del Norte, en Rusia. Al sur, Osetia del Sur se separó de Georgia de facto con apoyo ruso.'],
  'Kabardinos y balkarios': ['kabardiano y balkario', 'República compartida por kabardinos (circasianos) y balkarios (túrquicos).'],
  'Karachayos y circasianos': ['karachayo-balkario y circasiano', 'República compartida por karachayos, circasianos, rusos y abazos.'],
  'Kalmukos': ['kalmuko', 'Pueblo de origen mongol y el único de tradición budista en Europa.'],
  'Bashkires': ['baskir', 'Bashkortostán. Los bashkires son minoría en su república, junto a rusos y tártaros.'],
  'Chuvasios': ['chuvasio', 'Chuvasia, en el Volga. Pueblo túrquico de tradición cristiana ortodoxa.'],
  'Maris': ['mari', 'Mari El, en el Volga. Pueblo ugrofinés; una parte mantiene la religión tradicional mari.'],
  'Mordvinos': ['erzia y moksha', 'Mordovia. Pueblo ugrofinés formado por dos grupos, erzias y mokshas; la mayoría vive fuera de la república.'],
  'Udmurtos': ['udmurto', 'Udmurtia. Pueblo ugrofinés, hoy minoritario en su república.'],
  'Tuvanos': ['tuvano', 'Tuvá, junto a Mongolia. Fue un Estado formalmente independiente de 1921 a 1944.'],
  'Altáis': ['altái', 'República de Altái, en el sur de Siberia.'],
  'Sicilianos': ['italiano y siciliano', 'Región autónoma con estatuto especial e identidad isleña fuerte.'],
  'Vénetos': ['italiano y véneto', 'En el referéndum consultivo de 2017, el 98 % votó a favor de más autonomía, con una participación del 57 %.'],
  'Valdostanos': ['italiano, francés y francoprovenzal', 'Región autónoma bilingüe en los Alpes.'],
  'Frisones': ['frisón y neerlandés', 'Frisia, en los Países Bajos. El frisón es lengua oficial de la provincia.'],
  'Bávaros': ['alemán (bávaro)', 'Estado libre de Baviera, con identidad regional fuerte dentro de Alemania.'],
  'Alandeses': ['sueco', 'Islas autónomas de Finlandia, desmilitarizadas y de habla sueca.'],
  'Gagauzos': ['gagauzo y ruso', 'Unidad territorial autónoma de Gagauzia, en Moldavia. Pueblo túrquico de religión ortodoxa.'],
  'Transnistrios': ['ruso, rumano y ucraniano', 'Transnistria es independiente de facto desde 1992, con tropas rusas. Su población se reparte entre moldavos, rusos y ucranianos.'],
  'Abjasios': ['abjasio y ruso', 'Abjasia se separó de Georgia de facto en 1993 y solo la reconocen Rusia y unos pocos Estados. Los georgianos que vivían allí fueron expulsados durante la guerra.'],
  'Rusos': ['ruso', 'Nación mayoritaria de Rusia. Hay grandes minorías rusas en el este de Estonia y de Letonia, y en Crimea, ocupada por Rusia desde 2014.'],
  'Húngaros': ['húngaro', 'Hay grandes minorías húngaras fuera de Hungría. En el País Sículo, en Rumanía, son mayoría.'],
  'Albaneses': ['albanés', 'Viven en Albania, en Kosovo y en el oeste de Macedonia del Norte, donde son cerca de una cuarta parte de la población.'],
  'Serbios': ['serbio', 'Viven en Serbia y en la República Srpska, una de las dos entidades de Bosnia y Herzegovina.'],
  'Croatas': ['croata', 'Viven en Croacia y en el oeste de Herzegovina, en Bosnia.'],
  'Bosníacos': ['bosnio', 'Bosníacos, de tradición musulmana: el pueblo más numeroso de Bosnia y Herzegovina, que comparten con serbios y croatas.']
}

export function fichaPueblo(p, U, cerrar, esc) {
  const [lengua, texto] = INFO[p.nombre] || ['', '']
  const paises = (typeof p.paises === 'string' ? JSON.parse(p.paises) : p.paises || []).map(id => U[id]?.nombre).filter(Boolean)
  return `${cerrar}<div class="cab"><div><h2>${esc(p.nombre)}</h2><p><i class="t" style="background:${p.color}"></i>${TIPOS[p.tipo]}</p></div></div>
  <dl class="uno">${lengua ? `<div><dt>Lengua</dt><dd>${esc(lengua)}</dd></div>` : ''}${paises.length ? `<div><dt>Repartidos entre</dt><dd>${esc(paises.join(', '))}</dd></div>` : ''}</dl>
  ${texto ? `<p class="situacion">${esc(texto)}</p>` : ''}
  ${(ENCUESTAS[p.nombre] || []).length ? `<section><h3>Cuánta gente se siente así</h3>${ENCUESTAS[p.nombre].map(([dato, fuente, ano, url]) => `<p>${esc(dato)} <span class="sub">(${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(fuente)}</a>` : esc(fuente)}, ${ano})</span></p>`).join('')}</section>` : `<p class="sub">Sin encuesta ni censo de identidad conocidos.</p>`}
  <p class="aviso">La zona marcada es aproximada: se ha hecho con provincias enteras. Fronteras: Natural Earth.</p>`
}

// Quién reconoce qué. Fuente: Wikipedia en inglés (páginas «International recognition of…» y similares), revisadas el 10 de diciembre de 2026.
const l = s => s.split(' ')
// facto: quién lo controla. de: a quién pertenece para quien no lo reconoce. desde: año en que empieza (línea temporal).
export const DISPUTAS = {
  KOS: { nombre: 'Kosovo', de: 'SRB', facto: 'KOS', no: l('DZA AGO ARG ARM AZE BLR BTN BOL BIH BWA BRA KHM CMR CPV CHL CHN COD COG CUB CYP ECU GNQ ERI ETH GEO GRC GTM IND IDN IRN IRQ JAM KAZ KGZ PRK LAO LBN MLI MUS MEX MDA MNG MAR MOZ MMR NAM NPL NIC NGA PRY PHL ROU RUS RWA VCT STP SRB SYC SVK ZAF SSD ESP LKA TJK TTO TUN TKM UGA UKR URY UZB VEN VNM ZMB ZWE BDI PNG DMA SLB MDG TGO CAF NRU VAT'), nota: 'Lo reconocen 110 de los 193 miembros de la ONU. Ocho que lo habían reconocido han anunciado después que lo retiran.' },
  TWN: { nombre: 'Taiwán', de: 'CHN', facto: 'TWN', si: l('TWN PRY GTM BLZ SWZ HTI VAT KNA LCA VCT MHL PLW TUV') },
  CYN: { nombre: 'Chipre del Norte', de: 'CYP', facto: 'CYN', si: l('CYN TUR') },
  SOL: { nombre: 'Somalilandia', de: 'SOM', facto: 'SOL', si: l('SOL ISR') },
  X_ABJ: { nombre: 'Abjasia', de: 'GEO', facto: 'X_ABJ', si: l('X_ABJ RUS NIC VEN SYR'), nota: 'Lo reconocen Rusia, Nicaragua, Venezuela y Siria. Nauru retiró su reconocimiento en julio de 2026.' },
  X_OSE: { nombre: 'Osetia del Sur', de: 'GEO', facto: 'X_OSE', si: l('X_OSE RUS NIC VEN SYR'), nota: 'Lo reconocen Rusia, Nicaragua, Venezuela y Siria. Nauru retiró su reconocimiento en julio de 2026.' },
  X_TRA: { nombre: 'Transnistria', de: 'MDA', facto: 'X_TRA', si: l('X_TRA') },
  X_CRI: { nombre: 'Crimea', desde: 2014, de: 'UKR', facto: 'RUS', si: l('RUS AFG CUB PRK KGZ NIC SDN ZWE'), anexion: true, nota: 'Anexionada por Rusia en 2014. Reconocen el referéndum Afganistán, Cuba, Corea del Norte, Kirguistán, Nicaragua, Sudán y Zimbabue. Siria lo hacía con Asad; el nuevo gobierno restableció relaciones con Ucrania en 2026.' },
  X_UCR: { nombre: 'Este y sur de Ucrania', desde: 2022, de: 'UKR', facto: 'RUS', si: l('RUS PRK'), anexion: true, frente: 'UKR', nota: 'Anexión rusa de 2022. Solo la reconoce Corea del Norte; Siria la reconocía con Asad y la anuló en abril de 2026.' },
  X_GOL: { nombre: 'Altos del Golán', de: 'SYR', facto: 'ISR', si: l('ISR USA COL'), anexion: true, nota: 'Ocupados por Israel desde 1967 y anexionados en 1981. Reconocen la anexión Estados Unidos (2019) y Colombia (agosto de 2026).' },
  X_FAR: { nombre: 'Zona de las FAR', desde: 2023, de: 'SDN', facto: 'X_FAR', si: ['X_FAR'], rebelde: true, frente: 'SDN' },
  X_HUT: { nombre: 'Zona hutí', de: 'YEM', facto: 'X_HUT', si: ['X_HUT'], rebelde: true, frente: 'YEM' },
  X_LNA: { nombre: 'Zona del Ejército Nacional Libio', de: 'LBY', facto: 'X_LNA', si: ['X_LNA'], rebelde: true, frente: 'LBY' },
  // region: la región de tensión que ocupa casi entera; en el mapa de facto no se pinta encima
  X_AA: { nombre: 'Rakáin (Ejército de Arakán)', desde: 2024, de: 'MMR', facto: 'X_AA', si: ['X_AA'], rebelde: true, frente: 'MMR', region: 'Rakáin', texto: 'El Ejército de Arakán controla 14 de los 17 municipios del estado de Rakáin. La junta militar conserva la capital, Sittwe, el puerto de Kyaukphyu y la isla de Manaung.' },
  SAH: { nombre: 'Sáhara Occidental', de: 'MAR', facto: 'SAH', no: l('MAR USA ISR FRA PRY'), pendiente: true, texto: 'Para la ONU, territorio pendiente de descolonización. El Frente Polisario controla la franja al este del muro; Marruecos ocupa el resto y lo reclama entero.' },
  X_SOC: { nombre: 'Sáhara Occidental ocupado', de: 'SAH', facto: 'MAR', si: l('MAR USA ISR FRA PRY'), anexion: true, frente: 'SAH', texto: 'Bajo control de Marruecos, al oeste del muro. Para la ONU es un territorio pendiente de descolonización.' },
  // amplio: lo reconoce la gran mayoría; solo cambia en la vista de quien no lo reconoce. Lista: Wikipedia, «International recognition of Israel», febrero de 2026
  ISR: { nombre: 'Israel', de: 'PSX', facto: 'ISR', no: l('AFG DZA BGD BRN COM DJI IDN IRN IRQ KWT LBN LBY MYS PRK OMN PAK QAT SAH SAU SOM SDN SYR TUN YEM X_HUT'), amplio: true, texto: 'Miembro de la ONU desde 1949. Lo reconocen 169 de los otros 192 Estados miembros; 23 no lo reconocen, casi todos de mayoría musulmana.' },
  PSX: { nombre: 'Palestina', de: 'PSX', facto: 'PSX', no: l('AUT BEL CMR HRV DNK ERI EST FJI FIN DEU GRC ISR ITA JPN KIR LVA LIE LTU MHL FSM MDA MMR NRU NLD NZL MKD PLW PAN WSM SGP SLB KOR CHE TON TUV USA'), nota: 'Observador en la ONU. La reconocen 157 de los 193 miembros; en septiembre de 2025 se sumaron Francia, Reino Unido, Canadá, Australia, Portugal y otros.' }
}
// Fecha del trazado de los frentes (scripts/geo.mjs): se muestra en la cabecera y en la leyenda
export const FRENTES_FECHA = 'principios de 2026'
// Territorios dependientes que otro Estado reclama
export const RECLAMADOS = { GIB: 'ESP', FLK: 'ARG', SGS: 'ARG' }
export const reconoce = (id, v) => {
  const d = DISPUTAS[id]
  return d.si ? d.si.includes(v) : !d.no.includes(v)
}
// Línea temporal: año que se está viendo (nulo: hoy). Una disputa posterior a ese año no cuenta.
let ANO = null
// ocultas: disputas que ese año se dibujan con otro contorno (capa de historia-facto.json)
let OCULTAS = new Set()
export const ponerAnoDisputas = (a, ocultas = []) => { ANO = a; OCULTAS = new Set(ocultas) }
export const disputa = id => { const d = DISPUTAS[id]; return d && !OCULTAS.has(id) && (!ANO || !d.desde || d.desde <= ANO) ? d : null }
export function dueno(u, v) {
  const d = disputa(u.id)
  if (!d) return DISPUTAS[u.id] ? DISPUTAS[u.id].de : u.sov
  if (!v) return d.facto
  return reconoce(u.id, v) ? d.facto : d.de
}
// Zona rayada: lo que se ve no coincide con el control real, o el estatus está pendiente
export function rayada(u, v) {
  const d = disputa(u.id)
  if (!d || (!v && d.amplio)) return false
  return !v || !!d.pendiente || !reconoce(u.id, v)
}
// Escaños, de izquierda a derecha
export const PARLAMENTOS = {
  // saliente: mientras siga en el cargo tras esas elecciones, se muestra en funciones
  ESP: { camara: 'Congreso de los Diputados', fecha: 'Elecciones del 29 de noviembre de 2026', saliente: 'Pedro Sánchez', g: [['Adelante Andalucía', 4, '#1f9d6b', 'Q107536339'], ['Frente Amplio', 10, '#c2417e', 'Q138573554'], ['EH Bildu', 7, '#8bbf3f', 'Q1029761'], ['Compromís', 3, '#e8743a', 'Q141750621'], ['BNG', 2, '#7fb2dd', 'Q885433'], ['ERC', 11, '#e8b02e', 'Q150068'], ['PSOE', 117, '#d8413a', 'Q138198'], ['PNV', 3, '#3c8a4a', 'Q43093'], ['CC', 2, '#f0d84a', 'Q1104327'], ['Junts', 5, '#2fb3a8', 'Q97155800'], ['PP y UPN', 134, '#3a86cc', 'Q185088'], ['Vox', 52, '#62a83a', 'Q15630787']] },
  DEU: { camara: 'Bundestag', fecha: 'Elecciones de febrero de 2025', g: [['Die Linke', 64, '#b5387f', 'Q49764'], ['SPD', 120, '#d8413a', 'Q49768'], ['Verdes', 85, '#4f9a3c', 'Q49766'], ['SSW', 1, '#6fa0d8', 'Q161545'], ['CDU/CSU', 208, '#7b8084', 'Q49762'], ['AfD', 152, '#2f9ad0', 'Q6721203']] },
  GBR: { camara: 'Cámara de los Comunes', fecha: 'Elecciones de julio de 2024', g: [['Sinn Féin', 7, '#2f7a58', 'Q76382'], ['Verdes', 4, '#6ab04a', 'Q9669'], ['SNP', 9, '#ecd04a', 'Q10658'], ['Laboristas', 411, '#d8413a', 'Q9630'], ['Otros', 21, '#9a958a'], ['Liberal demócratas', 72, '#eda13a', 'Q9624'], ['Conservadores', 121, '#3a78c4', 'Q9626'], ['Reform UK', 5, '#35b3c8', 'Q104721252']] }
}

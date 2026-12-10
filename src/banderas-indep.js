// Banderas que usan los movimientos independentistas (vista de secesionismo), por el nombre en castellano
// de la región o territorio. Archivos de Wikimedia Commons, comprobados uno a uno. Donde el movimiento usa
// la bandera oficial (Escocia, Bretaña, Córcega, Flandes…) no hace falta: se usa la de banderas.json.
const ARCHIVOS = {
  'Cataluña': 'Estelada blava.svg',
  'Galicia': 'Bandeira galega nacionalista.svg',
  'Canarias': 'Bandera Canarias Libre.svg',
  'Andalucía': 'Bandera Andalucía Libre.svg',
  'Cerdeña': 'Bandera nacionalista sarda.svg',
  'Irlanda del Norte': 'Flag of Ireland.svg',
  'Chechenia': 'Flag of the Chechen Republic of Ichkeria.svg',
  'Tíbet': 'Flag of Tibet.svg',
  'Xinjiang': 'Kokbayraq flag.svg',
  'Ambazonia': 'Flag of Ambazonia.svg',
  'Biafra': 'Flag of Biafra.svg',
  'Cabinda': 'Flag of Cabinda.svg',
  'Patani': 'Flag of Pattani.svg',
  'Kurdistán iraní': 'Flag of Kurdistan.svg',
  'Sureste kurdo': 'Flag of Kurdistan.svg',
  'Kurdistán iraquí': 'Flag of Kurdistan.svg',
  'Baluchistán': 'Balochistan Flag.svg',
  'Hawái': 'Kanaka Maoli flag.svg',
  'Nueva Caledonia': 'Flag of FLNKS.svg',
  'Puerto Rico': 'Flag of the Puerto Rican Independence Party.svg',
}
const commons = n => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(n)
export const banderaIndep = nombre => ARCHIVOS[nombre] && commons(ARCHIVOS[nombre])

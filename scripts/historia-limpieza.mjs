// Limpieza de los líderes de la línea temporal (la usa scripts/historia.mjs; también se puede ejecutar sola sobre
// public/data/historia-lideres.json). Los fallos los encuentra scripts/historia-auditoria.mjs.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
// Cargos que la cadena de predecesores (P1365) mete en la lista equivocada (p. ej. el primer ministro sirio como jefe del Estado)
const EXCLUIR = JSON.parse(fs.readFileSync('scripts/historia-excluir.json'))
// Gobiernos en el exilio que perdieron el reconocimiento: dejan de contar desde esa fecha (el mapa es de facto).
// Polonia: los Aliados reconocieron al Gobierno de Varsovia el 5 de julio de 1945.
const EXILIO = { POL: { hasta: '1945-07-05', nombres: /Raczkiewicz|Zaleski|Ostrowski|Raczyński|Sabbat|Kaczorowski|Arciszewski|Bór-Komorowski|Tomaszewski|Odzierzyński|Hryniewski|Mackiewicz|Zawisza|Muzyczka|Szczepanik|Kwapiński|Gomułka Jan/ } }
export function limpiar(out) {
  for (const [p, d] of Object.entries(out)) for (const [k, l0] of Object.entries(d)) {
    let l = l0.filter(e => !EXCLUIR[p]?.[k]?.includes(e.cargo))
    const ex = EXILIO[p]
    if (ex) l = l.filter(e => !(ex.nombres.test(e.nombre) && e.ini > ex.hasta)).map(e => ex.nombres.test(e.nombre) && (!e.fin || e.fin > ex.hasta) ? { ...e, fin: ex.hasta } : e)
    // Fechas de fin anteriores al inicio se descartan; los mandatos abiertos de antes de 1900 no valen (Horik II, año 854)
    for (const e of l) if (e.fin && e.fin < e.ini) e.fin = null
    l = l.filter(e => e.fin || e.ini >= '1900').sort((a, b) => a.ini.localeCompare(b.ini))
    // Un mandato sin fin termina cuando empieza el siguiente titular del mismo cargo
    for (const e of l) if (!e.fin) { const sig = l.find(o => o.q !== e.q && o.ini > e.ini && o.cargo === e.cargo); if (sig) e.fin = sig.ini }
    d[k] = l
  }
  return out
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = 'public/data/historia-lideres.json'
  fs.writeFileSync(f, JSON.stringify(limpiar(JSON.parse(fs.readFileSync(f)))))
  console.log('Líderes limpiados')
}

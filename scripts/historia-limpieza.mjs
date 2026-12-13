// Limpieza de los líderes de la línea temporal (la usa scripts/historia.mjs; también se puede ejecutar sola sobre
// public/data/historia-lideres.json). Los fallos los encuentra scripts/historia-auditoria.mjs.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
// Cargos que la cadena de predecesores (P1365) mete en la lista equivocada (p. ej. el primer ministro sirio como jefe del Estado)
const EXCLUIR = JSON.parse(fs.readFileSync('scripts/historia-excluir.json'))
// Gobiernos en el exilio que perdieron el reconocimiento: dejan de contar desde esa fecha (el mapa es de facto).
// Polonia: los Aliados reconocieron al Gobierno de Varsovia el 5 de julio de 1945.
const EXILIO = { POL: { hasta: '1945-07-05', nombres: /Raczkiewicz|Zaleski|Ostrowski|Raczyński|Sabbat|Kaczorowski|Arciszewski|Bór-Komorowski|Tomaszewski|Odzierzyński|Hryniewski|Mackiewicz|Zawisza|Muzyczka|Szczepanik|Kwapiński|Gomułka Jan/ } }
// Gobiernos que el mapa atribuye a otro territorio: la República de China gobernó el continente hasta el 1 de octubre de 1949
// (proclamación de la República Popular); hasta entonces sus jefes van con China y desde entonces con Taiwán
const TRASPASO = [{ de: 'TWN', a: 'CHN', hasta: '1949-10-01' }]
const solape = (a, b) => (new Date(Math.min(new Date(a.fin || '2100'), new Date(b.fin || '2100'))) - new Date(a.ini > b.ini ? a.ini : b.ini)) / 864e5
export function limpiar(out) {
  for (const { de, a, hasta } of TRASPASO) for (const k of ['estado', 'gobierno']) {
    const l = out[de]?.[k] || [], d = ((out[a] ??= {})[k] ??= [])
    for (const e of l.filter(e => e.ini < hasta)) {
      if (!d.some(o => o.q === e.q && o.ini === e.ini)) d.push({ ...e, fin: !e.fin || e.fin > hasta ? hasta : e.fin })
    }
    if (out[de]) out[de][k] = l.filter(e => !e.fin || e.fin > hasta).map(e => e.ini < hasta ? { ...e, ini: hasta } : e)
  }
  for (const [p, d] of Object.entries(out)) for (const [k, l0] of Object.entries(d)) {
    // Se excluye un cargo entero (Q del cargo) o un mandato concreto mal fechado en Wikidata (Qpersona:inicio)
    let l = l0.filter(e => !EXCLUIR[p]?.[k]?.some(x => x === e.cargo || !e.man && x === e.q + ':' + e.ini))
    const ex = EXILIO[p]
    if (ex) l = l.filter(e => !(ex.nombres.test(e.nombre) && e.ini > ex.hasta)).map(e => ex.nombres.test(e.nombre) && (!e.fin || e.fin > ex.hasta) ? { ...e, fin: ex.hasta } : e)
    // Un título nobiliario sin fecha de fin termina cuando empieza el siguiente titular, sea del cargo que sea
    // (Guillermo IV de Luxemburgo no puede llegar hasta 2025)
    for (const e of l) if (e.nob && !e.fin) { const sig = l.filter(o => o.q !== e.q && o.ini > e.ini).sort((a, b) => a.ini.localeCompare(b.ini))[0]; if (sig) e.fin = sig.ini }
    // Los títulos nobiliarios (P97) incluyen pretendientes (Juan de Borbón como «rey de España» en 1941-1977): solo valen si
    // nadie más ocupa el cargo esas fechas
    l = l.filter(e => !e.nob || e.man || !l.some(o => !o.nob && o.q !== e.q && o.ini < (e.fin || '9999') && (o.fin || '9999') > e.ini && solape(o, e) > 60))
    // El historial del país (P35/P6) cede ante el cargo con titulares (P39) cuando chocan: en los reinos de la Commonwealth
    // P35 trae a los gobernadores generales, que no son el jefe del Estado
    l = l.filter(e => !/^P(35|6)$/.test(e.cargo) || !l.some(o => !/^P(35|6)$/.test(o.cargo) && !o.mon && !o.nob && !o.man && o.q !== e.q && o.ini < (e.fin || '9999') && (o.fin || '9999') > e.ini && solape(o, e) > 60))
    // Los monarcas encontrados por jurisdicción (mon) solo rellenan los periodos sin otro titular
    l = l.filter(e => !e.mon || !l.some(o => !o.mon && o.ini < (e.fin || '9999') && (o.fin || '9999') > e.ini))
    // Monarcas por jurisdicción ambiguos: si dos cargos distintos de monarca coinciden en el tiempo (sultanes malayos,
    // maharajás indios), son reinos internos y no la jefatura del país
    l = l.filter(e => !e.mon || !l.some(o => o.mon && o.cargo !== e.cargo && o.ini < (e.fin || '9999') && (o.fin || '9999') > e.ini))
    // La misma persona dos veces con mandatos que se solapan (de dos fuentes): se unen
    l = l.sort((a, b) => a.ini.localeCompare(b.ini)).reduce((acc, e) => { const o = acc.find(x => x.q === e.q && x.ini <= (e.fin || '9999') && (x.fin || '9999') >= e.ini); if (o) { if (!o.fin || (e.fin && e.fin > o.fin) || !e.fin) o.fin = !o.fin || !e.fin ? null : e.fin > o.fin ? e.fin : o.fin; o.foto ||= e.foto; o.partido ||= e.partido } else acc.push({ ...e }); return acc }, [])
    // Fechas de fin anteriores al inicio se descartan; los mandatos abiertos de antes de 1900 no valen (Horik II, año 854)
    for (const e of l) if (e.fin && e.fin < e.ini) e.fin = null
    // Nadie reinó o gobernó desde antes de 1840 hasta el siglo XX (Felipe II como rey de Nápoles hasta 1946)
    l = l.filter(e => (e.fin || e.ini >= '1900') && e.ini >= '1840').sort((a, b) => a.ini.localeCompare(b.ini))
    // Un mandato sin fin termina cuando empieza el siguiente titular del mismo cargo
    for (const e of l) if (!e.fin) { const sig = l.find(o => o.q !== e.q && o.ini > e.ini && o.cargo === e.cargo); if (sig) e.fin = sig.ini }
    // Las filas manuales y los reinos solo ocupan los tramos sin otro titular: se recortan a esos huecos
    const otros = l.filter(e => !e.man)
    const huecos = []
    for (const e of l.filter(e => e.man)) {
      let tramos = [[e.ini, e.fin || '9999']]
      for (const o of otros) if (o.q !== e.q) tramos = tramos.flatMap(([a, b]) => { const oi = o.ini, of = o.fin || '9999'; if (of <= a || oi >= b) return [[a, b]]; return [...(oi > a ? [[a, oi]] : []), ...(of < b ? [[of, b]] : [])] })
      for (const [a, b] of tramos) if ((new Date(b === '9999' ? '2100' : b) - new Date(a)) / 864e5 > 3) huecos.push({ ...e, ini: a, fin: b === '9999' ? null : b })
    }
    l = [...otros, ...huecos]
    l = l.sort((a, b) => a.ini.localeCompare(b.ini))
    // Fechas que Wikidata solo tiene con el año (1958-01-01) chocan con el titular anterior o siguiente del mismo cargo:
    // se ajustan a la fecha precisa del otro (Verwoerd «desde 1958» empieza cuando acaba Strijdom)
    const soloAno = f => /-01-01$/.test(f || '')
    for (const x of l) for (const y of l) if (x !== y && x.cargo === y.cargo && x.q !== y.q && x.ini < y.ini && x.fin && x.fin > y.ini && (!y.fin || y.fin > x.fin)) {
      if (soloAno(y.ini) && !soloAno(x.fin)) y.ini = x.fin
      else if (soloAno(x.fin)) x.fin = y.ini
    }
    d[k] = l
  }
  return out
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = 'public/data/historia-lideres.json'
  fs.writeFileSync(f, JSON.stringify(limpiar(JSON.parse(fs.readFileSync(f)))))
  console.log('Líderes limpiados')
}

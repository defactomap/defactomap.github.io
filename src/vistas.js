// Vistas temáticas del mapa: colores y leyenda de cada una
import { APOYO } from './apoyo.js'
import { PARLAMENTOS } from './reconocimiento.js'
import { colorConflicto, leyendaConflictos } from './conflictos.js'
import { leyendaPueblos } from './pueblos.js'

export const VISTAS = [
  ['facto', '◩', 'De facto'],
  ['conflictos', '⚔', 'Conflictos'],
  ['secesionismos', '✊', 'Secesionismos'],
  ['pueblos', '❖', 'Pueblos'],
  ['politica', '⚖', 'Política'],
  ['demografia', '👥', 'Demografía'],
  ['militar', '🛡', 'Militar'],
  ['ficcion', '✦', 'Ficción']
]
const GRIS = '#4b5355', SIN = '#3a4143'
// Escala secuencial de claro a oscuro, legible sobre el mar
const ESC = ['#f4e6b0', '#efc66d', '#e79a48', '#d96b37', '#bb4231', '#8c2530', '#5c1631']
export const POS = [
  ['extrema izquierda', '#7d1420'], ['izquierda', '#c8372d'], ['centroizquierda', '#e9846a'], ['centrismo', '#e3bd5b'],
  ['centroderecha', '#7ea6d8'], ['derecha', '#3d6db6'], ['extrema derecha', '#1d3474']
]
const POS_C = Object.fromEntries(POS)
POS_C['libertarismo de derecha'] = POS_C.derecha
// Eje izquierda-derecha: 0 extrema izquierda … 6 extrema derecha
const EJE = { 'extrema izquierda': 0, 'izquierda radical': 0.5, 'izquierda': 1, 'centroizquierda': 2, 'centrismo': 3, 'partido atrapalotodo': 3, 'moderado': 3, 'sincretismo político': 3, 'centroderecha': 4, 'derecha': 5, 'libertarismo de derecha': 5, 'derecha alternativa': 5.5, 'extrema derecha': 6, 'extrema dreta': 6 }
const media = l => l.reduce((a, b) => a + b, 0) / l.length
const posPartido = (q, partidos) => { const l = (partidos[q]?.pos || []).map(p => EJE[p]).filter(v => v != null); return l.length ? media(l) : null }
// Posición del país: media del parlamento ponderada por escaños (si se conoce al menos el 60 %), si no, la del partido que gobierna
export function ejePais(id, { info, partidos }) {
  const g = PARLAMENTOS[id]?.g
  if (g) {
    let s = 0, n = 0, total = 0
    for (const [, esc, , q, pos] of g) { total += esc; const v = pos ?? posPartido(q, partidos); if (v != null) { s += v * esc; n += esc } }
    if (total && n / total >= 0.6) return { v: s / n, de: 'parlamento', parte: n / total }
  }
  const p = info.paises[id], q = p?.gobierno?.partidoId || p?.estado?.partidoId
  const v = posPartido(q, partidos)
  return v != null ? { v, de: 'gobierno' } : null
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
export function colorEje(v) {
  const i = Math.min(5, Math.floor(v)), t = v - i, a = hex(POS[i][1]), b = hex(POS[i + 1][1])
  return '#' + a.map((x, k) => Math.round(x + (b[k] - x) * t).toString(16).padStart(2, '0')).join('')
}
export const nombreEje = v => POS[Math.round(v)][0]
const BLOQ = [['OTAN', '#4f86d4'], ['OTSC', '#c8372d'], ['OCS (sin alianza militar)', '#e3bd5b']]

const n = (v, d = 1) => v.toLocaleString('es', { maximumFractionDigits: d })
export function cifra(v, u) {
  if (u === '$') return v >= 1e9 ? `${n(v / 1e9)} mil millones $` : v >= 1e6 ? `${n(v / 1e6)} millones $` : `${n(v, 0)} $`
  if (u === 'personas') return v >= 1e6 ? `${n(v / 1e6)} millones` : n(v, 0)
  return `${n(v)} ${u === '%' ? '%' : u}`
}

// Apoyo a la independencia de un lugar (en %), si hay cifra
export function apoyo(nombre) {
  const a = APOYO[nombre]
  if (!a) return undefined
  if (a.sin) return null
  // «Seguir en España» no es una cifra de independencia: se pinta como sin encuesta
  return a.contra ? null : a.si
}
const tramoApoyo = v => v == null ? '#8a8f86' : ESC[v < 10 ? 0 : v < 20 ? 1 : v < 35 ? 2 : v < 50 ? 3 : v < 65 ? 4 : v < 80 ? 5 : 6]

// Cortes por cuantiles, para que cada color agrupe un número parecido de países
function cortes(vals) {
  const s = vals.filter(v => v != null).sort((a, b) => a - b)
  return ESC.slice(1).map((_, i) => s[Math.floor(s.length * (i + 1) / ESC.length)])
}

// Devuelve { tono(id, unidad), leyenda } para la vista elegida
export function vista(modo, ind, { info, partidos, armados }, indicador) {
  const P = ind.paises || {}
  if (modo === 'conflictos') return {
    tono: id => colorConflicto(id, armados.has(id)) || GRIS,
    leyenda: leyendaConflictos(GRIS)
  }
  if (modo === 'secesionismos') return {
    tono: (id, u) => { const v = apoyo(u?.nombre); return v === undefined ? GRIS : tramoApoyo(v) },
    region: nombre => { const v = apoyo(nombre); return v === undefined ? null : tramoApoyo(v) },
    leyenda: `<b>Apoyo a la independencia</b>${['menos del 10 %', '10-20 %', '20-35 %', '35-50 %', '50-65 %', '65-80 %', 'más del 80 %'].map((t, i) => `<p><i style="background:${ESC[i]}"></i>${t}</p>`).join('')}<p><i style="background:#8a8f86"></i>Sin encuesta fiable (se explica en la ficha)</p><p class="sub">Encuestas y referéndums; no votos a partidos.</p>`
  }
  if (modo === 'pueblos') return { tono: () => SIN, leyenda: leyendaPueblos }
  if (modo === 'politica') return {
    tono: id => { if (!info.paises[id]) return SIN; const e = ejePais(id, { info, partidos }); return e ? colorEje(e.v) : GRIS },
    leyenda: `<b>Orientación política</b><div class="degradado" style="background:linear-gradient(90deg,${POS.map(p => p[1]).join(',')})"></div><p class="extremos"><span>Extrema izquierda</span><span>Centro</span><span>Extrema derecha</span></p><p><i style="background:${GRIS}"></i>Sin datos suficientes</p><p class="sub">Media del parlamento ponderada por escaños. Si no hay parlamento o se desconoce la posición de más del 40 % de los escaños, cuenta el partido de quien gobierna. Posiciones: Wikidata.</p>`
  }
  if (modo === 'demografia' || modo === 'militar') {
    const ks = Object.entries(ind.ind || {}).filter(([, d]) => d.g === modo).map(([k]) => k)
    if (modo === 'militar') ks.push('bloque', 'nuclear')
    const k = ks.includes(indicador) ? indicador : ks[0]
    const sel = `<select id="indicador" aria-label="Dato">${ks.map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${x === 'bloque' ? 'Alianzas militares' : x === 'nuclear' ? 'Armas nucleares' : ind.ind[x].n + (ind.ind[x].u === '$' ? ' (dólares)' : ind.ind[x].u.startsWith('%') ? ` (${ind.ind[x].u})` : '')}</option>`).join('')}</select>`
    if (k === 'bloque') return {
      indicador: k,
      tono: id => { const b = P[id]?.bloques || []; return b.includes('OTAN') ? BLOQ[0][1] : b.includes('OTSC') ? BLOQ[1][1] : b.includes('OCS') ? BLOQ[2][1] : GRIS },
      leyenda: sel + BLOQ.map(([t, c]) => `<p><i style="background:${c}"></i>${t}</p>`).join('') + `<p><i style="background:${GRIS}"></i>Ninguna de ellas</p><p class="sub">Miembros actuales, según Wikidata.</p>`
    }
    if (k === 'nuclear') return {
      indicador: k,
      tono: id => P[id]?.nuclear === 'Declarada' ? '#d96b37' : P[id]?.nuclear ? '#efc66d' : GRIS,
      leyenda: sel + `<p><i style="background:#d96b37"></i>Armas nucleares declaradas</p><p><i style="background:#efc66d"></i>No declaradas (Israel)</p><p class="sub">Según el SIPRI.</p>`
    }
    const d = ind.ind[k], c = cortes(Object.values(P).map(p => p[k]?.[0]))
    return {
      indicador: k,
      tono: id => { const v = P[id]?.[k]?.[0]; return v == null ? SIN : ESC[c.findIndex(x => v < x) < 0 ? ESC.length - 1 : c.findIndex(x => v < x)] },
      leyenda: sel + ESC.map((col, i) => `<p><i style="background:${col}"></i>${i ? (i === ESC.length - 1 ? 'más de ' : '') + cifra(c[i - 1], d.u) : 'menos de ' + cifra(c[0], d.u)}</p>`).join('') + `<p><i style="background:${SIN}"></i>Sin datos</p><p class="sub">Banco Mundial, último año disponible (${ind.fecha ? 'descargado el ' + ind.fecha : ''}).</p>`
    }
  }
  return null
}

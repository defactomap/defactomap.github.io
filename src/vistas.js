// Vistas temáticas del mapa: colores y leyenda de cada una
import { APOYO } from './apoyo.js'

export const VISTAS = [
  ['facto', '◩', 'De facto'],
  ['conflictos', '⚔', 'Conflictos'],
  ['secesionismos', '✊', 'Secesionismos'],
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
    tono: id => armados.has(id) ? '#7a4a40' : GRIS,
    leyenda: `<b>Conflictos</b><p><i style="background:#7a4a40"></i>País con zonas en manos de grupos armados</p><p>Rojo: zonas armadas y frentes. Rayado: territorio disputado.</p>`
  }
  if (modo === 'secesionismos') return {
    tono: (id, u) => { const v = apoyo(u?.nombre); return v === undefined ? GRIS : tramoApoyo(v) },
    region: nombre => { const v = apoyo(nombre); return v === undefined ? null : tramoApoyo(v) },
    leyenda: `<b>Apoyo a la independencia</b>${['menos del 10 %', '10-20 %', '20-35 %', '35-50 %', '50-65 %', '65-80 %', 'más del 80 %'].map((t, i) => `<p><i style="background:${ESC[i]}"></i>${t}</p>`).join('')}<p><i style="background:#8a8f86"></i>Sin encuesta fiable (se explica en la ficha)</p><p class="sub">Encuestas y referéndums; no votos a partidos.</p>`
  }
  if (modo === 'politica') return {
    tono: id => {
      const p = info.paises[id]; if (!p) return SIN
      const q = p.gobierno?.partidoId || p.estado?.partidoId
      return POS_C[partidos[q]?.pos?.[0]] || GRIS
    },
    leyenda: `<b>Partido de quien gobierna</b>${POS.map(([t, c]) => `<p><i style="background:${c}"></i>${t[0].toUpperCase() + t.slice(1)}</p>`).join('')}<p><i style="background:${GRIS}"></i>Sin partido, sin posición clara o sin datos</p><p class="sub">Posición izquierda-derecha del partido, según Wikidata.</p>`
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

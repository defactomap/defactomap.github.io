// Conflictos armados en curso: en qué participa cada país, en qué bando, y qué tropas extranjeras tiene
let D = { conflictos: {}, tropas: {} }, porPais = {}
const INT = ['Guerra mayor', 'Guerra menor', 'Conflicto', 'Escaramuzas']
export const COLOR_INT = ['#7d1d17', '#b2382a', '#d0703f', '#d9a55f']
export const COLOR_FUERA = '#4f6f99', COLOR_APOYO = '#8a7fb0'

export function ponerConflictos(d) {
  D = d; porPais = {}
  for (const [k, c] of Object.entries(d.conflictos)) {
    const marca = (id, papel, lado) => (porPais[id] ??= []).push({ k, c, papel, lado })
    c.bandos.forEach((b, i) => { b.c.forEach(id => marca(id, 'combate', i)); b.a.forEach(id => marca(id, 'apoyo', i)) })
    for (const id of c.lugar) if (!c.bandos.some(b => b.c.includes(id) || b.a.includes(id))) marca(id, 'lugar', -1)
  }
}

// Cómo está implicado un país: 'lugar' (hay guerra en su territorio, con su intensidad), 'fuera' o 'apoyo'
export function implicacion(id) {
  const l = porPais[id]; if (!l) return null
  const enCasa = l.filter(x => x.c.lugar.includes(id))
  if (enCasa.length) return { tipo: 'lugar', intensidad: Math.min(...enCasa.map(x => x.c.intensidad)) }
  if (l.some(x => x.papel === 'combate')) return { tipo: 'fuera' }
  return { tipo: 'apoyo' }
}
export const colorConflicto = (id, armado) => {
  const m = implicacion(id)
  if (!m) return armado ? COLOR_INT[2] : null
  return m.tipo === 'lugar' ? COLOR_INT[armado ? Math.min(m.intensidad, 2) : m.intensidad] : m.tipo === 'fuera' ? COLOR_FUERA : COLOR_APOYO
}
export const leyendaConflictos = gris => `<b>Conflictos armados</b>${INT.map((t, i) => `<p><i style="background:${COLOR_INT[i]}"></i>${t} en su territorio</p>`).join('')}<p><i style="background:${COLOR_FUERA}"></i>Combate fuera de su territorio</p><p><i style="background:${COLOR_APOYO}"></i>Solo apoya a un bando</p><p><i style="background:${gris}"></i>Sin implicación conocida</p><p class="sub">Pulsa un país para ver sus conflictos, su bando y las tropas extranjeras. Fuente: Wikipedia.</p>`

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const lista = (ids, U, max = 6) => { const n = ids.map(i => U[i]?.nombre).filter(Boolean); return n.length > max ? n.slice(0, max).join(', ') + ` y ${n.length - max} más` : n.join(', ') }

// Bloques de la ficha de un país en la vista de conflictos
export function bloqueConflictos(id, U) {
  // Primero las guerras en su territorio; luego por intensidad y de lo general a lo particular
  const casa = x => x.c.lugar.includes(id) && x.papel !== 'apoyo' ? 0 : 1
  const l = (porPais[id] || []).slice().sort((a, b) => casa(a) - casa(b) || a.c.intensidad - b.c.intensidad || a.c.fila - b.c.fila || a.c.prof - b.c.prof)
  const nombre = U[id].nombre
  const item = ({ c, papel, lado }) => {
    const mio = c.bandos[lado], otros = c.bandos.filter((_, i) => i !== lado)
    const con = mio ? mio.c.filter(x => x !== id).concat(mio.a.filter(x => x !== id)) : []
    const contra = otros.flatMap(b => b.c)
    const gruposContra = otros.flatMap(b => b.g).slice(0, 4)
    const gruposCon = mio ? mio.g.slice(0, 3) : []
    const bando = papel === 'lugar'
      ? `<p>En su territorio. Combaten: ${c.bandos.map(b => [lista(b.c, U, 4), b.g.slice(0, 2).join(', ')].filter(Boolean).join(', ')).filter(Boolean).map(esc).join(' <b>contra</b> ')}</p>`
      : `<p><b>${papel === 'apoyo' ? 'Apoya a un bando' : 'Combate'}</b>${con.length || gruposCon.length ? ` junto a ${esc([lista(con, U), gruposCon.join(', ')].filter(Boolean).join(', '))}` : ''}${contra.length || gruposContra.length ? ` <b>contra</b> ${esc([lista(contra, U), gruposContra.join(', ')].filter(Boolean).join(', '))}` : ''}</p>`
    return `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.n[0].toUpperCase() + c.n.slice(1))}</a> <small class="int i${c.intensidad}">${INT[c.intensidad]}${c.inicio && c.prof === 1 ? ', desde ' + c.inicio : ''}</small>${bando}</li>`
  }
  const vistos = l.slice(0, 8), resto = l.slice(8)
  const conflictos = l.length
    ? `<section class="conflictos"><h3>Conflictos (${l.length})</h3><ul>${vistos.map(item).join('')}</ul>${resto.length ? `<details><summary>Ver ${resto.length} más</summary><ul>${resto.map(item).join('')}</ul></details>` : ''}</section>`
    : `<section><h3>Conflictos</h3><p class="sub">${esc(nombre)} no aparece como parte en ningún conflicto armado en curso.</p></section>`

  // Tropas extranjeras: bases y despliegues permanentes, y Estados que combaten en su territorio
  const bases = D.tropas[id] || []
  const combaten = [...new Set(l.filter(x => x.c.lugar.includes(id)).flatMap(x => x.c.bandos.flatMap(b => b.c)).filter(x => x !== id))]
  const fuera = Object.entries(D.tropas).flatMap(([h, bs]) => bs.filter(b => b.de === id).map(() => h))
  const tropas = bases.length || combaten.length
    ? `<section class="tropas"><h3>Tropas extranjeras en ${esc(nombre)}</h3>${bases.map(b => `<p class="fila-t"><b>${esc(U[b.de]?.nombre || b.de)}</b>${b.personal ? ` <small>(${esc(b.personal)} efectivos)</small>` : ''}<span>${esc(b.txt)}</span></p>`).join('')}${combaten.length ? `<p class="fila-t"><b>Combaten en su territorio</b><span>${esc(lista(combaten, U, 12))}</span></p>` : ''}</section>`
    : `<section><h3>Tropas extranjeras</h3><p class="sub">Sin bases ni despliegues extranjeros conocidos.</p></section>`
  const propias = fuera.length ? `<section><h3>Tropas de ${esc(nombre)} en el extranjero</h3><p>${esc(lista([...new Set(fuera)], U, 20))}</p></section>` : ''
  return conflictos + tropas + propias + `<p class="aviso">Conflictos y bandos: <a href="${D.fuentes?.conflictos}" target="_blank" rel="noopener">Wikipedia</a> y el recuadro de cada guerra. Bases: <a href="${D.fuentes?.tropas}" target="_blank" rel="noopener">Wikipedia</a>; puede no estar al día. Datos del ${D.fecha?.split('-').reverse().join('/') || ''}.</p>`
}

// Para la vista de ficción
export const conflictosDe = id => porPais[id] || []
export const tropasEn = id => D.tropas[id] || []
export const conflictoPorClave = k => D.conflictos[k]

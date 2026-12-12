// Línea temporal: ficha de un país en un año pasado (nombre de la época y quién gobernaba).
import { t } from './idioma.js'
import { nombreH } from './historia-nombres.js'

export const PRIMER_ANO = 1886
// Hasta 2019 las fronteras salen de CShapes; desde 2020 se usan las actuales
export const ULTIMO_CSHAPES = 2019
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const fechaN = s => +s.replace(/-/g, '')
// Quién ocupaba el cargo el 1 de julio de ese año
const en = (l, f) => (l || []).filter(e => fechaN(e.ini) <= f && (!e.fin || fechaN(e.fin) >= f))
// Nombre de una pieza histórica en esa fecha: el de la época o, si no hay, el del país actual
export const nombreHist = (p, f, U) => { const n = nombreH(p.n, f), u = U[p.id]; return !n ? u?.nombre || p.n : n === u?.es ? u.nombre : t(n) }

export function fichaHist({ nombre, id, ano, lideres, cshapes }) {
  const f = ano * 10000 + 701, l = lideres[id] || {}
  const lista = (k, titulo) => {
    const ps = en(l[k], f)
    // Si Wikidata da varias personas a la vez (cargos compartidos o fechas que se solapan), se muestran todas
    return `<section><h3>${t(titulo)}</h3>${ps.length ? ps.map(p => `<p><b>${esc(p.nombre)}</b>${p.partido ? ` <em>${esc(p.partido)}</em>` : ''} <small>${p.ini.slice(0, 4)}–${p.fin ? p.fin.slice(0, 4) : ''}</small></p>`).join('') : `<p class="sub">${t('Sin datos para este año.')}</p>`}</section>`
  }
  return `<button class="x" data-cerrar aria-label="${t('Cerrar ficha')}">✕</button><div class="cab"><div><h2>${esc(nombre)}</h2><p>${t('En {0}', ano)}</p></div></div>
  ${lista('estado', 'Jefatura del Estado')}${lista('gobierno', 'Jefatura del Gobierno')}
  <p class="aviso">${t(cshapes ? 'Fronteras: CShapes 2.0 (ETH Zúrich). Cargos: Wikidata. Las colonias aún no muestran su metrópoli; la línea temporal se completa año a año.' : 'Fronteras actuales. Cargos: Wikidata. La línea temporal se completa año a año.')}</p>`
}

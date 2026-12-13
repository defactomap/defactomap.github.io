// Línea temporal: ficha de un país en un año pasado (nombre de la época y quién gobernaba).
import { t, locale, lengua } from './idioma.js'
import { nombreH } from './historia-nombres.js'
import { hemiciclo } from './ficha.js'
import { sinFrontera } from './historia-colonias.js'

export const PRIMER_ANO = 1886
// Hasta 2019 las fronteras salen de CShapes; desde 2020 se usan las actuales
export const ULTIMO_CSHAPES = 2019
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const fechaN = s => +s.replace(/-/g, '')
// Quién ocupaba el cargo el 1 de julio de ese año
// Piezas que comparten país actual con otra (RDA y RFA con Alemania, Vietnam del Sur, Yemen del Sur): sus líderes son solo
// los de sus propios cargos (lista vacía: sin datos todavía); a las demás piezas de ese país no se les muestran esos cargos
const CARGOS_PIEZA = { 'German Democratic Republic': ['Q889294', 'Q2114953', 'Q62569716'], 'Vietnam, Republic of': [], "Yemen, People's Republic of": ['Q137412161'] }
const CLAVE_PIEZA = { 'German Democratic Republic': 'DDR', 'Vietnam, Republic of': 'RVN', "Yemen, People's Republic of": 'YMD' }
const AJENOS = new Set(Object.values(CARGOS_PIEZA).flat())
const dePieza = (l, n) => !l ? l : n in CARGOS_PIEZA ? l.filter(e => CARGOS_PIEZA[n].includes(e.cargo)) : l.filter(e => !AJENOS.has(e.cargo))
const en = (l, f) => (l || []).filter(e => fechaN(e.ini) <= f && (!e.fin || fechaN(e.fin) >= f))
// Nombre de una pieza histórica en esa fecha: el de la época o, si no hay, el del país actual
export const nombreHist = (p, f, U) => { if (p.u) return sinFrontera(p) ? t('Sin fronteras estatales (hoy {0})', U[p.u]?.nombre || p.u) : U[p.u]?.nombre || p.u; const n = nombreH(p.n, f), u = U[p.id]; return !n ? u?.nombre || p.n : n === u?.es ? u.nombre : t(n) }

// Dato de una serie anual (población, PIB): el del año o el más cercano anterior, hasta 10 años atrás
const serie = (o, ano) => { for (let a = ano; a > ano - 10; a--) if (o?.[a] != null) return [o[a], a]; return null }
// Valor con periodo (capital, bandera): el que tiene fechas que cubren el año (si hay varios, el que empezó más tarde); si no, el único sin fechas
const periodo = (l, ano) => { const c = (l || []).filter(([i, f]) => (i || f) && (!i || +i <= ano) && (!f || +f >= ano)); if (c.length) return c.sort((a, b) => (+a[0] || 0) - (+b[0] || 0)).at(-1)[2]; const s = (l || []).filter(([i, f]) => !i && !f); return s.length === 1 ? s[0][2] : null }
const TIPO_C = { 1: 'Guerra colonial', 2: 'Guerra entre Estados', 3: 'Conflicto interno', 4: 'Conflicto interno con intervención extranjera' }
// Conflictos armados del UCDP de ese año en los que el país es escenario o bando
export const conflictosDe = (conf, id) => (conf || []).filter(c => c.loc.includes(id) || c.a.includes('@' + id) || c.b.includes('@' + id))

// Nombre de un partido en el idioma de la web (Wikidata, historia-partidos.json). Los de ParlGov vienen como «nombre propio
// (nombre en inglés)»: si Wikidata no lo tiene en ese idioma, se deja el nombre propio, no el inglés
const propio = n => n.match(/^(.*\S)\s+\(([^()]*)\)$/)
// Si ParlGov junta dos nombres (Convergència Democràtica / Junts per Catalunya), Wikidata solo tiene uno: se dejan los dos
export const nombrePartido = (n, partidos) => { const l = partidos[n]?.l || {}, p = propio(n); return (p && / \/ /.test(p[1]) ? (lengua === 'en' ? p[2] : p[1]) : '') || l[lengua] || (lengua !== 'en' && p?.[1]) || l.en || l.es || n }

export function fichaHist({ nombre, id, ano, lideres, cshapes, zonas = [], datos = {}, conflictos = [], parlamentos = {}, partidos = {}, metropoli = null, U = {} }) {
  // Las piezas que comparten código con otro país (la RDA con Alemania) tienen sus propios datos y parlamento
  const pid = CLAVE_PIEZA[cshapes?.n] || id
  const f = ano * 10000 + 701, l = lideres[id] || {}, d = datos[pid] || {}
  const num = n => n.toLocaleString(locale)
  const pob = serie(d.pob, ano), pib = serie(d.pib, ano), cap = periodo(d.cap, ano), ban = periodo(d.ban, ano)
  const deA = (x, a) => a !== ano ? ` <small>(${t('dato de {0}', a)})</small>` : ''
  const lado = l => l.map(x => x.startsWith('@') ? esc(U[x.slice(1)]?.nombre || x.slice(1)) : esc(x)).join(', ')
  const cs = conflictosDe(conflictos, id)
  // Parlamento: la última elección antes del 1 de julio de ese año (ParlGov)
  // …mientras siga vigente (fin: siguiente elección, disolución o 6 años; scripts/historia-parlamentos-fin.mjs)
  const el = (parlamentos[pid] || []).filter(e => fechaN(e.fecha) <= f).filter(e => !e.fin || fechaN(e.fin) > f).at(-1)
  const parlH = el ? hemiciclo({ camara: t('Parlamento'), fecha: el.fecha.endsWith('-01-01') ? t('Elecciones de {0}', el.fecha.slice(0, 4)) : t('Elecciones del {0}', el.fecha.split('-').reverse().join('/')), g: el.g.map(([n, v, c, q]) => { const nq = q && nombrePartido(q, partidos), sin = n.replace(/\s+\([^)]*\)$/, ''); return [q && partidos[q] && (sin === q.replace(/\s+\([^)]*\)$/, '') || n === propio(q)?.[2]) ? nq : el.fuente ? sin : n, v, c, nq] }), fuente: el.fuente, nota: el.fuente ? t('Escaños y colores: ficha de la elección en Wikipedia (solo los partidos principales; el resto, en «Otros»).') : t('Escaños: ParlGov. Colores: Wikipedia o Wikidata (gris si no lo tiene). Partidos de izquierda a derecha.') }, {}) : ''
  const datosH = (cap || pob || pib) ? `<section><h3>${t('Datos')}</h3>${cap ? `<p>${t('Capital')}: <b>${esc(t(cap))}</b></p>` : ''}${pob ? `<p>${t('Población')}: <b>${num(pob[0])}</b>${deA(...pob)}</p>` : ''}${pib ? `<p>${t('PIB (dólares de la época)')}: <b>${num(Math.round(pib[0] / 1e6))} M$</b>${deA(...pib)}</p>` : ''}</section>` : ''
  const confH = ano >= 1946 ? `<section><h3>${t('Conflictos armados en {0}', ano)}</h3>${cs.length ? cs.map(c => `<p><b>${lado(c.a)}</b> ${t('contra')} <b>${lado(c.b)}</b>${c.terr && c.terr !== 'Various' ? ` (${esc(c.terr)})` : ''}<br><small>${t(TIPO_C[c.tipo])} · ${t(c.int === 2 ? 'Guerra: más de 1.000 muertos ese año' : 'Entre 25 y 999 muertos ese año')}</small></p>`).join('') : `<p class="sub">${t('Ninguno registrado.')}</p>`}<p class="aviso">${t('Fuente: UCDP/PRIO (Universidad de Upsala).')}</p></section>` : ''
  // Fotos de quien ocupaba cada jefatura (si es la misma persona, una sola ficha)
  const n = cshapes?.n, est = en(dePieza(l.estado, n), f), gob = en(dePieza(l.gobierno, n), f)
  const ambas = gob.filter(g => est.some(e => e.q === g.q)).map(g => g.q)
  const inic = n => n.split(/[ -]/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase()
  const foto = (p, cargo) => `<figure>${p.foto ? `<img src="${esc(p.foto)}?width=250" alt="" loading="lazy">` : `<div class="sinfoto" aria-hidden="true">${esc(inic(p.nombre))}</div>`}<figcaption><span>${t(cargo)}</span><b>${esc(p.nombre)}</b>${p.partido ? `<em>${partidos[p.q + '|' + p.partido]?.logo ? `<img class="logo-p" src="${esc(partidos[p.q + '|' + p.partido].logo)}?width=64" alt="" loading="lazy">` : ''}${esc(nombrePartido(p.q + '|' + p.partido, partidos).replace(/^Q\d+\|/, ''))}</em>` : ''}<small>${p.ini.slice(0, 4)}–${p.fin ? p.fin.slice(0, 4) : ''}</small></figcaption></figure>`
  const gente = [...est.map(p => foto(p, ambas.includes(p.q) ? 'Jefatura del Estado y del Gobierno' : 'Jefatura del Estado')), ...gob.filter(p => !ambas.includes(p.q)).map(p => foto(p, 'Jefatura del Gobierno'))]
  const lideresH = gente.length ? `<section class="lideres">${gente.join('')}</section>` : `<section><p class="sub">${t('Sin datos de sus líderes para este año.')}</p></section>`
  return `<button class="x" data-cerrar aria-label="${t('Cerrar ficha')}">✕</button><div class="cab">${ban ? `<img class="band-h" src="${esc(ban)}?width=120" alt="">` : ''}<div><h2>${esc(nombre)}</h2><p>${t('En {0}', ano)}${metropoli ? ` · ${t('Dependía de {0}', metropoli)}` : ''}</p></div></div>
  ${zonas.map(z => `<section><h3>${esc(t(z.nombre))}</h3>${z.control ? `<p>${t('Bajo control de {0}', esc(t(z.control)))}</p>` : ''}${z.nota ? `<p>${esc(t(z.nota))}</p>` : ''}${z.fuente ? `<p class="aviso">${t('Contorno aproximado.')} <a href="${esc(z.fuente)}" target="_blank" rel="noopener">${t('Fuente')}</a></p>` : ''}</section>`).join('')}
  ${lideresH}${parlH}${datosH}${confH}
  <p class="aviso">${t(cshapes ? 'Fronteras: CShapes 2.0 (ETH Zúrich). Colonias: pintadas del color de su metrópoli. Cargos: Wikidata. La línea temporal se completa año a año.' : 'Fronteras actuales. Cargos: Wikidata. La línea temporal se completa año a año.')}</p>`
}

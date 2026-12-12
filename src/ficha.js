import { bloqueApoyo, resumenApoyo } from './apoyo.js'
import { bloqueConflictos } from './conflictos.js'
import { banderaIndep } from './banderas-indep.js'
import { ejePais, colorEje, nombreEje, posPartido } from './vistas.js'
import { DISPUTAS, RECLAMADOS, reconoce, PARLAMENTOS } from './reconocimiento.js'
import { t, locale } from './idioma.js'

// Movimientos secesionistas (scripts/movimientos.mjs): motivos, partidos y organizaciones, ideología y líderes
let MOV = {}
export const ponerMovimientos = m => { MOV = m }
// Quién gobierna cada subregión y de qué partido (scripts/gobiernos.mjs), para situarla en el eje en la vista de política
let GOB = {}, PART = {}
export const ponerGobiernos = (g, partidos) => { GOB = g; PART = partidos }
const bloqueMov = n => { const m = MOV[n]; if (!m) return ''
  const ent = e => `<div class="ent"><b>${esc(t(e.nombre))}</b><small>${esc([t(e.tipo), t(e.postura)].join(' · '))}</small>${e.ideologia.length ? `<p>${esc(t('Ideología: {0}', e.ideologia.map(i => t(i)).join(', ')))}</p>` : ''}${e.lideres.length ? `<div class="lideres">${e.lideres.map(l => persona(l, esc(t(l.cargo)))).join('')}</div>` : ''}</div>`
  return `<section class="mov"><h3>${t('Por qué quieren separarse')}</h3><ul class="motivos">${m.motivos.map(s => `<li>${esc(t(s))}</li>`).join('')}</ul></section>${m.entidades.length ? `<section class="mov"><h3>${t('Partidos y organizaciones')}</h3>${m.entidades.map(ent).join('')}</section>` : ''}`
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const num = n => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)
const gente = n => n >= 1e6 ? num(n / 1e6) + ' M' : num(n)
const dinero = n => n >= 1e12 ? t('{0} billones $', num(n / 1e12)) : t('{0} mil M $', num(Math.round(n / 1e9)))
const img = (u, w) => esc(u) + '?width=' + w
const TIPO = { politico: 'Movimiento político', autonomia: 'Autonomía en disputa', armado: 'Conflicto armado' }
const tipo = (k, pais) => t({ politico: 'Movimiento político en {0}', autonomia: 'Autonomía en disputa en {0}', armado: 'Conflicto armado en {0}' }[k], pais)
// Banderas de cada territorio (banderas.json): una o varias
let B = {}
export const ponerBanderas = b => { B = b }
const bd = k => (B[k] || []).map(u => `<img class="bd" src="${img(u, 60)}" alt="" loading="lazy">`).join('')
const cabB = (k, propia) => { const l = propia ? [propia] : B[k] || []; return l.length ? `<span class="bds">${l.map(u => `<img src="${img(u, 250)}" alt="">`).join('')}</span>` : '' }
const cerrar = () => `<button class="x" data-cerrar aria-label="${t('Cerrar ficha')}">✕</button>`

const frase = l => { const x = l.map(v => t(v)).join(', '); return esc(x[0].toUpperCase() + x.slice(1)) }
function partido(nombre, q, partidos, color, num) {
  const d = partidos[q]
  return `<details><summary>${color ? `<i style="background:${color}"></i>` : ''}<span>${esc(nombre)}${d?.pos.length ? `<small>${frase(d.pos)}</small>` : ''}</span>${num ? `<b>${num}</b>` : ''}</summary><p>${d?.ideo.length ? frase(d.ideo) + '.' : t('Ni Wikidata ni Wikipedia recogen su ideología.')}</p></details>`
}

export function hemiciclo({ camara, fecha, g, orden, fuente, nota }, partidos) {
  const tot = g.reduce((s, x) => s + x[1], 0), filas = Math.max(5, Math.round(Math.sqrt(tot) / 2.2)), dr = 56 / (filas - 1)
  const R = Array.from({ length: filas }, (_, i) => 44 + i * dr), sr = R.reduce((a, b) => a + b, 0), s = []
  let q = tot
  R.forEach((r, i) => {
    const n = i === filas - 1 ? q : Math.round(tot * r / sr)
    q -= n
    for (let k = 0; k < n; k++) s.push([Math.PI * (1 - k / (n - 1)), r])
  })
  s.sort((a, b) => b[0] - a[0] || a[1] - b[1])
  let k = 0
  const rad = Math.min(dr * 0.42, Math.PI * sr / tot * 0.44)
  const c = g.map(([n, v, col]) => `<g fill="${col}"><title>${esc(n)}: ${v}</title>${s.slice(k, k += v).map(([a, r]) => `<circle cx="${(104 + Math.cos(a) * r).toFixed(1)}" cy="${(104 - Math.sin(a) * r).toFixed(1)}" r="${rad.toFixed(2)}"/>`).join('')}</g>`).join('')
  return `<section><h3>${camara}</h3><p class="sub">${fecha}</p>
  <svg viewBox="0 0 208 110" role="img" aria-label="${t('{0} escaños', tot)}">${c}<text x="104" y="96" text-anchor="middle">${tot}</text><text class="p" x="104" y="106" text-anchor="middle">${t('mayoría {0}', Math.floor(tot / 2) + 1)}</text></svg>
  ${orden ? `<p class="sub">${esc(orden)}</p>` : ''}<p class="sub">${nota || t('Pulsa un partido para ver su ideología, según Wikidata o, si falta, Wikipedia.')}${fuente ? ` ${t('Escaños:')} <a href="${esc(fuente)}" target="_blank" rel="noopener">Wikipedia</a>.` : ''}</p><div class="partidos">${[...g].sort((a, b) => b[1] - a[1]).map(([n, v, col, q]) => nota ? `<details><summary><i style="background:${col}"></i><span>${esc(t(n))}</span><b>${v}</b></summary>${q ? `<p>${esc(q)}</p>` : ''}</details>` : partido(n, q, partidos, col, v)).join('')}</div></section>`
}

const persona = (p, cargo) => `<figure>${p.foto ? `<img src="${img(p.foto, 250)}" alt="">` : `<div class="sinfoto" aria-hidden="true">${esc(p.nombre.split(/[ -]/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</div>`}<figcaption><span>${cargo}</span><b>${esc(p.nombre)}</b>${p.partido ? `<em>${esc(p.partido)}</em>` : ''}${p.desde ? `<small>${t('Desde {0}', p.desde.slice(0, 4))}</small>` : ''}</figcaption></figure>`

function estatus(id, d, U) {
  const de = U[d.de].nombre
  const txt = d.texto || (d.anexion ? t('Bajo control de {0}. La mayoría de países lo considera parte de {1}.', U[d.facto].nombre, de)
    : d.rebelde ? t('Territorio de {0} fuera del control del gobierno reconocido.', de)
    : d.pendiente ? t('Territorio pendiente de descolonización, en gran parte bajo control de {0}.', de)
    : d.de === id ? t('Estado con reconocimiento parcial.')
    : t('Funciona como Estado propio. {0} lo reclama.', de))
  return `<section><h3>${t('Estatus')}</h3><p>${txt}</p>${d.nota ? `<p>${t(d.nota)}</p>` : ''}${d.de !== id && !d.amplio ? `<button class="fila" data-ir="${d.de}" data-v><span>${t('Ver el mundo según {0}', de)}</span></button>` : ''}${d.anexion || d.rebelde ? `<p class="aviso">${t('Contorno aproximado, todavía sin fuente diaria.')}</p>` : ''}</section>`
}

function faccion(id, f, d, { U, info, regiones }) {
  const dato = (k, v) => v ? `<div><dt>${t(k)}</dt><dd>${esc(v)}</dd></div>` : ''
  const of = info.paises[d.facto !== id ? d.facto : d.de], quien = U[d.facto !== id ? d.facto : d.de].nombre
  // Quien manda en el país que lo controla: la jefatura de Estado (Putin, no su primer ministro)
  const jefe = of?.estado || of?.gobierno
  const reg = d.region && regiones?.features.find(r => r.properties.nombre === d.region)
  return `${cerrar()}<div class="cab">${cabB(id)}<div><h2>${esc(d.nombre)}</h2><p>${esc(f.tipo)}</p></div></div>
  <dl class="largo">${dato('Sede', f.sede)}${dato('Fuerza dominante', f.fuerza)}${dato('Apoyo exterior', f.apoyos)}${dato('Rival', f.rival)}</dl>
  ${f.lideres.length ? `<section class="lideres">${f.lideres.map(l => persona(l, l.cargo)).join('')}</section>` : ''}
  ${estatus(id, d, U)}
  ${reg ? `<section><button class="fila" data-region="${esc(d.region)}"><span>${esc(t('Grupos armados y situación en {0}', t(d.region)))}</span></button></section>` : ''}
  ${jefe ? `<section><h3>${t(d.facto !== id ? 'País que lo controla' : 'Gobierno que lo reclama')}</h3><button class="fila" data-ir="${d.facto !== id ? d.facto : d.de}"><span>${esc(quien)}</span><em>${esc(jefe.nombre)}</em></button></section>` : ''}
  <p class="aviso">${t('Fotos y nombres: Wikidata. Cargos, sede y apoyos: borrador pendiente de verificar.')}</p>`
}

// En la vista de secesionismo, la bandera es la que usa el movimiento independentista
export function fichaRegion(r, d, U, modo) {
  const pais = U[r.pais].nombre
  const dato = (k, v) => v ? `<div><dt>${t(k)}</dt><dd>${esc(v)}</dd></div>` : ''
  const grupo = g => `<section><h3>${esc(g.nombre)}</h3>${g.meta || g.apoyos || g.fuerza ? `<dl class="uno">${dato('Objetivo', g.meta)}${dato('Fuerza propia', g.fuerza)}${dato('Apoyo exterior', g.apoyos)}</dl>` : ''}${g.lideres.length ? `<div class="lideres">${g.lideres.map(l => persona(l, l.cargo)).join('')}</div>` : `<p class="sub">${t('Sin un liderazgo confirmado.')}</p>`}</section>`
  return `${cerrar()}<div class="cab">${cabB('region:' + r.nombre, modo === 'secesionismos' && banderaIndep(r.nombre))}<div><h2>${esc(t(r.nombre))}</h2><p><i class="t ${r.tipo}"></i>${esc(tipo(r.tipo, pais))}</p></div></div>
  ${d.situacion ? `<p class="situacion">${esc(d.situacion)}</p>` : ''}${modo === 'politica' ? bloqueEjeRegion(r.nombre) : ''}${bloqueApoyo(r.nombre)}${bloqueMov(r.nombre)}${d.grupos.map(grupo).join('')}
  <section><button class="fila" data-ir="${r.pais}" data-v><span>${esc(t('Ver el mundo según {0}', pais))}</span></button></section>
  <p class="aviso">${t(!d.grupos.length ? 'La zona marcada es la región entera.' : 'La zona marcada es la región donde actúan, no el territorio exacto que controlan. Fotos: Wikidata. Cargos y apoyos exteriores: borrador pendiente de verificar.')}</p>`
}

// Eje izquierda-derecha con su marca y el nombre de la posición
const ejeHtml = v => `<div class="eje"><i style="left:${(v / 6 * 100).toFixed(1)}%;background:${colorEje(v)}"></i></div><p class="extremos"><span>${t('Extrema izquierda')}</span><span>${t('Centro')}</span><span>${t('Extrema derecha')}</span></p>
  <p><b>${esc(t(nombreEje(v))[0].toUpperCase() + t(nombreEje(v)).slice(1))}</b> (${t('{0} sobre 6', v.toFixed(1).replace('.', ','))})</p>`
// Orientación de una subregión: la del partido de quien la gobierna
function bloqueEjeRegion(nombre) {
  const g = GOB[nombre]
  if (!g) return ''
  const v = posPartido(g.partidoId, PART)
  return `<section><h3>${t('Orientación política')}</h3><div class="lideres">${persona(g, t('Jefatura de Gobierno'))}</div>
  ${v == null ? `<p class="sub">${t(g.partido ? 'Sin datos suficientes: no se conoce la posición de su partido.' : 'Gobierna sin partido: no se puede situar en el eje.')}</p>` : `${ejeHtml(v)}<p class="sub">${t('Posición del partido de quien gobierna la región, según Wikidata o, si falta, Wikipedia.')}</p>`}</section>`
}
// Orientación política del país en la vista de política: posición en el eje y de dónde sale
function bloqueEje(id, info, partidos) {
  const e = ejePais(id, { info, partidos })
  if (!e) return '<section><h3>Orientación política</h3><p class="sub">Sin datos suficientes: no se conoce la posición de su parlamento ni del partido que gobierna.</p></section>'
  return `<section><h3>Orientación política</h3><div class="eje"><i style="left:${(e.v / 6 * 100).toFixed(1)}%;background:${colorEje(e.v)}"></i></div><p class="extremos"><span>Extrema izquierda</span><span>Centro</span><span>Extrema derecha</span></p>
  <p><b>${esc(nombreEje(e.v)[0].toUpperCase() + nombreEje(e.v).slice(1))}</b> (${e.v.toFixed(1).replace('.', ',')} sobre 6)</p>
  <p class="sub">${e.de === 'parlamento' ? `Media del parlamento ponderada por escaños (se conoce la posición del ${Math.round(e.parte * 100)} % de ellos).` : 'Posición del partido de quien gobierna: no hay parlamento o se desconoce la de demasiados escaños.'}</p></section>`
}
export function ficha(id, { U, info, regiones, facciones, partidos, vista, modo }) {
  const p = info.paises[id], propia = DISPUTAS[id], est = propia ? estatus(id, propia, U) : ''
  if (!(p?.estado || p?.gobierno) && facciones[id]) return faccion(id, facciones[id], propia, { U, info, regiones })
  if (!p && U[id].sov !== id) {
    const rec = RECLAMADOS[id], fila = (k, t) => `<button class="fila" data-ir="${k}"><span>${bd(k)}${esc(U[k].nombre)}</span><em>${t}</em></button>`
    return `${cerrar()}<div class="cab">${cabB(id, modo === 'secesionismos' && banderaIndep(U[id].es))}<div><h2>${esc(U[id].nombre)}</h2><p>${esc(t('Territorio de {0}', U[U[id].sov].nombre))}</p></div></div><section>${fila(U[id].sov, t('Lo administra'))}${rec ? fila(rec, t('Lo reclama')) : ''}</section>${bloqueApoyo(U[id].es)}${bloqueMov(U[id].es)}`
  }
  if (!p) return `${cerrar()}<div class="cab">${cabB(id)}<h2>${esc(propia?.nombre || U[id].nombre)}</h2></div>${est}`
  const mismo = p.estado && p.gobierno && p.estado.nombre === p.gobierno.nombre
  const lideres = [p.gobierno && persona(p.gobierno, t(mismo ? 'Jefatura de Estado y Gobierno' : 'Jefatura de Gobierno') + (PARLAMENTOS[id]?.saliente === p.gobierno.nombre ? t(', en funciones') : '')), ...(p.estados ? p.estados.map(e => persona(e, e.cargo || t('Jefatura de Estado compartida'))) : [!mismo && p.estado && persona(p.estado, t('Jefatura de Estado'))])].filter(Boolean).join('')
  const rs = regiones.features.map(f => f.properties).filter(r => r.pais === id)
  // Partidos de quienes ocupan la jefatura, si no salen ya en el hemiciclo
  const enCamara = new Set((PARLAMENTOS[id]?.g || []).map(g => g[3]))
  const deFuera = l => Object.entries(info.paises).some(([k, q]) => k !== id && q.estado?.nombre === l.nombre)
  const poder = [...new Map([p.gobierno, p.estado, ...(p.estados || [])].filter(l => l && !deFuera(l)).filter(l => l?.partidoId && !/independiente/i.test(l.partido) && !enCamara.has(l.partidoId)).map(l => [l.partidoId, l.partido]))]
  const reclama = Object.keys(RECLAMADOS).filter(k => RECLAMADOS[k] === id)
  const otras = Object.entries(DISPUTAS).filter(([k, d]) => k !== id && !d.rebelde && !d.pendiente)
  const perdidas = Object.entries(DISPUTAS).filter(([k, d]) => d.de === id && k !== id && d.facto !== id && !d.amplio)
  const val = (k, d) => {
    const r = reconoce(k, id)
    const parte = x => bd(x) + t('Parte de {0}', U[x].nombre)
    // Sáhara Occidental: o parte de Marruecos, o territorio pendiente de descolonización (postura de la ONU)
    if (d.anexion && DISPUTAS[d.de]?.pendiente) return r ? parte(d.facto) : t('Pendiente de descolonización')
    if (d.anexion) return parte(r ? d.facto : d.de)
    return r ? t('Estado') : d.de === k ? t('No reconocido') : parte(d.de)
  }
  const fila = ([k, d]) => `<button class="fila" data-ver="${k}"><span>${bd(k)}${d.nombre}</span><em>${val(k, d)}</em></button>`
  const bloque = (k, xs) => xs.length ? `<section><h3>${t(k)}</h3>${xs.map(fila).join('')}</section>` : ''
  return `${cerrar()}<div class="cab">${cabB(id, p.bandera)}<div><h2>${esc(U[id].nombre)}</h2><p>${esc(p.sistema || '')}</p></div></div>
  <button class="interruptor" data-vista="${id}" role="switch" aria-checked="${vista === id}"><i></i><span>${esc(t('Ver el mundo según {0}', U[id].nombre))}<small>${t(vista === id ? 'Fronteras según lo que reconoce' : 'Ahora ves el mundo de facto')}</small></span></button>
  ${modo === 'conflictos' ? bloqueConflictos(id, U) : ''}${modo === 'politica' ? bloqueEje(id, info, partidos) : ''}
  <dl><div><dt>${t('Capital')}</dt><dd>${esc(p.capital || t('Sin dato'))}</dd></div><div><dt>${t('Población')}</dt><dd>${p.poblacion ? gente(p.poblacion) : t('Sin dato')}</dd></div><div><dt>${t('PIB')}</dt><dd>${p.pib ? dinero(p.pib) : t('Sin dato')}</dd></div></dl>
  ${lideres ? `<section class="lideres">${lideres}</section>` : ''}${est}
  ${poder.length ? `<section><h3>${t(poder.length > 1 ? 'Partidos en la jefatura' : 'Partido en la jefatura')}</h3><div class="partidos">${poder.map(([q, n]) => partido(n, q, partidos)).join('')}</div></section>` : ''}
  ${PARLAMENTOS[id] ? hemiciclo(PARLAMENTOS[id], partidos) : `<section><h3>${t('Parlamento')}</h3><p class="sub">${t('Composición pendiente de añadir.')}</p></section>`}
  ${rs.length || perdidas.length || reclama.length ? `<section><h3>${t('Tensiones territoriales')}</h3>${reclama.map(k => `<button class="fila" data-ir="${k}"><span>${bd(k)}${esc(U[k].nombre)}</span><em>${esc(t('Lo reclama a {0}', U[U[k].sov].nombre))}</em></button>`).join('')}${perdidas.map(([k, d]) => `<button class="fila" data-ir="${k}"><span>${bd(k)}${d.nombre}</span><em>${t('Fuera de su control')}</em></button>`).join('')}${rs.map(r => `<button class="fila" data-region="${esc(r.nombre)}"><span><i class="t ${r.tipo}"></i>${bd("region:" + r.nombre)}${esc(t(r.nombre))}</span><em>${t(TIPO[r.tipo])}${resumenApoyo(r.nombre) ? `<br>${resumenApoyo(r.nombre)}` : ''}</em></button>`).join('')}</section>` : ''}
  ${bloque('No reconoce', otras.filter(([k, d]) => !d.anexion && !reconoce(k, id)))}
  ${bloque('Sí reconoce', otras.filter(([k, d]) => !d.anexion && reconoce(k, id)))}
  ${bloque('Territorios ocupados o anexionados', otras.filter(([, d]) => d.anexion))}
  <p class="aviso">${t('Cargos y cifras: Wikidata, {0}. Reconocimientos: Wikipedia, diciembre de 2026.', info.fecha.split('-').reverse().join('/'))}</p>`
}

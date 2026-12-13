// Auditoría de los datos de la línea temporal: busca errores típicos de los datos automáticos (Wikidata, ParlGov, UCDP)
// y los deja en historia/auditoria.md para revisarlos y corregirlos a mano. Uso: node scripts/historia-auditoria.mjs
import fs from 'node:fs'
import { metropoli } from '../src/historia-colonias.js'
const leer = f => JSON.parse(fs.readFileSync('public/data/' + f + '.json'))
const L = leer('historia-lideres'), D = leer('historia-datos'), P = leer('historia-parlamentos'), C = leer('historia-conflictos')
const ids = new Set(leer('unidades').objects.u.geometries.map(g => g.properties.id))
const fallos = {}
const mal = (tipo, txt) => (fallos[tipo] ??= []).push(txt)
const hoy = new Date().toISOString().slice(0, 10)
const dias = (a, b) => (new Date(b) - new Date(a)) / 864e5

// Líderes
// Jefaturas colegiadas: varias personas a la vez es lo normal (Consejo Federal suizo, copríncipes de Andorra, presidencia de Bosnia)
const COLEGIADO = new Set(['CHE estado', 'CHE gobierno', 'URY estado', 'HTI estado', 'AND estado', 'BIH estado', 'SMR estado'])
for (const [p, d] of Object.entries(L)) for (const [k, l] of Object.entries(d)) {
  for (const e of l) {
    if (e.fin && e.fin < e.ini) mal('Líder con fin antes del inicio', `${p} ${k}: ${e.nombre} ${e.ini} → ${e.fin}`)
    if (e.ini > hoy) mal('Líder con inicio en el futuro', `${p} ${k}: ${e.nombre} ${e.ini}`)
    if (!e.fin && e.ini < '1990' && l.some(o => o.q !== e.q && o.ini > e.ini)) mal('Líder antiguo sin fecha de fin', `${p} ${k}: ${e.nombre} desde ${e.ini}`)
    // Partidos que ya no existían: nazis o fascistas después de 1945, comunistas soviéticos después de 1991
    if (e.partido && e.ini > '1946' && /Nazi|National Socialist|Nationalsozialistische|Fascist Party|Partito Nazionale Fascista/i.test(e.partido)) mal('Partido imposible en esa fecha', `${p} ${k}: ${e.nombre} (${e.ini}) → ${e.partido}`)
    if (e.partido && e.ini > '1992' && /Communist Party of the Soviet Union/i.test(e.partido)) mal('Partido imposible en esa fecha', `${p} ${k}: ${e.nombre} (${e.ini}) → ${e.partido}`)
  }
  // Dos personas en el mismo cargo a la vez durante más de 60 días (salvo cargos colegiados)
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j]
    if (a.q === b.q || COLEGIADO.has(p + ' ' + k)) continue
    const solape = dias(b.ini, (a.fin || hoy) < (b.fin || hoy) ? a.fin || hoy : b.fin || hoy)
    if (b.ini >= a.ini && solape > 60) mal(a.cargo && a.cargo !== b.cargo ? 'Dos cargos distintos mezclados en la misma lista' : 'Dos personas a la vez en el mismo cargo', `${p} ${k}: ${a.nombre} (${a.ini}–${a.fin || '…'}${a.cargo ? ', ' + a.cargo : ''}) y ${b.nombre} (${b.ini}–${b.fin || '…'}${b.cargo ? ', ' + b.cargo : ''})`)
  }
}

// Años sin nadie en la jefatura (de 1946 a hoy), solo cuando el país existía y no era colonia (piezas de CShapes)
const HP = (() => { const t = leer('historia'); return t.objects.h.geometries.map(g => g.properties) })()
const MAN = JSON.parse(fs.readFileSync('scripts/historia-lideres-manual.json')), VAC = MAN.vacantes, VAC2 = MAN.vacantes2 || {}, SG = MAN.sinGobierno || {}
const existe = (p, a) => { if (a > 2019) return true; const f = a * 10000 + 701; return HP.some(x => x.id === p && !x.u && x.ini <= f && x.fin >= f && !metropoli(x.n, f)) }
for (const [p, d] of Object.entries(L)) for (const k of ['estado', 'gobierno']) {
  const l = d[k] || [], vacios = []
  for (let a = 1946; a <= +hoy.slice(0, 4); a++) {
    const f = `${a}-07-01`
    if (!existe(p, a) || COLEGIADO.has(p + ' ' + k)) continue
    const v = k === 'estado' ? [VAC[p], ...(VAC2[p] || [])].filter(Boolean) : SG[p] || []; if (v.some(x => x[0] <= f && x[1] >= f)) continue
    if (!l.some(e => e.ini <= f && (!e.fin || e.fin >= f))) vacios.push(a)
  }
  const tramos = []
  for (const a of vacios) { const u = tramos.at(-1); if (u && u[1] === a - 1) u[1] = a; else tramos.push([a, a]) }
  if (tramos.length) mal(k === 'estado' ? 'Años sin jefatura del Estado' : 'Años sin jefatura del Gobierno', `${p}: ${tramos.map(([a, b]) => a === b ? a : `${a}–${b}`).join(', ')}`)
}

// Datos por año
for (const [p, d] of Object.entries(D)) {
  const anos = Object.keys(d.pob || {}).sort()
  for (let i = 1; i < anos.length; i++) {
    const a = d.pob[anos[i - 1]], b = d.pob[anos[i]], n = anos[i] - anos[i - 1]
    if (n <= 2 && (b / a > 1.25 || a / b > 1.25)) mal('Salto de población raro', `${p}: ${anos[i - 1]} ${a.toLocaleString('es')} → ${anos[i]} ${b.toLocaleString('es')}`)
  }
  for (const [ano, v] of Object.entries(d.pib || {})) if (v <= 0) mal('PIB nulo o negativo', `${p} ${ano}: ${v}`)
  for (const k of ['cap', 'ban']) {
    const l = (d[k] || []).slice().sort((a, b) => (a[0] || '').localeCompare(b[0] || ''))
    for (let i = 1; i < l.length; i++) if (l[i - 1][1] && l[i][0] && l[i][0] < l[i - 1][1] && dias(l[i][0], l[i - 1][1]) > 366 && l[i][2] !== l[i - 1][2]) mal(k === 'cap' ? 'Dos capitales a la vez' : 'Dos banderas a la vez', `${p}: ${l[i - 1].join(' ')} / ${l[i].join(' ')}`.slice(0, 300))
  }
}

// Parlamentos
for (const [p, es] of Object.entries(P)) for (const e of es) {
  const suma = e.g.reduce((a, g) => a + g[1], 0)
  if (e.total && suma > e.total) mal('Más escaños que el total', `${p} ${e.fecha}: ${suma} de ${e.total}`)
  if (e.total && suma < e.total * 0.9) mal('Faltan escaños (más del 10 %)', `${p} ${e.fecha}: ${suma} de ${e.total}`)
  if (e.tope) mal('Parlamento caducado a los 6 años sin disolución anotada (¿golpe, guerra o prórroga?)', `${p} ${e.fecha} → ${e.fin}`)
  const nombres = e.g.map(g => g[0]); if (new Set(nombres).size < nombres.length) mal('Partido repetido', `${p} ${e.fecha}`)
}

// Conflictos
for (const [ano, l] of Object.entries(C)) for (const c of l) for (const id of [...(c.loc || []), ...[...c.a, ...c.b].filter(x => x.startsWith('@')).map(x => x.slice(1))]) if (id && !ids.has(id)) mal('Conflicto con país inexistente en el mapa', `${ano}: ${id}`)

const tipos = Object.entries(fallos)
let md = `# Auditoría de la línea temporal\n\nGenerada por scripts/historia-auditoria.mjs el ${hoy}. Cada caso hay que revisarlo con la fuente: no todo es un error.\n`
for (const [t, l] of tipos) md += `\n## ${t} (${l.length})\n\n${l.slice(0, 200).map(x => '- ' + x).join('\n')}${l.length > 200 ? `\n- … y ${l.length - 200} más` : ''}\n`
fs.writeFileSync('historia/auditoria.md', md)
console.log(tipos.length ? tipos.map(([t, l]) => `${t}: ${l.length}`).join('\n') : 'Sin avisos')

// Resumen para la pestaña «Progreso» de la web (public/data/progreso.json): cuánto está completo cada década,
// avisos de la auditoría, pendientes y años dibujados de la capa de facto
{
  const facto = fs.existsSync('public/data/historia-facto.json') ? Object.keys(leer('historia-facto')).filter(a => leer('historia-facto')[a].length).sort() : []
  const sob = leer('unidades').objects.u.geometries.map(g => g.properties).filter(u => u.qid && u.sov === u.id).map(u => u.id)
  const paisesEn = a => [...new Set(a > 2019 ? sob : HP.filter(x => !x.u && x.ini <= a * 10000 + 701 && x.fin >= a * 10000 + 701 && !metropoli(x.n, a * 10000 + 701)).map(x => x.id))]
  const hay = (l, f) => (l || []).some(e => e.ini <= f && (!e.fin || e.fin >= f))
  const cobertura = []
  for (let a = 1900; a <= 2020; a += 10) {
    const ps = paisesEn(a), f = `${a}-07-01`, pc = n => Math.round(100 * n / ps.length)
    const cerca = (o, x) => o && Object.keys(o).some(y => +y <= x && +y > x - 10)
    cobertura.push({ ano: a, paises: ps.length,
      estado: pc(ps.filter(p => hay(L[p]?.estado, f)).length), gobierno: pc(ps.filter(p => hay(L[p]?.gobierno, f)).length),
      parlamento: pc(ps.filter(p => (P[p] || []).some(e => e.fecha <= a + '-07-01' && (!e.fin || e.fin > a + '-07-01'))).length),
      poblacion: pc(ps.filter(p => cerca(D[p]?.pob, a)).length), pib: pc(ps.filter(p => cerca(D[p]?.pib, a)).length) })
  }
  const pend = fs.readFileSync('historia/PENDIENTES.md', 'utf8').split('\n').filter(l => /^- \[[ x]\]/.test(l)).map(l => ({ hecho: l[3] === 'x', texto: l.slice(6).trim() }))
  fs.writeFileSync('public/data/progreso.json', JSON.stringify({ fecha: hoy, cobertura, avisos: Object.fromEntries(tipos.map(([t, l]) => [t, l.length])), pendientes: pend, facto }))
}

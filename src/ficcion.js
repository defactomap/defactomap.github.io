// Política ficción: cuestiones reales de cada país (guerras en curso, territorios disputados,
// movimientos secesionistas, tropas extranjeras), decisiones con su probabilidad y consecuencias
// que van cambiando el mapa. La partida se guarda en este navegador.
import { DISPUTAS, RECLAMADOS, dueno } from './reconocimiento.js'
import { APOYO } from './apoyo.js'
import { conflictosDe, tropasEn, conflictoPorClave } from './conflictos.js'
import { t as tx, lengua, locale } from './idioma.js'

// Textos traducibles: una plantilla con la etiqueta T busca su frase con {0}, {1}… en el idioma elegido
// (clave sin espacios al principio ni al final). Después se contraen preposición y artículo: «a el» → «al»…
const CONTRAE = {
  es: [[/\ba el /g, 'al '], [/\bde el /g, 'del ']],
  ca: [[/\ba el /g, 'al '], [/\bde el /g, 'del '], [/\ba els /g, 'als '], [/\bde els /g, 'dels '], [/\bde ([aeiouàèéíòóúhAEIOUÀÈÉÍÒÓÚH])/g, "d'$1"]],
  fr: [[/\bà le /g, 'au '], [/\bà les /g, 'aux '], [/\bde le /g, 'du '], [/\bde les /g, 'des ']],
  pt: [[/\bem o /g, 'no '], [/\bem a /g, 'na '], [/\bde o /g, 'do '], [/\bde a /g, 'da '], [/\bde os /g, 'dos '], [/\bde as /g, 'das '], [/\ba o /g, 'ao '], [/\ba os /g, 'aos ']],
  it: [[/\ba il /g, 'al '], [/\ba l'/g, "all'"], [/\ba la /g, 'alla '], [/\ba i /g, 'ai '], [/\ba le /g, 'alle '], [/\bdi il /g, 'del '], [/\bdi l'/g, "dell'"], [/\bdi la /g, 'della '], [/\bdi i /g, 'dei '], [/\bdi le /g, 'delle '], [/\bin il /g, 'nel '], [/\bin l'/g, "nell'"], [/\bin la /g, 'nella ']],
}
function T(s, ...v) {
  const k = s.reduce((a, x, i) => a + (i ? '{' + (i - 1) + '}' : '') + x, ''), c = k.trim()
  let r = tx(c, ...v.map(String))
  for (const [re, x] of CONTRAE[lengua] || []) r = r.replace(re, x)
  return k.slice(0, k.indexOf(c)) + r + k.slice(k.indexOf(c) + c.length)
}
const lista = a => new Intl.ListFormat(locale, { type: 'conjunction' }).format(a)

const CLAVE = 'ficcion'
const vacio = () => ({ turno: 0, dueno: {}, nuevos: {}, paz: {}, fuera: {}, ayuda: {}, avance: {}, sofocadas: {}, apoyo: {}, estab: {}, bases: {}, renuncia: {}, registro: [], post: {}, reco: {}, bando: {}, nuke: {} })
export let F = (() => { try { return { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE)) } } catch { return vacio() } })()
const guardar = () => localStorage.setItem(CLAVE, JSON.stringify(F))
export function reiniciar() { F = vacio(); guardar() }

// Contexto que pone main.js: unidades, indicadores y regiones
let C = { U: {}, ind: { paises: {} }, regiones: [] }
export const ponerContexto = c => { C = c }

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const nom = id => C.U[id]?.nombre || id
const lim = (a, b, x) => Math.max(a, Math.min(b, x))
const W = 'https://en.wikipedia.org/wiki/'

// Quién controla cada unidad en la partida
export const duenoF = u => F.dueno[u.id] ?? dueno(u)
const unidadesDe = id => Object.values(C.U).filter(u => duenoF(u) === id)
const caido = id => C.U[id] && duenoF(C.U[id]) !== id && !unidadesDe(id).length

// Fuerza militar aproximada: gasto en defensa y efectivos (Banco Mundial), más lo conquistado
const fuerzaBase = id => {
  const p = C.ind.paises[id]
  if (!p) return 3e8
  const gasto = p.gasto?.[0] || (p.pibpc?.[0] && p.poblacion?.[0] ? p.pibpc[0] * p.poblacion[0] * 0.015 : 3e8)
  return gasto + (p.efectivos?.[0] || 0) * 2e4
}
const fuerza = id => fuerzaBase(id) + Object.keys(F.dueno).filter(k => F.dueno[k] === id && C.ind.paises[k] && k !== id).reduce((s, k) => s + fuerzaBase(k) * 0.4, 0)
const nuclear = id => F.nuke[id] ? F.nuke[id] === 'si' : !!C.ind.paises[id]?.nuclear

// Guerras ajenas sobre la mesa: cada país que no combate en ellas decide su postura.
// k: clave en conflictos.json (de ahí salen el nombre y el enlace). Bandos escritos a mano.
let _G
const GUERRAS_ = () => [
  { id: 'ucrania', k: 'Russo-Ukrainian war', n: tx('la guerra de Rusia contra Ucrania'), a: { n: tx('Ucrania'), c: ['UKR'] }, b: { n: tx('Rusia'), c: ['RUS', 'BLR', 'PRK'] }, texto: tx('Rusia invadió Ucrania en febrero de 2022 y ocupa parte del este y el sur.') },
  { id: 'gaza', k: 'Gaza–Israel conflict', n: tx('el conflicto de Gaza'), a: { n: tx('Israel'), c: ['ISR'] }, b: { n: tx('los palestinos'), c: [] }, texto: tx('Guerra entre Israel y Hamás desde el 7 de octubre de 2023, con decenas de miles de muertos en Gaza.'), presion: true },
  { id: 'sudan', k: 'Sudanese civil war (2023–present)', n: tx('la guerra civil de Sudán'), a: { n: tx('el ejército sudanés'), c: ['SDN'] }, b: { n: tx('las Fuerzas de Apoyo Rápido'), c: ['X_FAR'] }, texto: tx('El ejército y las Fuerzas de Apoyo Rápido (FAR) se disputan el país desde abril de 2023.') },
  { id: 'congo', k: 'M23 campaign (2022–present)', n: tx('la guerra del M23 en el Congo'), a: { n: tx('la RD del Congo'), c: ['COD'] }, b: { n: tx('el M23 y Ruanda'), c: ['RWA'] }, texto: tx('La milicia M23, respaldada por Ruanda, controla buena parte de los Kivus, en el este de la RD del Congo.') },
]
const G = () => _G ??= GUERRAS_()
// Lo que pesa cada postura en la guerra (fracción de la fuerza de quien la toma)
const PESO = { armar: 0.12, tropas: 0.4, presion: -0.06 }
const prob = r => lim(0.06, 0.85, r / (r + 1.6))

// Estabilidad interna (0-100): baja con las guerras en casa y con las decisiones arriesgadas
export function estabilidad(id) {
  if (F.estab[id] != null) return F.estab[id]
  const casa = conflictosDe(id).filter(x => x.c.lugar.includes(id) && !F.paz[x.k]).map(x => x.c.intensidad)
  return casa.length ? 65 - [28, 18, 10, 5][Math.min(...casa)] : 68
}
const tocarEstab = (id, d) => { F.estab[id] = lim(3, 97, estabilidad(id) + d) }

// Apoyo a la secesión de una región o territorio, en %
function apoyoSecesion(n) {
  const a = APOYO[n]
  let v = 30, real = false
  if (a && !a.sin && a.si != null) { v = a.contra ? 100 - a.si : a.no ? a.si / (a.si + a.no) * 100 : a.si; real = true }
  return { v: lim(1, 99, v + (F.apoyo[n] || 0)), real, a }
}

// ------------------------------------------------------------------ cuestiones
// Cada cuestión: { k, titulo, texto, fuente: [url, texto], op: [{ o, t, p (probabilidad o null), d }] }
function guerras(id) {
  const vistos = new Set(), out = []
  const l = conflictosDe(id).filter(x => x.papel === 'combate' && !F.paz[x.k] && !F.fuera[x.k + '|' + id])
    .sort((a, b) => (b.c.lugar.includes(id) - a.c.lugar.includes(id)) || a.c.prof - b.c.prof || a.c.intensidad - b.c.intensidad || a.c.fila - b.c.fila)
  for (const x of l) {
    if (vistos.has(x.k) || out.length >= 3) continue
    vistos.add(x.k)
    const { enemigos, grupos, aliados, r } = balanza(id, x)
    if (!enemigos.length && !grupos.length) continue
    const enCasa = x.c.lugar.includes(id)
    // Misiones multinacionales lejanas (piratería, etc.): no son decisiones de un solo país
    if (!enCasa && (x.c.bandos[x.lado]?.c.length || 0) > 8) continue
    const perdido = Object.keys(DISPUTAS).filter(u => DISPUTAS[u].de === id && enemigos.includes(duenoF(C.U[u])) && !F.renuncia[u])
    const reg = C.regiones.find(r => r.pais === id && r.tipo === 'armado' && !F.sofocadas[r.nombre] && !F.nuevos[r.nombre])
    const ceder = rebeldes(id).length ? tx('Reconocer a los rebeldes') : perdido.length ? tx('Ceder el territorio ocupado') : reg ? T`Conceder la independencia a ${tx(reg.nombre)}` : tx('Firmar la paz con concesiones')
    const n = x.c.n[0].toUpperCase() + x.c.n.slice(1)
    const contra = lista([...enemigos.map(nom).slice(0, 4), ...grupos.slice(0, 3)])
    const op = [
      { o: 'mantener', t: tx('Resistir y mantener el frente'), fijo: true, d: tx('Ni ofensivas ni concesiones.') },
      { o: 'ofensiva', t: tx('Ir a por la victoria'), p: probOfensiva(id, x), d: tx('Una gran ofensiva: puede ganar terreno o acabar en desastre.') },
      { o: 'altofuego', t: tx('Buscar un alto el fuego'), p: probAltoFuego(id, x), d: tx('Congelaría el frente donde está.') },
      { o: 'ayuda', t: tx('Pedir armas a sus aliados'), p: probAyuda(id, x), d: aliados.length ? T`Los candidatos: ${lista(aliados.slice(0, 3).map(nom))}.` : tx('No tiene aliados claros.') },
      enCasa ? { o: 'ceder', t: ceder, p: 1, d: perdido.length ? T`Supone dar por perdido ${lista(perdido.map(u => DISPUTAS[u].nombre))}.` : tx('Pondría fin a la guerra.') }
        : { o: 'retirada', t: tx('Retirar sus tropas'), p: 1, d: tx('Sale del conflicto y devuelve lo ocupado.') },
    ]
    out.push({ k: 'g|' + x.k, titulo: T`¿Qué hace en ${n[0].toLowerCase() + n.slice(1)}?`, etiqueta: tx('Guerra'), texto: (enCasa ? tx('En su territorio.') + ' ' : '') + T`Combate contra ${esc(contra)}.`, fuente: [x.c.url, tx('Lista de conflictos armados en curso (Wikipedia)')], actual: 'mantener', op })
  }
  return out
}
function balanza(id, x) {
  const c = x.c, mio = c.bandos[x.lado] || { c: [], a: [] }
  const otros = c.bandos.filter((_, i) => i !== x.lado)
  const enemigos = [...new Set(otros.flatMap(b => b.c))].filter(e => e !== id && !mio.c.includes(e) && !caido(e))
  const apoyos = [...new Set(otros.flatMap(b => b.a))].filter(e => !caido(e))
  const grupos = otros.flatMap(b => b.g)
  const aliadosG = mio.c.filter(e => e !== id && !caido(e))
  const bloques = C.ind.paises[id]?.bloques || []
  const aliados = [...new Set([...aliadosG, ...mio.a, ...Object.entries(C.ind.paises).filter(([k, p]) => k !== id && p.bloques?.some(b => bloques.includes(b)) && !enemigos.includes(k)).sort((a, b) => fuerzaBase(b[0]) - fuerzaBase(a[0])).map(([k]) => k)])]
  let nuestra = fuerza(id) + aliadosG.reduce((s, e) => s + fuerza(e) * 0.5, 0)
  if (F.ayuda[x.k + '|' + id]) nuestra *= 1.5
  // Contra grupos armados sin Estado detrás, la guerrilla resiste según la intensidad del conflicto
  let suya = enemigos.reduce((s, e) => s + fuerza(e), 0) + apoyos.reduce((s, e) => s + fuerza(e) * 0.25, 0)
  if (!enemigos.length) suya = fuerza(id) * [0.55, 0.35, 0.2, 0.1][c.intensidad]
  // Armas, tropas o presión de terceros países en las guerras que están sobre la mesa
  const w = G().find(w => w.k === x.k), mi = w && (w.a.c.includes(id) ? 'a' : w.b.c.includes(id) ? 'b' : null)
  if (mi) for (const [kk, b] of Object.entries(F.bando)) if (kk.startsWith(w.id + '|')) { const f = fuerza(kk.slice(w.id.length + 1)) * PESO[b.o]; if (b.lado === mi) nuestra += f; else suya += f }
  return { enemigos, grupos, aliados, r: Math.max(nuestra, 1) / Math.max(suya, 1) }
}
const probOfensiva = (id, x) => { const { enemigos, r } = balanza(id, x); return lim(0.06, 0.8, prob(r) * (enemigos.length ? 1 : 0.85) * (0.75 + estabilidad(id) / 200)) }
const probAltoFuego = (id, x) => lim(0.15, 0.7, 0.25 + x.c.intensidad * 0.1 + (estabilidad(id) < 40 ? 0.1 : 0) + (F.ayuda[x.k + '|' + id] ? 0.05 : 0))
const probAyuda = (id, x) => F.ayuda[x.k + '|' + id] ? 0 : (C.ind.paises[id]?.bloques?.length ? 0.6 : 0.3)

// Unidades que reclama y no controla; las que controla y otro reclama; zonas rebeldes en su suelo
const reclamadas = id => Object.keys(C.U).filter(k => ((DISPUTAS[k]?.de === id && k !== id) || RECLAMADOS[k] === id) && duenoF(C.U[k]) !== id && !F.renuncia[k])
const ocupadas = id => Object.keys(C.U).filter(k => duenoF(C.U[k]) === id && k !== id && !(DISPUTAS[id]?.rebelde && C.U[k].sov === DISPUTAS[id].de) && ((DISPUTAS[k] && DISPUTAS[k].de !== id && DISPUTAS[k].de !== k) || (C.U[k].sov !== id && !DISPUTAS[k])) && !F.renuncia[k])
const rebeldes = id => Object.keys(DISPUTAS).filter(k => DISPUTAS[k].de === id && DISPUTAS[k].rebelde && duenoF(C.U[k]) === k)

function territorios(id) {
  const out = []
  for (const k of reclamadas(id)) {
    const d = DISPUTAS[k], amo = duenoF(C.U[k])
    if (d?.rebelde) continue // va con la guerra
    const r = fuerza(id) / fuerza(amo)
    out.push({
      k: 't|' + k, etiqueta: tx('Reclamación'), titulo: T`¿Qué hace con ${d?.nombre || nom(k)}?`,
      texto: amo === k ? T`Se ha declarado independiente; ${esc(nom(id))} lo considera suyo.` : T`Lo controla ${esc(nom(amo))}; ${esc(nom(id))} lo reclama.` + (nuclear(amo) ? ' ' + tx('Es una potencia nuclear.') : ''),
      fuente: [W + 'List_of_territorial_disputes', tx('Disputas territoriales (Wikipedia)')], actual: 'mantener',
      op: [
        { o: 'mantener', t: tx('Mantener la reclamación'), fijo: true, d: tx('Sin renunciar a nada y sin moverse.') },
        { o: 'fuerza', t: tx('Recuperarlo por la fuerza'), p: lim(0.03, 0.8, prob(r) * (nuclear(amo) ? 0.15 : 1)), d: tx('Una operación militar.') },
        { o: 'negociar', t: tx('Negociar su devolución'), p: estabilidad(amo) < 35 ? 0.25 : 0.08, d: tx('Abrir conversaciones.') },
        { o: 'renunciar', t: amo === k ? tx('Reconocer su independencia') : tx('Renunciar a la reclamación'), p: 1, d: tx('Zanjar la disputa para siempre.') },
      ],
    })
  }
  for (const k of ocupadas(id)) {
    const d = DISPUTAS[k], de = d ? d.de : C.U[k].sov
    out.push({
      k: 'o|' + k, etiqueta: tx('Ocupación'), titulo: T`¿Qué hace con ${d?.nombre || nom(k)}?`,
      texto: de === k || !C.U[de] ? T`Lo controla ${esc(nom(id))}, pero la mayoría reconoce su independencia.` : T`Lo controla ${esc(nom(id))}, pero la mayoría reconoce la soberanía de ${esc(nom(de))}.`,
      fuente: [W + 'List_of_territorial_disputes', tx('Disputas territoriales (Wikipedia)')], actual: 'mantener',
      op: [
        { o: 'mantener', t: tx('Conservarlo'), fijo: true, d: tx('Pese a la condena internacional.') },
        { o: 'devolver', t: de === k ? tx('Devolverle la independencia') : T`Devolverlo a ${nom(de)}`, p: 1, d: tx('Mejora su imagen; los nacionalistas protestan.') },
        { o: 'referendum', t: tx('Que decidan sus habitantes en referéndum'), p: 0.5, d: tx('Si votan quedarse, la anexión gana legitimidad; si no, se devuelve.') },
      ],
    })
  }
  return out
}

function secesiones(id, solo) {
  const out = []
  const regs = C.regiones.filter(r => r.pais === id && !F.nuevos[r.nombre] && !F.sofocadas[r.nombre] && (!solo || r.nombre === solo))
  // Territorios dependientes con debate sobre su independencia (Groenlandia, Nueva Caledonia…)
  const terr = Object.values(C.U).filter(u => u.sov === id && u.id !== id && duenoF(u) === id && APOYO[u.es ?? u.nombre] && (!solo || (u.es ?? u.nombre) === solo || u.id === solo))
  for (const r of regs) {
    const { v, real, a } = apoyoSecesion(r.nombre)
    if (r.tipo === 'armado' && !real) {
      out.push({
        k: 'a|' + r.nombre, etiqueta: tx('Insurgencia'), titulo: T`¿Cómo responde a la insurgencia en ${tx(r.nombre)}?`, texto: tx('Grupos armados controlan o disputan parte de la región.'),
        fuente: [W + 'List_of_ongoing_armed_conflicts', tx('Conflictos armados en curso (Wikipedia)')],
        op: [
          { o: 'sofocar', t: tx('Aplastarla con el ejército'), p: lim(0.15, 0.7, 0.35 + estabilidad(id) / 250), d: tx('Si fracasa, la región puede romper con el Estado.') },
          { o: 'paz', t: tx('Acuerdo de paz con autonomía'), p: 0.45, d: tx('Acaba la violencia; gana autogobierno.') },
          { o: 'independencia', t: tx('Aceptar su independencia'), p: 1, d: tx('Nace un nuevo Estado.') },
        ],
      })
      continue
    }
    if (!APOYO[r.nombre] && r.tipo === 'politico') continue
    out.push(secesion(id, r.nombre, v, real, a))
  }
  for (const u of terr) { const { v, real, a } = apoyoSecesion(u.es ?? u.nombre); out.push(secesion(id, u.es ?? u.nombre, v, real, a, u.id, u.nombre)) }
  return out
}
function secesion(id, n, v, real, a, unidad, rotulo = n) {
  const union = n === 'Irlanda del Norte'
  return {
    k: 's|' + (unidad || n), etiqueta: unidad ? tx('Territorio') : tx('Secesionismo'), titulo: union ? T`¿Permite un referéndum de unificación en ${tx(rotulo)}?` : T`¿Permite un referéndum de independencia en ${tx(rotulo)}?`,
    texto: real ? (F.apoyo[n] ? T`${a.tema && !a.contra ? esc(a.tema) : tx('Apoyo a la independencia')}: ${Math.round(v)} % (cambiado en la partida), según ${esc(a.quien)} (${esc(a.fecha)}).` : T`${a.tema && !a.contra ? esc(a.tema) : tx('Apoyo a la independencia')}: ${Math.round(v)} %, según ${esc(a.quien)} (${esc(a.fecha)}).`) : tx('Sin encuestas fiables.'),
    fuente: a?.url ? [a.url, tx('Encuesta citada en Wikipedia')] : null, actual: 'no',
    op: [
      { o: 'referendum', t: tx('Sí, que voten'), p: lim(0.02, 0.98, 1 / (1 + Math.exp(-(v - 50) / 6))), d: union ? tx('Si gana el sí, se une al país vecino.') : tx('Si gana el sí, nace un nuevo Estado. Si no, el movimiento se debilita.') },
      { o: 'no', t: tx('No'), fijo: true, d: tx('Todo sigue como está.') },
      { o: 'autonomia', t: tx('No, pero con más autogobierno'), postura: true, d: tx('Suele enfriar el independentismo.') },
      { o: 'dura', t: tx('No, y con mano dura'), postura: true, d: tx('Detenciones y prohibiciones: calma a corto plazo, más independentismo después.') },
    ],
  }
}

function bases(id) {
  const echadas = F.bases[id] || []
  const por = {}
  for (const b of tropasEn(id)) if (!echadas.includes(b.de) && C.U[b.de]) (por[b.de] ??= []).push(b.txt)
  const ks = Object.keys(por).sort((a, b) => fuerzaBase(b) - fuerzaBase(a)).slice(0, 3)
  if (!ks.length) return []
  return [{
    k: 'b|' + id, etiqueta: tx('Tropas extranjeras'), titulo: tx('¿Acepta las bases extranjeras en su territorio?'),
    texto: ks.map(k => esc(nom(k)) + ': ' + esc(por[k].slice(0, 2).join('; ') || tx('base militar'))).join('<br>'),
    fuente: [W + 'List_of_countries_with_overseas_military_bases', tx('Bases militares en el extranjero (Wikipedia)')],
    op: ks.map(k => ({ o: 'expulsar:' + k, t: T`Expulsar a ${nom(k)}`, p: 1, d: fuerzaBase(k) > fuerzaBase(id) * 3 ? tx('Se arriesga a represalias.') : '' })),
  }]
}

// Facciones rebeldes con territorio propio (FAR en Sudán, hutíes en Yemen…): su guerra contra el gobierno
function rebelion(id) {
  const d = DISPUTAS[id]
  if (!d?.rebelde || duenoF(C.U[id]) !== id || caido(d.de)) return []
  const de = d.de, avance = F.avance['r|' + id] || 0
  return [{
    k: 'r|' + id, etiqueta: tx('Guerra civil'), titulo: T`¿Qué hace con el gobierno de ${nom(de)}?`,
    texto: T`Controla ${esc(d.nombre)}; el gobierno reconocido de ${esc(nom(de))} quiere recuperarla.` + (avance ? ' ' + tx('Sus tropas ya han avanzado hacia la capital.') : ''),
    fuente: [W + 'List_of_ongoing_armed_conflicts', tx('Conflictos armados en curso (Wikipedia)')],
    op: [
      { o: 'ofensiva', t: avance ? tx('Asaltar la capital') : tx('Avanzar hacia la capital'), p: lim(0.1, 0.55, 0.22 + (estabilidad(de) < 40 ? 0.12 : 0) + avance * 0.05), d: avance ? tx('Si cae, controla todo el país.') : tx('Si fracasa, el gobierno contraataca.') },
      { o: 'unidad', t: tx('Negociar un gobierno de unidad'), p: 0.3, d: tx('El país se reunifica y la facción entra en el poder.') },
    ],
  }]
}

function crisis(id) {
  if (estabilidad(id) >= 30) return []
  return [{
    k: 'c|' + id, etiqueta: tx('Crisis'), titulo: tx('¿Cómo sale de la crisis?'), texto: tx('El país está al borde del colapso tras las últimas decisiones. Regiones y rebeldes pueden aprovecharlo.'), fuente: null,
    op: [
      { o: 'elecciones', t: tx('Elecciones anticipadas'), p: 0.6, d: tx('Si salen bien, renueva la confianza.') },
      { o: 'excepcion', t: tx('Estado de excepción'), p: 1, d: tx('Algo de calma; más independentismo.') },
    ],
  }]
}

// Guerras en las que no combate: qué postura toma
function ajenas(id) {
  return G().filter(w => ![...w.a.c, ...w.b.c].includes(id) && !w.a.c.some(caido)).map(w => {
    const c = conflictoPorClave(w.k), grande = fuerzaBase(id) > 1.5e10
    const op = [
      { o: 'neutral', t: tx('Neutralidad'), postura: true, d: tx('No se implica.') },
      { o: 'armar:a', t: T`Enviar armas a ${w.a.n}`, postura: true, d: '' },
      w.presion ? { o: 'presion:a', t: T`Embargo de armas y sanciones a ${w.a.n}`, postura: true, d: '' } : { o: 'armar:b', t: T`Enviar armas a ${w.b.n}`, postura: true, d: '' },
      grande && !w.presion ? { o: 'tropas:a', t: T`Mandar tropas a luchar con ${w.a.n}`, postura: true, d: [...w.b.c].some(nuclear) ? tx('El enemigo tiene armas nucleares.') : tx('Entrar en guerra.') } : null,
    ].filter(Boolean)
    return { k: 'x|' + w.id, etiqueta: tx('Guerra en el exterior'), titulo: T`¿Qué postura toma ante ${w.n}?`, texto: esc(w.texto), fuente: c ? [c.url, tx('Wikipedia')] : null, op }
  })
}

// Armas nucleares
function bomba(id) {
  if (nuclear(id)) return [{
    k: 'n|' + id, etiqueta: tx('Armas nucleares'), titulo: tx('¿Mantiene su arsenal nuclear?'), texto: tx('Es una de las nueve potencias con armas nucleares.'), fuente: [W + 'List_of_states_with_nuclear_weapons', tx('Estados con armas nucleares (Wikipedia)')], actual: 'mantener',
    op: [{ o: 'mantener', t: tx('Sí'), fijo: true, d: tx('La disuasión nuclear sigue.') }, { o: 'desarme', t: tx('No: desmantelarlo'), p: 1, d: tx('Gesto histórico; pierde su seguro contra una invasión.') }],
  }]
  if (fuerzaBase(id) < 4e9) return []
  return [{
    k: 'n|' + id, etiqueta: tx('Armas nucleares'), titulo: tx('¿Busca la bomba atómica?'), texto: tx('Hoy no tiene armas nucleares.'), fuente: [W + 'Treaty_on_the_Non-Proliferation_of_Nuclear_Weapons', tx('Tratado de No Proliferación (Wikipedia)')], actual: 'no',
    op: [{ o: 'no', t: tx('No'), fijo: true, d: tx('Respeta el Tratado de No Proliferación.') }, { o: 'bomba', t: tx('Sí: un programa nuclear militar'), p: lim(0.1, 0.65, fuerzaBase(id) / 5e10), d: tx('Sanciones seguras y riesgo de un ataque preventivo.') }],
  }]
}

// Reconocimiento de Estados y anexiones disputados: postura de hoy (listas de reconocimiento.js) o la decidida en la partida
const RECO = ['PSX', 'KOS', 'TWN', 'SAH', 'SOL', 'CYN', 'X_ABJ', 'X_OSE', 'X_CRI', 'X_UCR', 'X_GOL', 'ISR']
const nombreReco = e => DISPUTAS[e].anexion ? T`Anexión de ${DISPUTAS[e].nombre} por ${nom(DISPUTAS[e].facto)}` : DISPUTAS[e].nombre
const reconoceF = (id, e) => F.reco[id + '|' + e] ?? (DISPUTAS[e].si ? DISPUTAS[e].si.includes(id) : !DISPUTAS[e].no.includes(id))
const recos = id => RECO.filter(e => DISPUTAS[e] && C.U[e] && e !== id && DISPUTAS[e].de !== id && DISPUTAS[e].facto !== id && (e !== 'ISR' || !reconoceF(id, e) || F.reco[id + '|ISR'] != null))

export function cuestiones(id, solo) {
  if (!C.U[id]) return []
  if (solo) return secesiones(id, solo)
  return [...crisis(id), ...rebelion(id), ...guerras(id), ...territorios(id), ...secesiones(id), ...bases(id), ...ajenas(id), ...bomba(id)]
}

// ------------------------------------------------------------------ consecuencias
const tirar = p => Math.random() < p
const nota = (id, t) => { F.registro.unshift({ n: F.turno, id, t }); F.registro.length = Math.min(F.registro.length, 60) }
const pasar = (k, id) => { F.dueno[k] = id; if (dueno(C.U[k]) === id) delete F.dueno[k] }
// Conquista entera de un país (salvo potencias nucleares, que no caen así)
function conquistar(id, e) {
  for (const u of unidadesDe(e)) pasar(u.id, id)
  tocarEstab(id, -6)
  return T` ${nom(e)} cae entera bajo control de ${nom(id)}. Medio mundo lo condena.`
}

function reconocer(id, o) {
  const [e, v] = o.split(':'), si = v === '1', d = DISPUTAS[e]
  if (!d || !recos(id).includes(e)) return null
  if (reconoceF(id, e) === si) return { ok: true, t: T`${nom(id)} ya tiene esa postura.` }
  F.turno++
  F.reco[id + '|' + e] = si
  let t = d.anexion ? (si ? T`${nom(id)} reconoce la anexión de ${d.nombre} por ${nom(d.facto)}.` : T`${nom(id)} deja de reconocer la anexión de ${d.nombre} por ${nom(d.facto)}.`) : (si ? T`${nom(id)} reconoce a ${d.nombre}.` : T`${nom(id)} deja de reconocer a ${d.nombre}.`)
  // Quién se lo toma mal
  const rival = si ? (d.anexion ? d.de : e === 'PSX' ? 'ISR' : e === 'ISR' ? null : d.de) : (d.anexion ? d.facto : e === 'ISR' ? 'ISR' : e === 'PSX' ? null : e)
  if (rival && C.U[rival] && !caido(rival)) {
    if (fuerzaBase(rival) > fuerzaBase(id) * 2 && tirar(0.5)) { tocarEstab(id, -5); t += T` ${nom(rival)} rompe relaciones y aplica sanciones.` }
    else t += T` ${nom(rival)} protesta.`
  }
  nota(id, t); guardar()
  return { ok: true, t }
}

export function actuar(id, k, o) {
  if (k === 'reco') return reconocer(id, o)
  const q = cuestiones(id, k.startsWith('s|') || k.startsWith('a|') ? k.slice(2) : null).find(x => x.k === k)
  const op = q?.op.find(x => x.o === o)
  if (!q || !op) return null
  const antes = F.post[k] ?? q.actual
  if ((op.fijo || op.postura) && antes === o) return { ok: true, t: T`${nom(id)} ya tiene esa postura.` }
  F.turno++
  const ok = op.p == null || op.p >= 1 || tirar(op.p)
  const [tipo, ref] = [k.slice(0, 1), k.slice(2)]
  let t = ''
  if (op.fijo) {
    t = T`${nom(id)} mantiene la postura de siempre: ${op.t[0].toLowerCase() + op.t.slice(1)}.`
    if (tipo === 'x') delete F.bando[ref + '|' + id]
  } else if (tipo === 'g') {
    const x = conflictosDe(id).find(y => y.k === ref && y.papel === 'combate')
    const { enemigos } = balanza(id, x), clave = ref + '|' + id
    if (o === 'ofensiva') {
      if (ok) {
        // Primero recupera lo suyo; luego las zonas rebeldes; luego avanza contra el enemigo
        const mio = Object.keys(DISPUTAS).find(u => DISPUTAS[u].de === id && duenoF(C.U[u]) !== id && (enemigos.includes(duenoF(C.U[u])) || DISPUTAS[u].rebelde))
        const reg = C.regiones.find(r => r.pais === id && r.tipo === 'armado' && !F.sofocadas[r.nombre] && !F.nuevos[r.nombre])
        if (mio) { pasar(mio, id); t = T`La ofensiva de ${nom(id)} triunfa: recupera ${DISPUTAS[mio].nombre}.` }
        else if (reg && x.c.lugar.includes(id)) { F.sofocadas[reg.nombre] = 'ofensiva'; t = T`${nom(id)} recupera el control de ${tx(reg.nombre)}.` }
        else {
          const e = enemigos.filter(e => !nuclear(e)).sort((a, b) => fuerza(a) - fuerza(b))[0]
          if (e) {
            F.avance[clave] = (F.avance[clave] || 0) + 1
            // Lo que el enemigo ocupa de otros cae primero
            const suyo = Object.keys(C.U).find(u => duenoF(C.U[u]) === e && u !== e && (DISPUTAS[u] || C.U[u].sov !== e))
            if (suyo) { pasar(suyo, id); t = T`${nom(id)} avanza y toma ${DISPUTAS[suyo]?.nombre || nom(suyo)}.` }
            else if (F.avance[clave] >= 2) t = T`${nom(id)} rompe el frente.` + conquistar(id, e)
            else t = T`${nom(id)} avanza en territorio de ${nom(e)}. Otra victoria y podría hacerse con todo el país.`
          } else t = T`${nom(id)} gana batallas, pero sus enemigos (con armas nucleares o sin territorio propio) no se rinden.`
        }
        tocarEstab(id, +3)
      } else {
        tocarEstab(id, -12)
        const perdido = Object.keys(C.U).find(u => duenoF(C.U[u]) === id && u !== id && DISPUTAS[u] && enemigos.includes(DISPUTAS[u].de))
        if (perdido && tirar(0.5)) { pasar(perdido, DISPUTAS[perdido].de); t = T`La ofensiva fracasa y la contraofensiva le arrebata ${DISPUTAS[perdido].nombre}.` }
        else t = T`La ofensiva de ${nom(id)} fracasa con muchas bajas.`
      }
    } else if (o === 'altofuego') {
      if (ok) { F.paz[ref] = F.turno; tocarEstab(id, +8); t = T`Alto el fuego en «${x.c.n}». El frente queda congelado.` }
      else t = T`Las conversaciones sobre «${x.c.n}» no llegan a nada.`
    } else if (o === 'ayuda') {
      const { aliados } = balanza(id, x)
      if (ok) { F.ayuda[clave] = true; t = T`${aliados.length ? lista(aliados.slice(0, 2).map(nom)) : tx('Varios países')} envían armas a ${nom(id)}: su fuerza crece un 50 % en esta guerra.` }
      else t = T`Nadie quiere implicarse: ${nom(id)} sigue sola.`
    } else if (o === 'retirada') {
      F.fuera[clave] = F.turno
      for (const u of Object.keys(C.U)) if (DISPUTAS[u] && duenoF(C.U[u]) === id && enemigos.includes(DISPUTAS[u].de)) pasar(u, DISPUTAS[u].de)
      tocarEstab(id, -4); t = T`${nom(id)} se retira de «${x.c.n}».`
    } else if (o === 'ceder') {
      F.paz[ref] = F.turno
      const rs = rebeldes(id), perdido = Object.keys(DISPUTAS).filter(u => DISPUTAS[u].de === id && enemigos.includes(duenoF(C.U[u])) && !F.renuncia[u])
      for (const u of rs) F.renuncia[u] = true
      for (const u of perdido) F.renuncia[u] = true
      const reg = C.regiones.find(r => r.pais === id && r.tipo === 'armado' && !F.sofocadas[r.nombre] && !F.nuevos[r.nombre])
      if (rs.length) t = T`${nom(id)} reconoce a ${lista(rs.map(u => DISPUTAS[u].nombre))} y la guerra termina.`
      else if (perdido.length) t = T`${nom(id)} firma la paz y cede ${lista(perdido.map(u => DISPUTAS[u].nombre))}.`
      else if (reg) { F.nuevos[reg.nombre] = { de: id, n: F.turno }; t = T`${nom(id)} acepta la independencia de ${tx(reg.nombre)}. Nace un Estado.` }
      else t = T`${nom(id)} firma la paz haciendo concesiones.`
      tocarEstab(id, -5)
    }
  } else if (tipo === 'r') {
    const de = DISPUTAS[id].de
    if (o === 'ofensiva') {
      if (ok) {
        F.avance['r|' + id] = (F.avance['r|' + id] || 0) + 1
        if (F.avance['r|' + id] >= 2) { for (const u of unidadesDe(de)) pasar(u.id, id); t = T`${nom(id)} toma la capital: todo ${nom(de)} queda bajo su control.` }
        else { tocarEstab(de, -10); t = T`${nom(id)} avanza hacia la capital de ${nom(de)}.` }
      } else if (tirar(0.4)) { pasar(id, de); t = T`La ofensiva fracasa y el gobierno de ${nom(de)} recupera ${DISPUTAS[id].nombre}.` }
      else { tocarEstab(id, -10); t = T`La ofensiva de ${nom(id)} se estrella contra las defensas del gobierno.` }
    } else if (ok) { pasar(id, de); tocarEstab(de, +12); t = T`Acuerdo de unidad: ${DISPUTAS[id].nombre} vuelve a ${nom(de)}, con la facción en el gobierno.` }
    else t = T`No hay acuerdo entre ${nom(id)} y el gobierno de ${nom(de)}.`
  } else if (tipo === 't') {
    const amo = duenoF(C.U[ref]), n = DISPUTAS[ref]?.nombre || nom(ref)
    if (o === 'fuerza') {
      if (ok) { pasar(ref, id); tocarEstab(id, +4); tocarEstab(amo, -10); t = T`${nom(id)} se hace con ${n} por la fuerza.` }
      else { tocarEstab(id, -15); t = T`El intento de ${nom(id)} de tomar ${n} acaba en desastre.` }
    } else if (o === 'negociar') {
      if (ok) { pasar(ref, id); t = T`Acuerdo histórico: ${nom(amo)} devuelve ${n} a ${nom(id)}.` }
      else t = T`${nom(amo)} se niega a hablar de ${n}.`
    } else { F.renuncia[ref] = true; tocarEstab(id, -4); t = T`${nom(id)} renuncia a ${n}.` }
  } else if (tipo === 'o') {
    const d = DISPUTAS[ref], de = d ? d.de : C.U[ref].sov, n = d?.nombre || nom(ref)
    if (o === 'devolver' || !ok) { pasar(ref, de); tocarEstab(id, o === 'devolver' ? -3 : -6); t = o === 'devolver' ? (de === ref ? T`${nom(id)} devuelve ${n}, que vuelve a ser independiente.` : T`${nom(id)} devuelve ${n} a ${nom(de)}.`) : T`El referéndum en ${n} rechaza a ${nom(id)}, que se retira.` }
    else { F.renuncia[ref] = true; tocarEstab(id, +3); t = T`${n} vota quedarse con ${nom(id)}.` }
  } else if (tipo === 's' || tipo === 'a') {
    const unidad = C.U[ref] ? ref : null, n = unidad ? nom(ref) : tx(ref), ka = unidad ? (C.U[ref].es ?? n) : ref
    if (o === 'referendum') {
      if (ok) {
        const vecino = ka === 'Irlanda del Norte' ? 'IRL' : null
        if (unidad) F.dueno[unidad] = unidad
        else F.nuevos[ka] = { de: id, n: F.turno, ...(vecino ? { une: vecino } : {}) }
        tocarEstab(id, -8)
        t = vecino ? T`Gana el sí: ${n} se une a ${nom(vecino)}.` : T`Gana el sí: ${n} se independiza de ${nom(id)}.`
      } else { F.apoyo[ka] = (F.apoyo[ka] || 0) - 10; tocarEstab(id, +4); t = T`Gana el no en ${n}. El independentismo se desinfla.` }
    } else if (o === 'autonomia') { F.apoyo[ka] = (F.apoyo[ka] || 0) - 6; tocarEstab(id, +3); t = T`${nom(id)} amplía el autogobierno de ${n}.` }
    else if (o === 'dura') {
      F.apoyo[ka] = (F.apoyo[ka] || 0) + 9; tocarEstab(id, -4)
      t = T`Mano dura en ${n}: detenciones y protestas.`
      if (apoyoSecesion(ka).v > 55 && tirar(0.3)) { if (unidad) F.dueno[unidad] = unidad; else F.nuevos[ka] = { de: id, n: F.turno }; t += T` ${n} declara la independencia por su cuenta.` }
    } else if (o === 'sofocar') {
      if (ok) { F.sofocadas[ka] = 'ofensiva'; tocarEstab(id, +5); t = T`El ejército de ${nom(id)} retoma ${n}.` }
      else { tocarEstab(id, -10); if (tirar(0.4)) { F.nuevos[ka] = { de: id, n: F.turno }; t = T`La ofensiva fracasa y ${n} rompe con ${nom(id)}.` } else t = T`La ofensiva en ${n} se estanca.` }
    } else if (o === 'paz') {
      if (ok) { F.sofocadas[ka] = 'paz'; tocarEstab(id, +6); t = T`Acuerdo de paz en ${n}: deja las armas a cambio de autonomía.` }
      else t = T`Las negociaciones en ${n} fracasan.`
    } else if (o === 'independencia') { F.nuevos[ka] = { de: id, n: F.turno }; tocarEstab(id, -6); t = T`${nom(id)} acepta la independencia de ${n}.` }
  } else if (tipo === 'b') {
    const e = o.split(':')[1]
    ;(F.bases[id] ??= []).push(e)
    tocarEstab(id, +2)
    t = T`${nom(id)} expulsa a las tropas de ${nom(e)}.`
    if (fuerzaBase(e) > fuerzaBase(id) * 3 && tirar(0.35)) { tocarEstab(id, -10); t += T` ${nom(e)} responde con sanciones.` }
  } else if (tipo === 'c') {
    if (o === 'elecciones') { if (ok) { tocarEstab(id, +20); t = T`Las elecciones en ${nom(id)} devuelven la calma.` } else { tocarEstab(id, -5); t = T`Las elecciones en ${nom(id)} salen mal: nadie gobierna.` } }
    else { tocarEstab(id, +8); for (const r of C.regiones.filter(r => r.pais === id)) F.apoyo[r.nombre] = (F.apoyo[r.nombre] || 0) + 5; t = T`Estado de excepción en ${nom(id)}.` }
  } else if (tipo === 'x') {
    const w = G().find(w => w.id === ref), [accion, lado] = o.split(':'), clave = w.id + '|' + id
    if (accion === 'neutral') { delete F.bando[clave]; t = T`${nom(id)} se declara neutral ante ${w.n}.` }
    else {
      F.bando[clave] = { o: accion, lado }
      const s = w[lado], otro = w[lado === 'a' ? 'b' : 'a']
      if (accion === 'armar') t = T`${nom(id)} empieza a enviar armas a ${s.n}.`
      else if (accion === 'presion') t = T`${nom(id)} decreta un embargo de armas y sanciones contra ${s.n}.`
      else {
        tocarEstab(id, -5); t = T`${nom(id)} entra en ${w.n} junto a ${s.n}.`
        const atomica = otro.c.find(nuclear)
        if (atomica && tirar(0.15)) { tocarEstab(id, -15); t += T` ${nom(atomica)} responde atacando su territorio.` }
      }
      // Represalias de la potencia afectada, si es mucho más fuerte
      const rival = (accion === 'presion' ? s : otro).c.filter(e => C.U[e] && !caido(e)).sort((a, b) => fuerzaBase(b) - fuerzaBase(a))[0]
      if (rival && accion !== 'tropas' && fuerzaBase(rival) > fuerzaBase(id) * 2 && tirar(0.3)) { tocarEstab(id, -4); t += T` ${nom(rival)} responde con represalias económicas.` }
    }
  } else if (tipo === 'n') {
    if (o === 'desarme') { F.nuke[id] = 'no'; tocarEstab(id, -3); t = T`${nom(id)} desmantela su arsenal nuclear.` }
    else if (ok) { F.nuke[id] = 'si'; tocarEstab(id, -5); t = T`${nom(id)} hace su primera prueba nuclear. Llueven condenas y sanciones, pero ya nadie se atreverá a invadirla.` }
    else { tocarEstab(id, -10); t = tirar(0.4) ? T`El programa nuclear secreto de ${nom(id)} sale a la luz: sanciones y un bombardeo de sus instalaciones.` : T`El programa nuclear secreto de ${nom(id)} sale a la luz: sanciones.` }
  }
  if (op.fijo || op.postura) F.post[k] = o
  else delete F.post[k]
  // Una crisis grave abre la puerta a los rebeldes
  if (estabilidad(id) < 15) {
    const reg = C.regiones.find(r => r.pais === id && r.tipo === 'armado' && !F.sofocadas[r.nombre] && !F.nuevos[r.nombre])
    if (reg && tirar(0.5)) { F.nuevos[reg.nombre] = { de: id, n: F.turno }; t += T` Con el Estado hundido, ${tx(reg.nombre)} se separa.` }
  }
  nota(id, t)
  guardar()
  return { ok, t, p: op.p }
}

// ------------------------------------------------------------------ fichas
// Una pregunta de Estado con sus posturas; la elegida (o la real de hoy) queda marcada
const pregunta = q => {
  const sel = F.post[q.k] ?? q.actual
  return `<div class="cuestion"><small>${esc(q.etiqueta)}</small><h4>${esc(q.titulo)}</h4><p>${q.texto}</p>${q.fuente ? `<p class="fte"><a href="${esc(q.fuente[0])}" target="_blank" rel="noopener">${esc(q.fuente[1])}</a></p>` : ''}
    <div class="opciones">${q.op.map(op => `<button data-accion="${esc(q.k)}" data-op="${esc(op.o)}"${op.o === sel ? ' class="sel" aria-pressed="true"' : ''}${op.p === 0 ? ' disabled' : ''}><b>${esc(op.t)}${op.o === sel ? ` <em>${F.post[q.k] ? tx('su postura') : tx('postura actual')}</em>` : ''}</b>${op.d ? `<span>${esc(op.d)}</span>` : ''}</button>`).join('')}</div></div>`
}
const reconocimientos = id => {
  const es = recos(id)
  if (!es.length) return ''
  return `<div class="cuestion"><small>${tx('Reconocimientos')}</small><h4>${tx('¿A quién reconoce?')}</h4><p>${tx('Marcado, lo que reconoce hoy según las listas de Wikipedia (en revisión) o lo decidido en la partida.')}</p>
    ${es.map(e => { const v = reconoceF(id, e); return `<div class="reco"><span>${esc(nombreReco(e))}</span><button data-accion="reco" data-op="${e}:1"${v ? ' class="sel"' : ''}>${tx('Sí')}</button><button data-accion="reco" data-op="${e}:0"${v ? '' : ' class="sel"'}>${tx('No')}</button></div>` }).join('')}</div>`
}
export function bloqueFiccion(id, resultado, solo) {
  const qs = cuestiones(id, solo), fuera = q => /^[xn]\|/.test(q.k)
  const res = resultado ? `<p class="resultado ${resultado.ok ? 'bien' : 'mal'}">${esc(resultado.t)}</p>` : ''
  const casa = qs.filter(q => !fuera(q)), ext = solo ? '' : qs.filter(fuera).map(pregunta).join('') + reconocimientos(id)
  const cuerpo = (casa.length ? `<h3 class="tema">${tx('Sobre la mesa en casa')}</h3>${casa.map(pregunta).join('')}` : solo ? '' : `<p class="sub">${T`Ni guerras, ni territorios disputados, ni secesionismos, ni tropas extranjeras en ${esc(nom(id))}.`}</p>`)
    + (ext ? `<h3 class="tema">${tx('Política exterior')}</h3>${ext}` : '')
  const hist = F.registro.filter(r => r.id === id).slice(0, 4)
  return `<section class="ficcion"><h3>${tx('Política ficción')}</h3><p class="sub">${T`Tú decides el futuro de ${esc(nom(id))}. Lo que salga de cada decisión no está escrito.`}</p>${res}${cuerpo}
    ${hist.length ? `<details><summary>${tx('Lo que ha decidido')}</summary>${hist.map(r => `<p class="sub">${esc(r.t)}</p>`).join('')}</details>` : ''}</section>`
}

// Ficha de un Estado nacido en la partida
export function fichaNueva(nombre, n, cerrar) {
  const d = F.nuevos[nombre]
  return `${cerrar}<div class="cab"><div><h2>${esc(tx(nombre))}</h2><p>${d.une ? T`Unida a ${esc(nom(d.une))} en la ficción` : tx('Estado independiente en la ficción')}</p></div></div>
    <section class="ficcion"><p class="sub">${T`Antes formaba parte de ${esc(nom(d.de))}.`}</p><button class="fila" data-ir="${d.de}"><span>${esc(nom(d.de))}</span><em>${tx('Ver país')}</em></button>
    <button class="fila" data-reintegrar="${esc(nombre)}"><span>${T`Deshacer: vuelve a ${esc(nom(d.de))}`}</span><em>${tx('Reunificación')}</em></button></section>`
}
export function reintegrar(nombre) {
  const d = F.nuevos[nombre]; if (!d) return
  delete F.nuevos[nombre]; F.turno++; nota(d.de, T`${tx(nombre)} vuelve a formar parte de ${nom(d.de)}.`); guardar()
}

export function leyendaFiccion() {
  const n = Object.keys(F.nuevos).length, c = Object.keys(F.dueno).length
  return `<b>${tx('Política ficción')}</b><p class="sub">${tx('Haz clic en un país: verás los temas que tiene hoy sobre la mesa (guerras, referéndums, reconocimientos, armas nucleares…) y decidirás su futuro.')}</p>
  <p class="sub">${T`${c} territorios han cambiado de manos · ${n} Estados nuevos`}</p>
  ${F.registro.slice(0, 5).map(r => `<p class="sub">${esc(r.t)}</p>`).join('')}
  ${F.turno ? `<button class="reiniciar" data-reiniciar>${tx('Volver al mundo real')}</button>` : ''}`
}
// Color estable para cada Estado nuevo
export const colorNuevo = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360},${45 + h % 20}%,${48 + (h >> 8) % 12}%)` }

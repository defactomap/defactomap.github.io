import { articles } from './catala.js'
// Idioma de la interfaz y de los datos. Los textos se escriben en castellano y se traducen por su texto original:
// t('Capital') busca 'Capital' en public/data/idioma-XX.json (generado por scripts/idiomas.mjs).
export const LENGUAS = [['es', 'Español'], ['ca', 'Català'], ['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['pt', 'Português'], ['it', 'Italiano']]
const LOCALE = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB', fr: 'fr-FR', de: 'de-DE', pt: 'pt-PT', it: 'it-IT' }
// En los scripts de Node no hay navegador: se usa el castellano
const guardada = globalThis.localStorage?.getItem('lengua'), nav = globalThis.document ? (navigator.language || 'es').slice(0, 2) : 'es'
export const lengua = LENGUAS.some(l => l[0] === guardada) ? guardada : LENGUAS.some(l => l[0] === nav) ? nav : 'es'
export const locale = LOCALE[lengua]
if (globalThis.document) document.documentElement.lang = lengua

let D = {}, PAISES = {}, PERSONAS = {}
export async function cargarIdioma(json) {
  if (lengua === 'es') return
  try { const d = await json('idioma-' + lengua); D = d.t || {}; PAISES = d.paises || {}; PERSONAS = d.personas || {} } catch { }
}
export const nombrePais = (id, es) => PAISES[id] || t(es)
// Nombres de persona en cada idioma (etiquetas de Wikidata): Felipe VI de España → Felip VI d'Espanya
export const nombrePersona = es => PERSONAS[es] || es

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const RE_FECHA = new RegExp(`(?:(\\d{1,2}) de )?(${MESES.join('|')}) de (\\d{4})`, 'g')
// Fechas escritas en castellano («15 de octubre de 2023», «junio de 2026») al formato del idioma elegido
export const fechas = s => lengua === 'es' ? s : s.replace(RE_FECHA, (_, d, m, a) => new Date(+a, MESES.indexOf(m), +d || 1, 12).toLocaleDateString(locale, d ? { day: 'numeric', month: 'long', year: 'numeric' } : { month: 'long', year: 'numeric' }))

// Frases con huecos: t('Ver el mundo según {0}', nombre)
export function t(s, ...a) {
  if (s == null || s === '') return s
  let r = D[s]
  if (r == null && lengua !== 'es') {
    // Frases generadas con números o fechas: se buscan por su patrón (claves con {0}, {1}...)
    for (const [k, v] of PATRONES()) { const m = s.match(k); if (m) { r = v.replace(/\{(\d)\}/g, (_, i) => t(m[+i + 1])); break } }
  }
  r ??= s
  a.forEach((x, i) => { r = r.replaceAll('{' + i + '}', x) })
  return fechas(a.length && lengua === 'ca' ? articles(r) : r)
}
let pat
const PATRONES = () => pat ??= Object.keys(D).filter(k => k.includes('{0}') && !k.startsWith('{')).map(k => [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)') + '$'), D[k]])


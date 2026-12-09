// Compara los datos de hoy con la última foto guardada y apunta cada dato que ha cambiado.
// huella.json: la foto de todo lo que muestra la web. novedades.json: los cambios de los últimos 30 días, por id del mapa.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { merge } from 'topojson-client'
import { DISPUTAS, PARLAMENTOS, RECLAMADOS } from '../src/reconocimiento.js'
import { APOYO } from '../src/apoyo.js'

const leer = n => JSON.parse(fs.readFileSync(`public/data/${n}.json`, 'utf8'))
const D = 'public/data/'
const hoy = new Date().toISOString().slice(0, 10)
const huella = {}
const pon = (id, campo, v) => { if (v != null && v !== '') (huella[id] ??= {})[campo] = typeof v === 'string' ? v : JSON.stringify(v) }
const resumen = o => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 10)
const llano = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const claveR = n => 'R_' + llano(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const num = n => Math.round(n).toLocaleString('es-ES')

const { paises } = leer('paises'), partidos = leer('partidos'), facciones = leer('facciones'), grupos = leer('grupos')
const topo = leer('unidades'), regiones = leer('regiones')
const lider = l => l && l.nombre + (l.partido ? ` (${l.partido})` : '')

for (const [id, p] of Object.entries(paises)) {
  pon(id, 'Jefatura de Estado', [p.estado, ...(p.estados || [])].filter(Boolean).map(lider).join(', '))
  pon(id, 'Gobierno', lider(p.gobierno))
  pon(id, 'Sistema político', p.sistema)
  pon(id, 'Capital', p.capital)
  if (p.poblacion) pon(id, 'Población', num(p.poblacion))
  if (p.pib) pon(id, 'PIB (millones de $)', num(p.pib / 1e6))
}
// Ideologías: cuentan para el país donde gobierna o tiene escaños el partido
const ideo = q => partidos[q] && [...(partidos[q].pos || []), ...(partidos[q].ideo || [])].join(', ')
for (const [id, p] of Object.entries(paises)) for (const l of [p.estado, p.gobierno, ...(p.estados || [])]) if (l?.partidoId && ideo(l.partidoId)) pon(id, `Ideología: ${l.partido}`, ideo(l.partidoId))
const auto = fs.existsSync(D + 'parlamentos.json') ? leer('parlamentos') : {}
for (const [id, par] of Object.entries({ ...auto, ...PARLAMENTOS })) {
  pon(id, par.camara, par.g.map(([n, v]) => `${n} ${v}`).join(', '))
  pon(id, 'Elecciones', par.fecha)
  for (const [n, , , q] of par.g) if (q && ideo(q)) pon(id, `Ideología: ${n}`, ideo(q))
}
for (const [id, f] of Object.entries(facciones)) {
  pon(id, 'Líderes', f.lideres.map(l => `${l.nombre} (${l.cargo})`).join(', '))
  for (const [k, t] of [['tipo', 'Tipo'], ['sede', 'Sede'], ['fuerza', 'Fuerza dominante'], ['apoyos', 'Apoyo exterior'], ['rival', 'Enfrente']]) pon(id, t, f[k])
}
for (const [id, d] of Object.entries(DISPUTAS)) {
  pon(id, 'Lo reconocen', d.si?.join(' '))
  pon(id, 'No lo reconocen', d.no?.join(' '))
  pon(id, 'Control', d.facto)
}
for (const [id, de] of Object.entries(RECLAMADOS)) pon(id, 'Lo reclama', de)
for (const [n, g] of Object.entries(grupos)) {
  const id = claveR(n)
  pon(id, 'Situación', g.situacion)
  for (const x of g.grupos) pon(id, x.nombre, x.lideres.map(l => `${l.nombre} (${l.cargo})`).join(', ') || 'sin liderazgo confirmado')
}
for (const [n, a] of Object.entries(APOYO)) if (!a.sin) pon(claveR(n), 'Apoyo a la independencia', `${a.si} % sí, ${a.no} % no (${a.fecha})`)
// Fronteras: solo se dice que han cambiado
for (const g of topo.objects.u.geometries) pon(g.id, 'Fronteras', resumen(merge(topo, [g]).coordinates))
for (const f of regiones.features) pon(claveR(f.properties.nombre), 'Zona marcada', resumen(f.geometry.coordinates))

const antes = fs.existsSync(D + 'huella.json') ? leer('huella') : null
const nov = fs.existsSync(D + 'novedades.json') ? leer('novedades') : {}
let n = 0
// --sin-avisos: guarda la foto sin apuntar novedades (al añadir un tipo de dato nuevo a la web)
const callar = process.argv.includes('--sin-avisos')
if (antes && !callar) for (const id of new Set([...Object.keys(antes), ...Object.keys(huella)])) {
  const a = antes[id] || {}, b = huella[id] || {}
  for (const campo of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[campo] === b[campo]) continue
    const geo = campo === 'Fronteras' || campo === 'Zona marcada'
    ;(nov[id] ??= []).push({ fecha: hoy, campo, antes: geo ? null : a[campo] ?? null, ahora: geo ? (b[campo] ? 'Han cambiado' : 'Desaparece') : b[campo] ?? null })
    n++
    console.log(id, '|', campo, '|', geo ? '' : `${a[campo] ?? '—'} → ${b[campo] ?? '—'}`)
  }
}
// Se guardan 30 días
const limite = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
for (const id of Object.keys(nov)) { nov[id] = nov[id].filter(c => c.fecha >= limite); if (!nov[id].length) delete nov[id] }
fs.writeFileSync(D + 'huella.json', JSON.stringify(huella))
fs.writeFileSync(D + 'novedades.json', JSON.stringify(nov))
console.log(antes ? `${n} cambios nuevos` : 'Primera foto guardada: a partir de ahora se comparará con ella')

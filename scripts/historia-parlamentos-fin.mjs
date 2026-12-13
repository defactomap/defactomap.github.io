// Pone a cada elección de public/data/historia-parlamentos.json hasta cuándo vale (fin): la siguiente elección, la
// disolución anotada a mano (scripts/historia-parlamentos-manual.json) o, si no hay nada, 6 años después
import fs from 'node:fs'
const ruta = 'public/data/historia-parlamentos.json', P = JSON.parse(fs.readFileSync(ruta))
const M = JSON.parse(fs.readFileSync('scripts/historia-parlamentos-manual.json'))
const mas6 = f => (+f.slice(0, 4) + 6) + f.slice(4)
let tope = 0
for (const [p, l] of Object.entries(P)) {
  if (!Array.isArray(l)) continue
  l.sort((a, b) => a.fecha.localeCompare(b.fecha))
  l.forEach((e, i) => {
    const sig = l[i + 1]?.fecha || '9999-12-31', dis = (M.disueltos[p] || []).find(d => d > e.fecha && d < sig)
    const lim = M.prorrogas[p + ':' + e.fecha] || mas6(e.fecha)
    e.fin = [sig, dis, lim].filter(Boolean).sort()[0]
    if (e.fin === '9999-12-31') e.fin = null
    if (e.fin === lim && !M.prorrogas[p + ':' + e.fecha] && lim < sig && lim < new Date().toISOString().slice(0, 10)) { e.tope = 1; tope++ } else delete e.tope
  })
}
fs.writeFileSync(ruta, JSON.stringify(P))
console.log('Parlamentos: fin puesto;', tope, 'caducados a los 6 años sin disolución anotada (revisar en la auditoría)')

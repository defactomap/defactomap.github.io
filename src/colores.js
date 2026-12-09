import { neighbors } from 'topojson-client'

const FIJO = { ESP: '#d2a93c', FRA: '#3d68b5', DEU: '#6d7368', ITA: '#4f8f4c', GBR: '#c04f62', PRT: '#3f8a6b', RUS: '#8f3a34', USA: '#3b7ba6', CHN: '#c4713c', TWN: '#4a6ea8', UKR: '#d8c04a', POL: '#c98a96', TUR: '#a5b464', GRC: '#6fa9c9', JPN: '#d9a08f', IND: '#c98a3f', BRA: '#57964a', CAN: '#a84f45', AUS: '#5b8f7a', SWE: '#4a86b8', NOR: '#9a6a5f', FIN: '#a9bccb', SRB: '#8a6a7c', KOS: '#5277b0', ISR: '#7fa6cf', PSX: '#5a8f58', IRN: '#5f8f80', SAU: '#8fa05a', EGY: '#c7b06a', ZAF: '#8f6fa0', MAR: '#a85a4a', DZA: '#6f9a6a', ARG: '#86b3d0', MEX: '#6a9a58', KAZ: '#5fa3a0', MNG: '#a88a5a', ATA: '#b9c4c6', MDA: '#a88fc0', ROU: '#c2b050', GEO: '#b88a86', DNK: '#b0685a', SDN: '#a8925a', LBY: '#7d8f5a', YEM: '#a06f55' }
const PAL = ['#8fa468', '#b98a55', '#7f93b5', '#a8737a', '#6aa08d', '#c2a860', '#8c7ba6', '#b5745a', '#6f8fa0', '#a3a077', '#93a7a0', '#c08f7c']
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])) }

// Asigna a cada unidad un color que se distinga del de sus vecinos
export function colores(topo) {
  const gs = topo.objects.u.geometries, vec = neighbors(gs), c = { ...FIJO }
  gs.forEach((g, i) => {
    if (c[g.id]) return
    const usados = vec[i].map(j => c[gs[j].id]).filter(Boolean)
    const k = [...g.id].reduce((s, x) => s * 31 + x.charCodeAt(0), 7) % PAL.length
    const op = PAL.map((_, n) => PAL[(n + k) % PAL.length])
    const sep = p => Math.min(999, ...usados.map(u => dist(u, p)))
    c[g.id] = op.find(p => sep(p) > 55) || op.sort((a, b) => sep(b) - sep(a))[0]
  })
  return c
}

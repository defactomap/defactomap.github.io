// Pestaña «Progreso»: cuánto está completa la línea temporal y en qué se trabaja (public/data/progreso.json,
// generado por scripts/historia-auditoria.mjs)
import { t } from './idioma.js'

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const color = v => v >= 90 ? '#5f9e5a' : v >= 60 ? '#c9a13b' : v >= 30 ? '#c4743a' : '#a8433a'

export function fichaProgreso(p) {
  const cols = [['estado', 'Jefe de Estado'], ['gobierno', 'Jefe de Gobierno'], ['parlamento', 'Parlamento'], ['poblacion', 'Población'], ['pib', 'PIB']]
  const celda = v => `<td style="background:${color(v)}">${v}%</td>`
  const tabla = `<table class="prog"><tr><th>${t('Año')}</th><th>${t('Países')}</th>${cols.map(([, n]) => `<th>${t(n)}</th>`).join('')}</tr>${p.cobertura.map(c => `<tr><td>${c.ano}</td><td>${c.paises}</td>${cols.map(([k]) => celda(c[k])).join('')}</tr>`).join('')}</table>`
  const permiso = p.pendientes.filter(x => !x.hecho && /permiso/i.test(x.texto)), abiertos = p.pendientes.filter(x => !x.hecho && !permiso.includes(x)), hechos = p.pendientes.filter(x => x.hecho)
  const lista = l => `<ul>${l.map(x => `<li>${esc(x.texto)}</li>`).join('')}</ul>`
  const avisos = Object.entries(p.avisos)
  return `<button class="x" data-cerrar aria-label="${t('Cerrar ficha')}">✕</button>
  <h3>${t('Progreso de la línea temporal')}</h3>
  <p class="sub">${t('Actualizado el {0}', p.fecha.split('-').reverse().join('/'))}</p>
  ${abiertos.length ? `<h4>${t('En marcha')}</h4><p>${esc(abiertos[0].texto)}</p>` : ''}
  <h4>${t('Qué parte de los países tiene cada dato')}</h4>${tabla}
  <p class="sub">${t('Porcentaje de los países que existían a 1 de julio de ese año (sin colonias). Parlamento: alguna elección en los diez años anteriores.')}</p>
  <h4>${t('Capa de facto (zonas y frentes)')}</h4><p>${p.facto.length ? t('Años dibujados: {0}', p.facto.join(', ')) : t('Aún no hay ningún año dibujado: se hace uno cada viernes, de 2025 hacia atrás.')}</p>
  ${abiertos.length > 1 ? `<h4>${t('Pendiente')}</h4>${lista(abiertos.slice(1))}` : ''}
  ${permiso.length ? `<h4>${t('Espera tu permiso')}</h4>${lista(permiso)}` : ''}
  ${hechos.length ? `<details><summary>${t('Hecho ({0})', hechos.length)}</summary>${lista(hechos)}</details>` : ''}
  ${avisos.length ? `<h4>${t('Avisos de la auditoría')}</h4><p class="sub">${t('Casos que revisar con la fuente; muchos no son errores (interinos, gobiernos rivales, juntas).')}</p><ul>${avisos.map(([k, n]) => `<li>${esc(t(k))}: <b>${n}</b></li>`).join('')}</ul>` : ''}`
}

export const ETIQUETAS = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "es,ca,en,mul". }'
export async function sparql(query, intento = 1) {
  const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/sparql-results+json', 'user-agent': 'map-data-script/0.1' }, body: new URLSearchParams({ query }) })
  if ((r.status >= 500 || r.status === 429) && intento < 5) { await new Promise(s => setTimeout(s, intento * 15000)); return sparql(query, intento + 1) }
  if (!r.ok) throw new Error('Wikidata ' + r.status)
  // A veces Wikidata corta la respuesta a medias: se reintenta
  try { return (await r.json()).results.bindings } catch (e) { if (intento < 5) { await new Promise(s => setTimeout(s, intento * 15000)); return sparql(query, intento + 1) } throw e }
}

// Català: article dels països que el porten i apostrofació (part de la Xina, del Regne Unit, d'Ucraïna)
const ART = { la: ['Xina', 'Índia', 'Argentina', 'Gran Bretanya', 'Guaiana', 'Guaiana Francesa', 'Guinea Equatorial', 'Polinèsia Francesa', 'Nova Caledònia', 'República Democràtica del Congo', 'República del Congo', 'República Centreafricana', 'República Dominicana', 'República Txeca', 'Antàrtida', 'Martinica', 'Reunió'],
  el: ['Regne Unit', 'Marroc', 'Japó', 'Brasil', 'Pakistan', 'Iemen', 'Sudan', 'Sudan del Sud', 'Txad', 'Níger', 'Perú', 'Canadà', 'Senegal', 'Camerun', 'Uruguai', 'Paraguai', 'Equador', 'Salvador', 'Afganistan', 'Iraq', 'Iran', 'Kazakhstan', 'Vietnam', 'Líban', 'Nepal', 'Congo', 'Gabon', 'Kurdistan', 'Sàhara Occidental', 'Caixmir', 'Tibet', 'Kirguizistan', 'Tadjikistan', 'Turkmenistan', 'Uzbekistan', 'Bhutan', 'Mali', 'Benín', 'Togo', 'Burundi', 'Vaticà', 'Golan'],
  els: ['Estats Units', 'Països Baixos', 'Emirats Àrabs Units', 'Emirats Àrabs', 'Alts del Golan'],
  les: ['Filipines', 'Maldives', 'Seychelles', 'Comores', 'Bahames', 'Illes Malvines', 'Malvines'] }
const AMB = Object.entries(ART).flatMap(([a, ns]) => ns.map(n => [n, a])).sort((x, y) => y[0].length - x[0].length)
const RE_ART = new RegExp(`\\b(de|a|per) (${AMB.map(([n]) => n.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}])`, 'gu')
const ARTICLE = Object.fromEntries(AMB)
export function articles(s) {
  s = s.replace(RE_ART, (_, p, n) => {
    const a = ARTICLE[n], vocal = /^([aeoàèéòóíú]|[iu](?![aeiou])|h(?![iu][aeiou]))/i.test(n)
    if (a === 'el') return vocal ? `${p} l’${n}` : (p === 'de' ? 'del' : p === 'a' ? 'al' : 'pel') + ' ' + n
    if (a === 'els') return (p === 'de' ? 'dels' : p === 'a' ? 'als' : 'pels') + ' ' + n
    return `${p} ${a === 'la' && vocal ? 'l’' : a + ' '}${n}`
  })
  // de + vocal o hac → d' (no davant de i/u semiconsonants: de Iowa, de Uagadugu)
  return s.replace(/\bde ([aeoàèéòóAEOÀÈÉÒÓ]|[hH](?![iu][aeiou])|[iuIUíúÍÚ](?![aeiouàèéòó]))/g, 'd’$1')
}

/** Une adresse telle qu'on l'écrit sur papier, où elle doit se lire et se taper : sans
 *  protocole, sans « www. » ni barre finale. https://www.facebook.com/meteo/ →
 *  facebook.com/meteo. Ce qui n'est pas une adresse revient tel quel. */
export function shortUrl(url: string): string {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return url
  }
  const rest = (parsed.pathname + parsed.search).replace(/\/+$/, '')
  let readable = rest
  try {
    readable = decodeURI(rest) // /m%C3%A9t%C3%A9o → /météo
  } catch {
    // une séquence mal encodée : l'adresse telle qu'elle est
  }
  return parsed.host.replace(/^www\./, '') + readable
}

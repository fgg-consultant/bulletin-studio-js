/** Les styles d'une couche WMS : ceux que déclarent les capabilities, chacun avec l'image
 *  de sa légende, et celui que demande le gabarit GetMap d'un bloc.
 *
 *  Le style choisi vit dans le paramètre STYLES du gabarit que le bloc garde déjà
 *  (`tiles`) : vide, le service sert son style par défaut, celui des documents faits
 *  avant ce choix. La carte, l'animation, la page publiée le suivent sans rien de plus. */

export interface WmsStyle {
  name: string
  /** son titre dans les capabilities, sinon son nom */
  title: string
  /** l'image de sa légende : le LegendURL du service, sinon un GetLegendGraphic */
  legendUrl: string
}

const XLINK = 'http://www.w3.org/1999/xlink'
const kids = (el: Element, name: string) => [...el.children].filter((c) => c.localName === name)
const text = (el: Element, name: string) => kids(el, name)[0]?.textContent?.trim() ?? ''

/** Les styles de la couche `layer` (un <Layer> des capabilities), le premier étant celui
 *  que le service sert par défaut. Ceux de ses couches parentes s'y ajoutent (WMS 1.3.0,
 *  table 7) ; un nom n'y est qu'une fois (EFAS déclare deux « default », GloFAS le
 *  répète sur la couche parente). */
export function readStyles(layer: Element, layerName: string, capabilitiesUrl: string): WmsStyle[] {
  const styles = new Map<string, WmsStyle>()
  for (let el: Element | null = layer; el?.localName === 'Layer'; el = el.parentElement) {
    for (const style of kids(el, 'Style')) {
      const name = text(style, 'Name')
      if (!name || styles.has(name)) continue
      const link = kids(style, 'LegendURL').flatMap((l) => kids(l, 'OnlineResource'))[0]
      const href = link?.getAttributeNS(XLINK, 'href') || link?.getAttribute('xlink:href')
      styles.set(name, {
        name,
        title: text(style, 'Title') || name,
        legendUrl: href || legendGraphicUrl(capabilitiesUrl, layerName, name),
      })
    }
  }
  return [...styles.values()]
}

/** Le GetLegendGraphic d'un style dont le service ne déclare pas la légende, sur l'url
 *  de ses capabilities : ses paramètres à lui restent (le `token` d'ECMWF). */
export function legendGraphicUrl(capabilitiesUrl: string, layer: string, style: string): string {
  const url = new URL(capabilitiesUrl)
  for (const key of [...url.searchParams.keys()])
    if (['service', 'version', 'request'].includes(key.toLowerCase())) url.searchParams.delete(key)
  const params = {
    SERVICE: 'WMS',
    VERSION: '1.3.0',
    REQUEST: 'GetLegendGraphic',
    LAYER: layer,
    STYLE: style,
    FORMAT: 'image/png',
    SLD_VERSION: '1.1.0',
  }
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url.toString()
}

const STYLES = /([?&])(styles)=([^&]*)/i

/** Le style que demande un gabarit GetMap ; '' : celui du service par défaut. */
export function styleOf(template: string): string {
  const m = STYLES.exec(template)
  return m ? decodeURIComponent(m[3].replace(/\+/g, ' ')) : ''
}

/** Le gabarit qui demande `style` ('' : celui par défaut). Le reste, {bbox-epsg-3857}
 *  et {time} compris, n'est pas touché. */
export function withStyle(template: string, style: string): string {
  const value = encodeURIComponent(style)
  if (STYLES.test(template)) return template.replace(STYLES, (_, sep, key) => `${sep}${key}=${value}`)
  return `${template}${template.includes('?') ? '&' : '?'}STYLES=${value}`
}

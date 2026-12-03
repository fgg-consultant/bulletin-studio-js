/** Le rendu d'une carte, partagé par l'éditeur et la page publiée.
 *
 *  Une seule implémentation : si le bloc Vue dessinait sa carte d'un côté et
 *  l'embed de l'autre, les deux dériveraient. maplibre n'est pas empaqueté — climweb
 *  en sert un en global (v4.1.1), celui de ses propres dashboards, chargé aussi bien
 *  par la page d'admin que par la page publique. */
import { basemapOf, basemapStyle } from './basemaps'
import { esc } from './esc'

declare const maplibregl: any

export interface LegendItem {
  name?: string
  color: string
}

export interface Legend {
  type?: string
  units?: string
  items?: LegendItem[]
  /** une couche WMS : l'image de légende que publie le service (type 'image') */
  url?: string
}

export interface MapSpec {
  /** chemin des tuiles raster, avec {z}/{x}/{y} ; ou, pour une couche WMS, le gabarit
   *  GetMap complet du service, avec {bbox-epsg-3857} et {time} */
  tiles: string
  /** date figée : un bulletin archivé ne doit pas se mettre à jour tout seul */
  time: string | null
  /** [ouest, sud, est, nord] */
  bounds: number[] | null
  /** frontières administratives du site — décor, pas contenu : injecté au rendu */
  boundaryTiles?: string | null
  /** l'id du fond (basemaps.ts) ; sans lui, ou inconnu, le défaut */
  basemap?: string | null
  /** une animation : les dates de ses images, une couche chacune, dont une seule se voit
   *  à la fois (MountedMap.showFrame) ; `time` est alors ignoré */
  frames?: string[]
}

/** Un fond uni, quand celui choisi ne se charge pas (le site hors d'internet, le service
 *  en panne) : la couche, qui est le contenu, s'affiche quand même. */
const PLAIN = {
  version: 8,
  sources: {},
  layers: [{ id: 'bs-plain', type: 'background', paint: { 'background-color': '#e2e8f0' } }],
}

export const MAP_HEIGHTS = { sm: '220px', md: '340px', lg: '480px' }

/** maplibre refuse les urls relatives dans ses sources ("Failed to parse URL").
 *  Le document, lui, ne stocke que des chemins — ils deviennent absolus ici, contre
 *  l'origine courante, ce qui garde les bulletins portables d'un domaine à l'autre. */
const absolute = (path: string) => (/^https?:/i.test(path) ? path : location.origin + path)

/** La date en paramètre : geomanager la lit dans `?time=` pour ses rasters, un WMS là
 *  où son gabarit a `{time}` (vide : le service sert sa date par défaut). maplibre
 *  remplit lui-même {bbox-epsg-3857}. */
export const tileUrl = (spec: MapSpec) =>
  absolute(
    spec.tiles.includes('{time}')
      ? spec.tiles.replace('{time}', encodeURIComponent(spec.time ?? ''))
      : spec.time
        ? `${spec.tiles}?time=${encodeURIComponent(spec.time)}`
        : spec.tiles,
  )

/** la couche de données, ou celles d'une animation (`bs-layer-0`…) */
const DATA = 'bs-layer'
const isData = (sourceId?: string) => !!sourceId?.startsWith(DATA)

/** Les couches de données : une par image d'une animation, sinon une seule. Celles d'une
 *  animation se chargent toutes d'emblée — une couche transparente charge ses tuiles
 *  comme une autre —, et passer d'une image à la suivante n'attend plus rien. */
const dataLayers = (spec: MapSpec) =>
  spec.frames?.length
    ? spec.frames.map((time, i) => ({ id: `${DATA}-${i}`, url: tileUrl({ ...spec, time }) }))
    : [{ id: DATA, url: tileUrl(spec) }]

export interface MountedMap {
  destroy: () => void
  /** cadrage courant [ouest, sud, est, nord], pour le figer dans le document */
  bounds: () => number[] | null
  /** Redessinée à sa taille du moment, tuiles comprises : avant de la capturer. Un
   *  canvas redimensionné est vidé, et l'observateur de taille ne le redessine qu'à la
   *  frame suivante. */
  redraw: () => Promise<void>
  /** une animation : montre son image `i` seule ; tenue une fois dessinée, tuiles de
   *  toutes les images chargées. Sans effet sur une carte d'une seule date. */
  showFrame: (i: number) => Promise<void>
}

/** les cartes montées, par conteneur : la capture d'un flash attend les siennes */
export const mountedMaps = new Map<HTMLElement, MountedMap>()

export interface MountOptions {
  /** sa définition, plus fine que l'écran quand elle sera capturée en image (un flash
   *  est exporté à deux fois sa taille) */
  pixelRatio?: number
  /** la marge autour du cadrage figé, 20 px par défaut ; 0 pour retrouver exactement
   *  la vue enregistrée */
  padding?: number
  /** à chaque déplacement fait par l'auteur (pas ceux du code) : le nouveau cadrage */
  onMove?: (bounds: number[]) => void
  /** la couche de données : ses tuiles se chargent, sont là, ou le service en a refusé
   *  (une erreur, ou une réponse qui n'est pas une image) */
  onStatus?: (status: 'loading' | 'ready' | 'error') => void
}

/** Monte une carte dans `el`. */
export function mountMap(el: HTMLElement, spec: MapSpec, opts: MountOptions = {}): MountedMap {
  if (typeof maplibregl === 'undefined') {
    el.classList.add('bs-map-missing')
    return { destroy: () => {}, bounds: () => null, redraw: () => Promise.resolve(), showFrame: () => Promise.resolve() }
  }

  const frame = spec.bounds?.length === 4 ? spec.bounds : null
  const map = new maplibregl.Map({
    container: el,
    style: basemapStyle(basemapOf(spec.basemap)),
    ...(frame
      ? {
          bounds: [
            [frame[0], frame[1]],
            [frame[2], frame[3]],
          ],
          fitBoundsOptions: { padding: opts.padding ?? 20 },
        }
      : { center: [0, 0], zoom: 1 }),
    // sans ce drapeau le canvas WebGL est vidé après chaque frame, et l'impression
    // du bulletin sort des cartes blanches
    preserveDrawingBuffer: true,
    ...(opts.pixelRatio ? { pixelRatio: opts.pixelRatio } : {}),
  })
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

  const data = dataLayers(spec)
  /** l'image d'une animation qui se voit */
  let shown = 0
  // une image d'animation remplace la précédente d'un coup, sans fondu
  const paint = (i: number) => (spec.frames ? { 'raster-opacity': i === shown ? 1 : 0, 'raster-fade-duration': 0 } : {})

  // à chaque style chargé, le premier comme celui de secours : la couche et les
  // frontières par-dessus le fond, mais sous ses noms de lieux (un style vectoriel en a),
  // qui restent lisibles sur la couche
  map.on('style.load', () => {
    const labels = map.getStyle().layers.filter((l: { type: string }) => l.type === 'symbol')
    data.forEach(({ id, url }, i) => {
      map.addSource(id, { type: 'raster', tiles: [url], tileSize: 256 })
      map.addLayer({ id, type: 'raster', source: id, paint: paint(i) })
    })

    if (spec.boundaryTiles) {
      map.addSource('bs-boundary', { type: 'vector', tiles: [absolute(spec.boundaryTiles)] })
      // deux traits superposés, comme les cartes de dashboard : un liseré clair sur
      // un trait sombre, lisible quel que soit le fond
      ;[
        { id: 'bs-boundary-halo', color: '#ffffff', width: 3, offset: 0 },
        { id: 'bs-boundary-line', color: '#1e293b', width: 1.2, offset: 0 },
      ].forEach(({ id, color, width, offset }) =>
        map.addLayer({
          id,
          type: 'line',
          source: 'bs-boundary',
          'source-layer': 'default',
          filter: ['==', 'level', 0],
          paint: { 'line-color': color, 'line-width': width, 'line-offset': offset },
        }),
      )
    }

    labels.forEach((l: { id: string }) => map.moveLayer(l.id))
  })

  // le style du fond n'a pas pu être lu : le fond uni (une erreur sans source, avant
  // que le style soit là ; celles des tuiles, elles, en ont une)
  let plain = false
  map.on('error', (e: { sourceId?: string }) => {
    if (plain || e.sourceId || map.isStyleLoaded()) return
    plain = true
    map.setStyle(PLAIN)
  })

  const bounds = () => {
    const b = map.getBounds()
    return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]
  }
  // `originalEvent` : un geste de l'auteur, ou un bouton de zoom ; jamais le cadrage
  // initial, qui sinon se réenregistrerait élargi de sa marge à chaque ouverture
  const onMove = opts.onMove
  if (onMove) map.on('moveend', (e: { originalEvent?: unknown }) => e.originalEvent && onMove(bounds()))

  // maplibre ne signale pas une tuile en 404 (il la tient pour absente)
  const onStatus = opts.onStatus
  if (onStatus) {
    let failed = false
    map.on('sourcedataloading', (e: { sourceId?: string }) => {
      if (!isData(e.sourceId)) return
      failed = false
      onStatus('loading')
    })
    map.on('error', (e: { sourceId?: string }) => {
      if (isData(e.sourceId)) failed = true
    })
    map.on('idle', () => onStatus(failed ? 'error' : 'ready'))
  }

  // l'aperçu change de largeur (desktop / pdf / mobile) et la page publique aussi
  const observer = new ResizeObserver(() => map.resize())
  observer.observe(el)

  const mounted: MountedMap = {
    destroy: () => {
      observer.disconnect()
      map.remove()
      if (mountedMaps.get(el) === mounted) mountedMaps.delete(el)
    },
    bounds,
    // `idle` suit le premier rendu où plus rien n'est à charger ni à animer : forcer un
    // rendu le fait venir même d'une carte déjà au repos
    redraw: () =>
      new Promise((done) => {
        map.once('idle', () => done())
        map.resize()
        map.triggerRepaint()
      }),
    showFrame: (i) => {
      if (!spec.frames) return Promise.resolve()
      shown = i
      // avant le style chargé, `style.load` posera l'opacité de `shown`
      data.forEach(({ id }, k) => map.getLayer(id) && map.setPaintProperty(id, 'raster-opacity', k === i ? 1 : 0))
      return new Promise((done) => {
        map.once('idle', () => done())
        map.triggerRepaint()
      })
    },
  }
  mountedMaps.set(el, mounted)
  return mounted
}

/** La légende, en HTML statique : elle voyage dans le document publié, donc elle
 *  s'imprime et reste celle du jour de la rédaction même si le style de la couche
 *  change plus tard. */
export function legendHtml(legend: Legend | null | undefined): string {
  // celle d'un service WMS est une image, posée sur la carte (content.css) : sous elle,
  // ses 170 px de haut prendraient la place de la carte d'un flash
  if (legend?.type === 'image' && legend.url)
    return `<div class="bs-legend bs-legend-image"><img src="${esc(legend.url)}" alt=""></div>`

  const items = legend?.items?.filter((i) => i?.color) ?? []
  if (!items.length) return ''

  const units = legend?.units ? `<span class="bs-legend-units">${esc(legend.units)}</span>` : ''

  // une échelle continue se lit comme une barre, des catégories comme des pastilles
  // geomanager décline chaque type en horizontal et vertical (choropleth_vertical…)
  const type = legend?.type ?? ''
  if (type.startsWith('gradient') || type.startsWith('choropleth')) {
    const bar = items
      .map((i) => `<span class="bs-legend-step" style="background:${esc(i.color)}"></span>`)
      .join('')
    const labels = items
      .map((i) => `<span class="bs-legend-label">${esc(i.name ?? '')}</span>`)
      .join('')
    return `<div class="bs-legend bs-legend-scale"><div class="bs-legend-bar">${bar}</div><div class="bs-legend-labels">${labels}</div>${units}</div>`
  }

  const pills = items
    .map(
      (i) =>
        `<span class="bs-legend-item"><i style="background:${esc(i.color)}"></i>${esc(i.name ?? '')}</span>`,
    )
    .join('')
  return `<div class="bs-legend">${pills}${units}</div>`
}

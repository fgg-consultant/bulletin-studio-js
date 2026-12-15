/** Client du store climweb. La page django hôte fournit les urls et le jeton CSRF
 *  par attributs data sur le point de montage. */
import type { FlashIdentity } from './identity'
import type { Block, Cadence, FlashShare, ForecastDay, Kind } from './types'

const mount = document.getElementById('bulletin-studio-app')

const API = mount?.dataset.apiUrl ?? ''
const PRODUCT_PAGES = mount?.dataset.productPagesUrl ?? ''
const IMAGES = mount?.dataset.imagesUrl ?? ''
const MAP_CONFIG = mount?.dataset.mapConfigUrl ?? ''
// seulement sur un climweb météorologique (forecastmanager installé)
const FORECAST = mount?.dataset.forecastUrl ?? ''
const FORECAST_CITIES = mount?.dataset.forecastCitiesUrl ?? ''
const SETTINGS = mount?.dataset.settingsUrl ?? ''

/** le fuseau du site : celui du brouillon quotidien, pas forcément celui du navigateur */
export const siteTimeZone = mount?.dataset.timeZone ?? ''
/** un compte de l'organisation, tel que le pied de page de climweb le liste */
export interface SocialAccount {
  name: string
  url: string
  /** une icône du sprite de l'admin Wagtail ; null si le compte n'en a pas d'existante */
  icon: string | null
}

/** un attribut JSON du point de montage ; null s'il manque ou ne se lit pas */
function parsed(json: string | undefined): unknown {
  try {
    return JSON.parse(json || 'null')
  } catch {
    return null
  }
}

function socialAccounts(json: string | undefined): SocialAccount[] {
  const accounts = parsed(json)
  return Array.isArray(accounts) ? (accounts as SocialAccount[]) : []
}

/** les réglages du studio tels que le serveur les garde, à l'ouverture : settings.ts
 *  les complète */
export const storedSettings: unknown = parsed(mount?.dataset.settings)
/** cet utilisateur peut-il les changer (superutilisateur, ou un groupe qui en a le droit) */
export const canChangeSettings = mount?.dataset.canChangeSettings !== undefined

/** l'identité de l'organisation (réglages climweb > Organisation) : en tête du bulletin
 *  imprimé, logo, drapeau, et le texte que la barre de climweb met à côté ; à sa fin,
 *  ses comptes sur les réseaux */
export const letterhead = {
  logo: mount?.dataset.letterheadLogo ?? '',
  /** un logo clair, pour un fond sombre : celui du pied de page de climweb */
  logoLight: mount?.dataset.letterheadLogoLight ?? '',
  flag: mount?.dataset.letterheadFlag ?? '',
  text: mount?.dataset.letterheadText ?? '',
  social: socialAccounts(mount?.dataset.letterheadSocial),
}
const CSRF = mount?.dataset.csrfToken ?? ''

export interface Service {
  name: string
  /** une icône de l'admin Wagtail (`#icon-<icon>` dans son sprite) ; null quand le
   *  service n'en a pas, ou un nom qui n'en désigne aucune */
  icon: string | null
  /** l'ordre des services du site, celui de ses menus ; null s'il n'est pas réglé */
  order: number | null
}

export interface BulletinMeta {
  id: number
  title: string
  kind: Kind
  isTemplate: boolean
  /** le premier jour de la période du numéro (« Effective from » de climweb), ISO */
  date: string | null
  /** son dernier jour (« Effective until ») ; null pour un numéro d'un jour */
  validUntil: string | null
  /** d'un modèle : la période de ses numéros ; d'un numéro : celle de son modèle */
  cadence: Cadence
  /** un modèle seulement : le premier jour de chaque période à cette heure (HH:MM,
   *  heure du site), un brouillon de numéro est préparé ; null : jamais */
  draftAt: string | null
  /** un modèle seulement : le nom de sa couverture (covers.ts), le dessin que l'accueil
   *  montre pour en partir ; vide : celle de son genre et de sa cadence */
  cover: string
  /** un modèle seulement : une image de la bibliothèque à la place du dessin, ou null */
  coverImage: CoverImage | null
  /** pk de la ProductPage hôte : les parutions d'un modèle la partagent */
  parent: number
  parentTitle: string
  /** l'image du produit (son image d'introduction, sa vignette dans le menu de
   *  climweb), une rendition carrée ; null s'il n'en a pas */
  productImage: string | null
  /** le secteur du produit : son service principal, une « Service area » de climweb */
  service: Service | null
  blockCount: number
  /** sa création (sa première révision : wagtail ne garde pas de date de création), ms */
  createdAt: number | null
  updatedAt: number | null
  live: boolean
  hasUnpublishedChanges: boolean
  /** url publique, seulement une fois publié */
  url: string | null
  /** un numéro : le modèle dont il est issu. null pour un modèle, pour une publication
   *  faite sans modèle, et pour le numéro d'un modèle supprimé depuis */
  template: { id: number; title: string } | null
  /** la dernière publication, ms */
  publishedAt: number | null
  /** un numéro préparé par le brouillon automatique : quand, ms ; null s'il a été fait
   *  à la main */
  preparedAt: number | null
  /** un modèle : le nombre de numéros qui en sont issus */
  issueCount: number
  /** un modèle dont les brouillons sont automatiques : le prochain, à l'heure du site
   *  (`at`, YYYY-MM-DDTHH:MM), et la période qu'il couvrira */
  nextDraft: { at: string; start: string; end: string } | null
}

/** le document tel que le studio le range : les blocs, et pour un flash le texte du
 *  post et l'image de sa dernière publication */
export interface StoredDoc {
  blocks?: Block[]
  caption?: string
  share?: FlashShare | null
  /** un flash : son logo, son drapeau, et où ils se posent */
  identity?: Partial<FlashIdentity>
  /** l'heure de prévision, son nom, et ce qu'un numéro en a figé (forecast.ts le lit) */
  forecast?: unknown
}

export interface BulletinFull extends BulletinMeta {
  doc: StoredDoc
}

/** une photo sur laquelle l'en-tête peut se poser : la bannière de la page du service
 *  (la rubrique Services de climweb), l'image du produit ; assez grande pour le
 *  traverser */
export interface HeaderBackground {
  source: 'service' | 'product'
  /** le nom du service, ou le titre du produit */
  name: string
  /** l'image de la bibliothèque wagtail, et son rendu */
  id: number
  src: string
}

/** une page telle que l'éditeur l'ouvre : avec ce qu'il propose */
export interface BulletinOpened extends BulletinFull {
  backgrounds: HeaderBackground[]
}

export interface ProductPage {
  id: number
  title: string
}

async function fail(res: Response): Promise<never> {
  const detail = await res.json().catch(() => null)
  throw new Error(detail?.error ?? `${res.status} ${res.statusText}`)
}

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': CSRF, ...init.headers },
  })
  if (!res.ok) await fail(res)
  return res.status === 204 ? (undefined as T) : res.json()
}

/** l'image d'un modèle à la place de son dessin : sa vignette, à la taille des dessins */
export interface CoverImage {
  id: number
  url: string
}

export interface BulletinPayload {
  title: string
  doc: StoredDoc & { blocks: Block[] }
  html: string
  isTemplate: boolean
  /** un modèle seulement ; absents, le serveur n'y touche pas */
  cadence?: Cadence
  draftAt?: string | null
  cover?: string
  /** l'id de l'image de la couverture ; null : le dessin */
  coverImage?: number | null
  /** l'image que montre un lien partagé (l'og:image de climweb), de la bibliothèque */
  shareImage?: number | null
  /** une publication sans modèle seulement : son jour (« Effective from »). Celle d'un
   *  numéro suit la cadence de son modèle, le serveur la fixe */
  date?: string | null
  /** à la création uniquement : ensuite fixés */
  parent?: number
  kind?: Kind
}

export const listProductPages = () => call<ProductPage[]>(PRODUCT_PAGES)

/** enregistre les réglages du studio ; rend ceux que le serveur garde désormais */
export const saveSettings = (values: unknown) =>
  call<unknown>(SETTINGS, { method: 'PUT', body: JSON.stringify(values) })

export const list = () => call<BulletinMeta[]>(API)

export const read = (id: number) => call<BulletinOpened>(`${API}${id}/`)

export const create = (payload: BulletinPayload) =>
  call<BulletinFull>(API, { method: 'POST', body: JSON.stringify(payload) })

export const update = (id: number, payload: BulletinPayload) =>
  call<BulletinFull>(`${API}${id}/`, { method: 'PUT', body: JSON.stringify(payload) })

/** un nouveau numéro du modèle, préparé par le serveur : celui de la période qui
 *  contient `date` (aujourd'hui pour le site, par défaut), ses cartes de prévision
 *  figées */
export const createIssue = (templateId: number, date?: string) =>
  call<BulletinFull>(`${API}${templateId}/issues/`, {
    method: 'POST',
    body: JSON.stringify(date ? { date } : {}),
  })

export const publish = (id: number) =>
  call<BulletinMeta>(`${API}${id}/publish/`, { method: 'POST' })

export const remove = (id: number) => call<void>(`${API}${id}/`, { method: 'DELETE' })

/** Une image de la bibliothèque climweb. `url` est une rendition, pas l'original :
 *  une photo de 4000 px n'a rien à faire dans une page publiée. */
export interface StoredImage {
  id: number
  title: string
  url: string
  width: number
  height: number
  thumb: string
  alt: string
}

export const listImages = (q = '') =>
  call<StoredImage[]>(IMAGES + (q ? `?q=${encodeURIComponent(q)}` : ''))

/** `flash` : la capture d'un flash, rangée à part de la bibliothèque (hors du choix
 *  d'images, comme les cartes de prévision) */
export async function uploadImage(file: File, purpose?: 'flash'): Promise<StoredImage> {
  const body = new FormData()
  body.append('title', file.name.replace(/\.[^.]+$/, ''))
  body.append('file', file)
  if (purpose) body.append('purpose', purpose)
  // pas de Content-Type ici : le navigateur doit poser lui-même la frontière multipart
  const res = await fetch(IMAGES, { method: 'POST', body, headers: { 'X-CSRFToken': CSRF } })
  if (!res.ok) await fail(res)
  return res.json()
}

/** Ce dont une carte a besoin et qui ne vient pas du bulletin : où geomanager sert
 *  son catalogue, les frontières administratives du site, le cadrage par défaut. */
export interface MapConfig {
  datasetsUrl: string | null
  boundaryTilesUrl: string | null
  bounds: number[] | null
  /** les catégories du catalogue (Précipitations, Satellite…), dans l'ordre du site */
  categories?: LayerCategory[]
}

export interface LayerCategory {
  id: number
  title: string
  /** un nom d'icône wagtail, `satellite-dish` pour celle du Data Helper */
  icon: string | null
}

export const mapConfig = () => call<MapConfig>(MAP_CONFIG)

const foldText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

/** La catégorie des images satellite : les identifiants changent d'un site à l'autre,
 *  son icône (celle du Data Helper) et son nom (« Satellite » en toutes langues ou
 *  presque) non. */
export const satelliteCategory = (categories: LayerCategory[] = []) =>
  categories.find((c) => c.icon?.includes('satellite')) ??
  categories.find((c) => /sat[eé]l/.test(foldText(c.title))) ??
  null

export interface GeoLayer {
  id: string
  name: string
  dataset: string
  /** la catégorie de son jeu de données (MapConfig.categories) */
  category: number | null
  legendConfig?: { type?: string; items?: unknown[] } | null
  /** couche raster de geomanager : son TileJSON donne ses tuiles et ses dates */
  tileJsonUrl?: string
  /** couche WMS (toutes celles du Data Helper) : le gabarit GetMap de geomanager,
   *  `{bbox-epsg-3857}` et `{time}` compris, et de quoi lire ses dates (wms.ts) */
  wms?: { tiles: string; capabilities: string; layer: string }
}

interface RawLayer {
  id: string
  name: string
  layerType?: string
  tileJsonUrl?: string
  layerConfig?: { source?: { tiles?: string[] } }
  getCapabilitiesUrl?: string
  layerName?: string
  legendConfig?: GeoLayer['legendConfig']
}

/** geomanager rend ses urls absolues à partir du Site wagtail, dont l'hôte et le
 *  port sont souvent faux en dev. Tout vit sur la même origine : on ne garde que
 *  le chemin. */
export const samePath = (url: string) =>
  // URL() échappe les accolades ; les gabarits {z}/{x}/{y} doivent rester lisibles
  new URL(url, location.origin).pathname.replace(/%7B/gi, '{').replace(/%7D/gi, '}')

/** Les couches du catalogue geomanager qu'une carte sait dessiner, à plat : raster
 *  (tuiles de geomanager) et WMS (tuiles du service lui-même, url absolue : elles ne
 *  sont pas sur le site). Ni vecteur ni frontières. Le catalogue pèse près d'un Mo :
 *  lu une fois par session. */
let layersOnce: Promise<GeoLayer[]> | null = null
export function listLayers(datasetsUrl: string): Promise<GeoLayer[]> {
  layersOnce ??= call<{ name?: string; category?: number | null; layers?: RawLayer[] }[]>(datasetsUrl).then((datasets) =>
    datasets.flatMap((d) =>
      (d.layers ?? []).flatMap((l): GeoLayer[] => {
        const base = {
          id: l.id, name: l.name, dataset: d.name ?? '', category: d.category ?? null, legendConfig: l.legendConfig,
        }
        if (l.tileJsonUrl) return [{ ...base, tileJsonUrl: samePath(l.tileJsonUrl) }]
        const tiles = l.layerConfig?.source?.tiles?.[0]
        if (l.layerType === 'wms' && tiles && l.getCapabilitiesUrl && l.layerName)
          return [{ ...base, wms: { tiles, capabilities: l.getCapabilitiesUrl, layer: l.layerName } }]
        return []
      }),
    ),
  )
  layersOnce.catch(() => (layersOnce = null))
  return layersOnce
}

export interface TileJson {
  tiles: string[]
  timestamps?: string[]
}

export const tileJson = (url: string) => call<TileJson>(url)

/** sans forecastmanager, ni le bloc prévision ni le bloc villes n'existent */
export const hasForecast = Boolean(FORECAST)

/** une condition météo du site, telle que forecastmanager la définit */
export interface WeatherCondition {
  symbol: string
  label: string
  icon: string
}

export interface ForecastOptions {
  /** aujourd'hui pour le site, pas pour le navigateur */
  today: string
  /** les heures de forecastmanager, parmi lesquelles un modèle choisit la sienne */
  periods: { time: string; label: string }[]
  /** celles avec lesquelles un prévisionniste corrige la condition d'une ville */
  conditions: WeatherCondition[]
}

export const forecastOptions = () => call<ForecastOptions>(FORECAST)

/** ce que le serveur dessine : les lignes telles que le studio les montre */
export interface ForecastDrawing {
  date: string
  /** le nom de l'heure, en haut à droite de la carte */
  label: string
  rows: ForecastDay['rows']
  preset: string
}

/** L'aperçu d'un modèle : une data url, gardée nulle part. */
export const previewForecast = (d: ForecastDrawing) =>
  call<{ url: string }>(FORECAST, { method: 'POST', body: JSON.stringify(d) })

/** La carte d'un numéro, versée dans la bibliothèque : l'image qu'il fige. */
export const drawForecast = (d: ForecastDrawing) =>
  call<StoredImage>(FORECAST, { method: 'POST', body: JSON.stringify({ ...d, promote: true }) })

export interface CityForecasts {
  /** toutes les villes du site, pour le choix du bloc, par nom */
  cities: { slug: string; name: string }[]
  /** la prévision publiée de l'heure la plus proche de celle demandée, ville par ville :
   *  ce qu'un numéro fige ; null tant que rien n'est publié ce jour-là */
  table: ForecastDay | null
}

export const cityForecasts = (date: string, period: string) =>
  call<CityForecasts>(
    `${FORECAST_CITIES}?date=${encodeURIComponent(date)}&period=${encodeURIComponent(period)}`,
  )

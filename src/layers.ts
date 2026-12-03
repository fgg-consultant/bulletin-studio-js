/** Les couches du catalogue geomanager, telles que les blocs carte et animation les
 *  dessinent : leurs tuiles, leurs dates, leur légende.
 *
 *  Le catalogue et la config carte sont les mêmes pour tout le document : une requête
 *  chacun, partagée par tous les blocs. Les dates d'une couche, elles, ne sont pas
 *  gardées : elles changent, un bloc les redemande quand l'auteur veut en choisir. */
import * as api from './api'
import { t } from './i18n'
import type { Legend } from './map'
import * as wms from './wms'

let configOnce: Promise<api.MapConfig> | null = null
/** où geomanager sert son catalogue, les frontières du site, le cadrage par défaut */
export function mapConfig(): Promise<api.MapConfig> {
  configOnce ??= api.mapConfig()
  configOnce.catch(() => (configOnce = null))
  return configOnce
}

/** les couches qu'une carte sait dessiner ; aucune sans geomanager */
export async function catalogLayers(): Promise<api.GeoLayer[]> {
  const { datasetsUrl } = await mapConfig()
  return datasetsUrl ? api.listLayers(datasetsUrl) : []
}

export const findLayer = async (id: string) => (await catalogLayers()).find((l) => l.id === id) ?? null

export interface LayerData {
  /** chemin des tuiles de geomanager, ou gabarit GetMap du service */
  tiles: string
  /** triées, de la plus ancienne à la plus récente */
  times: string[]
  /** celle à prendre par défaut : la plus récente qui ne soit pas dans le futur */
  current: string | null
  /** une couche WMS : l'image de légende du service */
  legendUrl: string | null
}

/** Les tuiles d'une couche, ses dates et celle à prendre par défaut. */
export async function layerData(layer: api.GeoLayer): Promise<LayerData> {
  if (layer.wms) {
    const info = await wms.layerInfo(layer.wms.capabilities, layer.wms.layer)
    if (!info) throw new Error(t('map.wmsMissing', { layer: layer.wms.layer }))
    // le service lui-même : une url absolue, il n'est pas sur le site
    return { ...info, tiles: layer.wms.tiles }
  }
  const json = await api.tileJson(layer.tileJsonUrl!)
  const times = [...(json.timestamps ?? [])].sort()
  return {
    // chemin seul : une url absolue figerait le domaine du jour dans un document archivé
    tiles: api.samePath(json.tiles[0]),
    times,
    // la plus récente ; geomanager les sert du plus récent au plus ancien
    current: times.at(-1) ?? null,
    legendUrl: null,
  }
}

/** une légende en couleurs si geomanager en a une, sinon l'image du service */
export function legendOf(layer: api.GeoLayer, data: LayerData): Legend | null {
  if (layer.legendConfig?.items?.length) return layer.legendConfig as Legend
  return data.legendUrl ? { type: 'image', url: data.legendUrl } : null
}

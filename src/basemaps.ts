/** Les fonds d'une carte de données : ceux du sélecteur de la carte d'accueil de
 *  climweb, mêmes ids et mêmes sources (home-map-vue/src/utils/basemap.js). climweb ne
 *  les expose nulle part ailleurs que dans son propre bundle, d'où cette copie.
 *  Sans son « OSM Standard » : les tuiles d'openstreetmap.org ne s'affichaient pas.
 *
 *  Le document ne garde que l'id : les adresses suivent le studio, comme le chemin des
 *  couches suit le site. Un id inconnu, un fond retiré depuis, retombe sur le défaut. */

export interface Basemap {
  id: string
  /** sa clé dans `basemaps.*` des catalogues */
  label: 'light' | 'bright' | 'dark' | 'grey' | 'topo'
  /** un style maplibre complet, vectoriel (OpenFreeMap), qui apporte son attribution ;
   *  ou des tuiles raster, avec la leur (html) */
  source: { style: string } | { tiles: string[]; maxzoom: number; attribution: string }
  /** l'attribution en clair, au pied d'un flash où la carte n'a pas de commandes */
  credit: string
}

const OSM = '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
/** celle de leurs tuiles (leur TileJSON), en clair */
const OPENFREEMAP = 'OpenFreeMap © OpenMapTiles © OpenStreetMap'

/** dans l'ordre du sélecteur de climweb */
export const BASEMAPS: Basemap[] = [
  {
    id: 'esri-light-gray',
    label: 'grey',
    source: {
      // {y} avant {x} : l'ordre des services ArcGIS
      tiles: ['https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'],
      maxzoom: 16,
      attribution: `© <a href="https://www.esri.com/">Esri</a> © ${OSM}`,
    },
    credit: '© Esri © OpenStreetMap',
  },
  { id: 'ofm-light', label: 'light', source: { style: 'https://tiles.openfreemap.org/styles/positron' }, credit: OPENFREEMAP },
  { id: 'ofm-bright', label: 'bright', source: { style: 'https://tiles.openfreemap.org/styles/bright' }, credit: OPENFREEMAP },
  { id: 'ofm-dark', label: 'dark', source: { style: 'https://tiles.openfreemap.org/styles/dark' }, credit: OPENFREEMAP },
  {
    id: 'open-topo',
    label: 'topo',
    source: {
      tiles: ['a', 'b', 'c'].map((s) => `https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`),
      maxzoom: 17,
      attribution: `© <a href="https://opentopomap.org/">OpenTopoMap</a> (CC-BY-SA) © ${OSM}`,
    },
    credit: '© OpenTopoMap © OpenStreetMap',
  },
]

/** Clair, comme le défaut de climweb : un bulletin s'imprime, et un fond sombre mange
 *  l'encre. */
export const DEFAULT_BASEMAP = 'ofm-light'

export const basemapOf = (id: string | null | undefined): Basemap =>
  BASEMAPS.find((b) => b.id === id) ?? BASEMAPS.find((b) => b.id === DEFAULT_BASEMAP)!

/** Le style maplibre d'un fond : l'adresse du style vectoriel, ou un style fait de ses
 *  tuiles raster. */
export function basemapStyle(basemap: Basemap): string | object {
  const source = basemap.source
  if ('style' in source) return source.style
  return {
    version: 8,
    sources: {
      'bs-basemap': {
        type: 'raster',
        tiles: source.tiles,
        tileSize: 256,
        // au-delà, maplibre agrandit les dernières tuiles plutôt que de n'en rien montrer
        maxzoom: source.maxzoom,
        attribution: source.attribution,
      },
    },
    layers: [{ id: 'bs-basemap', type: 'raster', source: 'bs-basemap' }],
  }
}

/** Les crédits des fonds de ces cartes, chacun une fois. */
export const basemapCredits = (ids: (string | null | undefined)[]) => [
  ...new Set(ids.map((id) => basemapOf(id).credit)),
]

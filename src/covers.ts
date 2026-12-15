/** Les couvertures : le dessin d'un modèle, que l'accueil montre pour en partir (« Start
 *  a new bulletin », « Start a social media flash ») et pour l'ouvrir. Un modèle choisit
 *  la sienne dans l'onglet Réglages de l'éditeur ; le serveur garde son nom (`cover`)
 *  sans le lire. Les dessins sont ceux de la maquette « Bulletin module: template
 *  thumbnails » (déc. 2026), plus ceux qui manquaient aux départs du studio (décade,
 *  agrométéo, carte du catalogue, photo) — Cover.vue les dessine.
 *
 *  Pur : un nom inconnu (un dessin retiré depuis) ou absent retombe sur celui que
 *  prendrait un modèle de ce genre et de cette cadence. */
import type { Cadence, Kind } from './types'

/** ce que montrera la publication, la ligne sous le nom d'un flash à l'accueil */
export type Medium = 'document' | 'animation' | 'image' | 'map' | 'table'

export interface Cover {
  id: string
  /** le genre de publication qu'il dessine ; un modèle peut prendre ceux de l'autre */
  kind: Kind
  medium: Medium
}

export const COVERS: readonly Cover[] = [
  { id: 'daily', kind: 'bulletin', medium: 'document' },
  { id: 'weekly', kind: 'bulletin', medium: 'document' },
  { id: 'dekadal', kind: 'bulletin', medium: 'document' },
  { id: 'monthly', kind: 'bulletin', medium: 'document' },
  { id: 'seasonal', kind: 'bulletin', medium: 'document' },
  { id: 'agromet', kind: 'bulletin', medium: 'document' },
  { id: 'generic', kind: 'bulletin', medium: 'document' },
  { id: 'radar', kind: 'flash', medium: 'animation' },
  { id: 'rgb', kind: 'flash', medium: 'animation' },
  { id: 'satimg', kind: 'flash', medium: 'image' },
  { id: 'map', kind: 'flash', medium: 'map' },
  { id: 'citymap', kind: 'flash', medium: 'map' },
  { id: 'citytable', kind: 'flash', medium: 'table' },
  { id: 'photo', kind: 'flash', medium: 'image' },
]

const BY_ID = new Map(COVERS.map((c) => [c.id, c]))

/** celle d'un modèle qui n'en a pas choisi : sa cadence pour un bulletin, une image
 *  pour un flash, ce que la plupart montrent */
const BY_CADENCE: Record<Cadence, string> = { daily: 'daily', dekadal: 'dekadal', monthly: 'monthly' }
const FLASH = 'photo'

/** la couverture d'un modèle : la sienne, sinon celle de son genre et de sa cadence */
export function coverOf(tpl: { kind: Kind; cadence: Cadence; cover?: string | null }): Cover {
  return (
    (tpl.cover && BY_ID.get(tpl.cover)) ||
    BY_ID.get(tpl.kind === 'flash' ? FLASH : (BY_CADENCE[tpl.cadence] ?? 'generic'))!
  )
}

/** celles qu'un modèle de ce genre peut prendre : toutes, les siennes d'abord */
export const coversFor = (kind: Kind): { kind: Kind; covers: Cover[] }[] =>
  (kind === 'flash' ? (['flash', 'bulletin'] as const) : (['bulletin', 'flash'] as const)).map((k) => ({
    kind: k,
    covers: COVERS.filter((c) => c.kind === k),
  }))

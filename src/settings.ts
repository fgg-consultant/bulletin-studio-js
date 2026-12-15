/** Les réglages du studio : ceux du site, les mêmes pour tous ses bulletins et flashs
 *  (sa section « Réglages »), là où l'identité d'un flash est celle de son modèle.
 *
 *  Deux sortes :
 *  - les valeurs par défaut, que prend un bloc qu'on ajoute (le fond de carte) : les
 *    blocs déjà posés gardent les leurs ;
 *  - l'allure d'une sorte de bloc (les couleurs des températures des villes), que le
 *    rendu suit : un document les prend à son ouverture, une page publiée garde celles
 *    de sa publication (son html est figé) jusqu'à la suivante.
 *
 *  Le serveur les garde telles que le studio les envoie (StudioSettings, opaque comme
 *  `doc`) : ce module les complète et les vérifie à la lecture, si bien qu'un réglage
 *  ajouté plus tard ne demande rien au serveur. */
import { reactive } from 'vue'
import * as api from './api'
import { BASEMAPS, DEFAULT_BASEMAP } from './basemaps'
import { HEADER_BG, TRANSPARENT } from './colors'
import type { Kind } from './types'

export interface StudioSettings {
  /** ce que prend un bloc qu'on ajoute */
  defaults: {
    /** le fond des cartes et des animations */
    basemap: string
    /** la couleur principale, #rrggbb ou TRANSPARENT (sans fond) : celle des en-têtes,
     *  dans les mises en page de départ d'un bulletin et dans un en-tête qu'on ajoute */
    primaryColor: string
  }
  /** la grille des prévisions par ville */
  cities: {
    /** la couleur des températures maximales, #rrggbb */
    max: string
    /** celle des minimales */
    min: string
  }
}

/** ce que montrait le studio avant ses réglages */
export const DEFAULT_SETTINGS: StudioSettings = {
  defaults: { basemap: DEFAULT_BASEMAP, primaryColor: HEADER_BG },
  cities: { max: '#dc2626', min: '#1d4ed8' },
}

const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
const color = (v: unknown, fallback: string) =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fallback

/** Les réglages gardés, complétés : ce qui manque, ou ne se lit pas (un fond retiré
 *  depuis, une couleur qui n'en est pas une), prend sa valeur par défaut. */
export function settingsOf(stored: unknown): StudioSettings {
  const defaults = record(record(stored).defaults)
  const cities = record(record(stored).cities)
  const basemap = BASEMAPS.find((b) => b.id === defaults.basemap)?.id ?? DEFAULT_SETTINGS.defaults.basemap
  const primaryColor =
    defaults.primaryColor === TRANSPARENT
      ? TRANSPARENT
      : color(defaults.primaryColor, DEFAULT_SETTINGS.defaults.primaryColor)
  return {
    defaults: { basemap, primaryColor },
    cities: {
      max: color(cities.max, DEFAULT_SETTINGS.cities.max),
      min: color(cities.min, DEFAULT_SETTINGS.cities.min),
    },
  }
}

/** les réglages du site, lus à l'ouverture du studio et suivis par ses blocs */
export const settings = reactive<StudioSettings>(settingsOf(api.storedSettings))

/** Le fond d'un en-tête qu'on ajoute : la couleur principale, sauf « sans fond » dans un
 *  flash, dont le bandeau se pose sur une carte ou une image et y a besoin d'un fond. */
export const headerBg = (kind: Kind) =>
  kind === 'flash' && settings.defaults.primaryColor === TRANSPARENT ? HEADER_BG : settings.defaults.primaryColor

/** Enregistre de nouveaux réglages : les blocs les suivent dès la réponse du serveur. */
export async function saveSettings(next: StudioSettings): Promise<void> {
  const saved = settingsOf(await api.saveSettings(next))
  Object.assign(settings, saved)
}

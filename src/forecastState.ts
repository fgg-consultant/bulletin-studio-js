/** L'état partagé de la prévision du document ouvert : ce que le serveur publie
 *  maintenant pour chaque jour que les blocs montrent, ce qu'un numéro en fige, et ses
 *  cartes, dessinées par le serveur. Les blocs carte et villes et le panneau des
 *  réglages lisent le même : une correction se voit partout à la fois.
 *
 *  Ne lit `doc` que dans ses fonctions : store.ts l'importe, et l'importe en retour. */
import { reactive, toRaw } from 'vue'
import * as api from './api'
import { adoptDrawn, forecastBlocks, forecastLabel, isStale, refreshed, signature, usedOffsets } from './forecast'
import { addDays } from './i18n'
import { doc } from './store'
import type { CitiesBlock, ForecastBlock, ForecastDay } from './types'

export const forecast = reactive({
  /** les heures et les conditions de forecastmanager, lues une fois */
  options: null as api.ForecastOptions | null,
  /** ce que le serveur publie maintenant, par jour ("0", "1"…) : un modèle en montre
   *  l'aperçu, un numéro y prend ce qui lui manque, ou s'y compare */
  live: {} as Record<string, api.CityForecasts | null>,
  /** les cartes en cours de dessin, par id de bloc */
  drawing: {} as Record<string, true>,
  loading: false,
  error: null as string | null,
})

const clone = <T>(v: T): T => structuredClone(toRaw(v))

/** le jour du numéro, ou pour un modèle aujourd'hui (celui du site) : son aperçu */
const baseDay = () => (doc.isTemplate ? null : doc.date) ?? forecast.options?.today ?? null

/** ce que le serveur a publié pour ce jour (template) ou ce que le numéro a figé */
export function dayOf(offset: number): ForecastDay | null {
  if (doc.isTemplate) return forecast.live[String(offset)]?.table ?? null
  return doc.forecast.days[String(offset)] ?? null
}

/** la date que montre un bloc de ce décalage */
export const targetDay = (offset: number) => {
  const base = baseDay()
  return base ? addDays(base, offset) : null
}

/** la prévision publiée a changé depuis que le numéro l'a figée */
export function newerOf(offset: number): ForecastDay | null {
  const key = String(offset)
  const live = forecast.live[key]?.table
  const day = doc.forecast.days[key]
  return !doc.isTemplate && day && live && live.version !== day.version ? live : null
}

let request = 0
let pending: Promise<void> | null = null

/** Relit l'état du serveur pour chaque jour que les blocs montrent. Les blocs
 *  l'appellent en se montant : les appels d'un même instant n'en font qu'un. */
export function loadForecast(): Promise<void> {
  pending ??= Promise.resolve().then(async () => {
    pending = null
    await read()
  })
  return pending
}

async function read() {
  const mine = ++request
  const context = () => `${doc.id}|${doc.forecast.period}|${baseDay()}`
  forecast.loading = true
  try {
    forecast.options ??= await api.forecastOptions()
    // une seule heure dans forecastmanager : pas de choix à faire
    const periods = forecast.options.periods
    if (doc.isTemplate && !doc.forecast.period && periods.length === 1) doc.forecast.period = periods[0].time
    const before = context()
    const period = doc.forecast.period
    const base = baseDay()
    if (!period || !base) {
      forecast.live = {}
      return
    }
    const offsets = usedOffsets(doc.blocks)
    const found = await Promise.all(offsets.map((o) => api.cityForecasts(addDays(base, o), period)))
    if (mine !== request || before !== context()) return // un autre document, une autre heure
    forecast.live = Object.fromEntries(offsets.map((o, i) => [String(o), found[i]]))
    forecast.error = null
    settle()
  } catch (e) {
    if (mine === request) forecast.error = (e as Error).message
  } finally {
    if (mine === request) forecast.loading = false
  }
}

/** Un numéro prend la prévision d'un jour qui lui manque dès qu'elle est publiée
 *  (numéro préparé avant, bloc d'un autre jour), et dessine les cartes qui n'en ont pas. */
function settle() {
  if (doc.isTemplate) return
  for (const o of usedOffsets(doc.blocks)) {
    const key = String(o)
    const live = forecast.live[key]?.table
    if (!doc.forecast.days[key] && live) doc.forecast.days[key] = clone(live)
  }
  adoptDrawn(doc.blocks, doc.forecast)
  for (const b of forecastBlocks(doc.blocks)) {
    if (b.type === 'forecast' && !b.src && doc.forecast.days[String(b.dayOffset)]) void drawMap(b)
  }
}

/** La carte d'un numéro, dessinée par le serveur d'après sa prévision (corrections
 *  comprises) et versée dans la bibliothèque : l'image que la page publiée montre. */
export async function drawMap(b: ForecastBlock) {
  const day = doc.forecast.days[String(b.dayOffset)]
  if (doc.isTemplate || !day || forecast.drawing[b.id]) return
  forecast.drawing[b.id] = true
  const label = forecastLabel(doc.forecast, day)
  const drawn = signature(day, label)
  try {
    const image = await api.drawForecast({ date: day.date, label, rows: clone(day.rows), preset: b.preset })
    Object.assign(b, { src: image.url, imageId: image.id, drawn })
    forecast.error = null
  } catch (e) {
    forecast.error = (e as Error).message
  } finally {
    delete forecast.drawing[b.id]
  }
}

/** les cartes d'un numéro, de ce jour (de tous, sans `offset`), qui ne montrent pas
 *  leur prévision : corrigée depuis, ou pas encore dessinées */
export const staleMaps = (offset?: number) =>
  doc.isTemplate
    ? []
    : forecastBlocks(doc.blocks).filter(
        (b): b is ForecastBlock =>
          b.type === 'forecast' &&
          (offset === undefined || b.dayOffset === offset) &&
          (isStale(b, doc.forecast) || (!b.src && Boolean(doc.forecast.days[String(b.dayOffset)]))),
      )

/** Redessine les cartes de ce jour (de tous, sans `offset`) qui ne montrent pas leur
 *  prévision : quand le prévisionniste a fini ses corrections, et avant de publier.
 *  Faux si l'une n'a pas pu l'être. */
export async function redrawStaleMaps(offset?: number): Promise<boolean> {
  await Promise.all(staleMaps(offset).map(drawMap))
  return staleMaps(offset).length === 0
}

/** la prévision republiée par l'office, à la place de celle figée ; les corrections
 *  restent, et les cartes du jour se redessinent */
export async function refresh(offset: number) {
  const newer = newerOf(offset)
  if (!newer) return
  const key = String(offset)
  doc.forecast.days[key] = refreshed(doc.forecast.days[key], clone(newer))
  await redrawStaleMaps(offset)
}

/** Une autre heure : dans un numéro, ce qui était figé ne correspond plus, corrections
 *  comprises — tout se relit. */
export function setPeriod(period: string | null) {
  doc.forecast.period = period
  if (!doc.isTemplate) {
    doc.forecast.days = {}
    for (const b of forecastBlocks(doc.blocks)) {
      if (b.type === 'forecast') Object.assign(b, { src: null, imageId: null, drawn: null })
    }
  }
  forecast.live = {}
  void loadForecast()
}

/** Un autre jour pour un bloc : une carte figée d'un autre jour ne vaut plus. */
export function setDayOffset(b: ForecastBlock | CitiesBlock, offset: number) {
  b.dayOffset = offset
  if (!doc.isTemplate && b.type === 'forecast') Object.assign(b, { src: null, imageId: null, drawn: null })
  void loadForecast()
}

// ---- l'aperçu d'un modèle : la carte du jour, dessinée sans être gardée

const previews = new Map<string, Promise<string>>()

/** L'aperçu de la carte de ce jour sous ce nom, dessiné une fois par prévision. */
export function previewMap(day: ForecastDay, label: string, preset: string): Promise<string> {
  const key = `${signature(day, label)}|${day.date}|${preset}`
  let url = previews.get(key)
  if (!url) {
    url = api.previewForecast({ date: day.date, label, rows: clone(day.rows), preset }).then((r) => r.url)
    url.catch(() => previews.delete(key))
    if (previews.size > 20) previews.delete(previews.keys().next().value!)
    previews.set(key, url)
  }
  return url
}

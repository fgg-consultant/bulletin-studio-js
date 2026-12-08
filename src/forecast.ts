/** La prévision d'un document (`doc.forecast`) : l'heure de forecastmanager que le
 *  modèle choisit, le nom qu'il lui donne, et dans un numéro, la prévision figée de
 *  chaque jour que ses blocs montrent. La carte (dessinée par le serveur) et la grille
 *  des villes (rendue ici) lisent la même : le prévisionniste corrige la condition
 *  d'une ville, la grille suit aussitôt, la carte se redessine.
 *
 *  Les valeurs sont celles de l'office, jamais recalculées ; seule une condition se
 *  corrige, à la main, et l'office reste noté (`office`) pour la rétablir.
 *
 *  Module pur : l'état partagé et les appels au serveur sont dans forecastState.ts. */
import type { WeatherCondition } from './api'
import type { Block, CitiesBlock, CityForecastRow, DocForecast, ForecastBlock, ForecastDay } from './types'

export const emptyForecast = (): DocForecast => ({ period: null, label: '', days: {} })

/** les blocs qui montrent la prévision, ceux des colonnes compris */
export function forecastBlocks(blocks: Block[]): (ForecastBlock | CitiesBlock)[] {
  return blocks.flatMap((b): (ForecastBlock | CitiesBlock)[] => {
    if (b.type === 'forecast' || b.type === 'cities') return [b]
    if (b.type === 'columns') return b.columns.flatMap(forecastBlocks)
    return []
  })
}

/** les jours que montrent les blocs (0 le jour du numéro, 1 le lendemain…), triés */
export const usedOffsets = (blocks: Block[]) =>
  [...new Set(forecastBlocks(blocks).map((b) => b.dayOffset))].sort((a, b) => a - b)

/** ce que lit le public : le nom que le modèle donne à l'heure (« Après-midi »), sinon
 *  le libellé de forecastmanager (« 14:00 ») — le même choix qu'issues.py */
export const forecastLabel = (f: DocForecast, day?: ForecastDay | null) =>
  f.label.trim() || day?.periodLabel || f.period || ''

/** Ce d'après quoi une carte est dessinée : la prévision de l'office (sa version), le
 *  nom de l'heure, les corrections. Une carte dont la signature n'est plus celle de sa
 *  prévision ne montre pas ce que montre la grille. La même chaîne qu'issues.py. */
export function signature(day: ForecastDay, label: string): string {
  const corrected = day.rows
    .filter((r) => r.office)
    .map((r) => `${r.slug}=${r.symbol ?? ''}`)
    .sort()
  return `${day.version}|${label}|${corrected.join(',')}`
}

/** la carte d'un numéro ne montre plus sa prévision : corrigée, actualisée, renommée */
export const isStale = (b: ForecastBlock, f: DocForecast) => {
  const day = f.days[String(b.dayOffset)]
  return Boolean(b.src && day && b.drawn !== signature(day, forecastLabel(f, day)))
}

const conditionOf = (r: Pick<CityForecastRow, 'symbol' | 'icon' | 'condition'>) => ({
  symbol: r.symbol,
  icon: r.icon,
  condition: r.condition,
})

type Condition = ReturnType<typeof conditionOf>
// deux conditions du site peuvent partager un symbole sous deux libellés
const sameCondition = (a: Condition, b: Condition) => a.symbol === b.symbol && a.condition === b.condition

/** La condition d'une ville, corrigée par le prévisionniste ; null : sans condition.
 *  Revenir à celle de l'office efface la correction. */
export function setCondition(row: CityForecastRow, c: WeatherCondition | null) {
  const office = row.office ?? conditionOf(row)
  Object.assign(row, c ? { symbol: c.symbol, icon: c.icon, condition: c.label } : { symbol: null, icon: null, condition: '' })
  if (sameCondition(row, office)) restore(row)
  else row.office = office
}

/** la condition de l'office, rétablie */
export function restore(row: CityForecastRow) {
  if (!row.office) return
  Object.assign(row, row.office)
  delete row.office
}

/** La prévision republiée par l'office, à la place de celle figée : ses valeurs, mais
 *  les conditions que le prévisionniste avait corrigées restent les siennes. */
export function refreshed(old: ForecastDay | undefined, fresh: ForecastDay): ForecastDay {
  const corrected = new Map((old?.rows ?? []).filter((r) => r.office).map((r) => [r.slug, conditionOf(r)]))
  const rows = fresh.rows.map((r) => {
    const mine = corrected.get(r.slug)
    if (!mine || sameCondition(mine, r)) return r
    return { ...r, ...mine, office: conditionOf(r) }
  })
  return { ...fresh, rows }
}

/** Une carte figée avant qu'on note d'après quoi (un numéro d'avant les corrections) :
 *  elle montre sa prévision, telle qu'elle est figée. */
export function adoptDrawn(blocks: Block[], f: DocForecast) {
  for (const b of forecastBlocks(blocks)) {
    const day = f.days[String(b.dayOffset)]
    if (b.type === 'forecast' && b.src && !b.drawn && day) b.drawn = signature(day, forecastLabel(f, day))
  }
}

// ---- la lecture d'un document, ceux d'avant que la prévision soit la sienne compris

const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
const HHMM = /^\d\d:\d\d$/

/** l'icône dit la condition : /static/forecastmanager/weathericons/rain.svg */
const symbolOf = (icon: unknown) =>
  typeof icon === 'string' ? (/\/weathericons\/([^/]+)\.svg$/.exec(icon)?.[1] ?? null) : null

function rowOf(v: unknown): CityForecastRow {
  const r = v as CityForecastRow
  return { ...r, symbol: r.symbol !== undefined ? r.symbol : symbolOf(r.icon) }
}

function dayOf(v: unknown): ForecastDay | null {
  const d = record(v)
  if (typeof d.date !== 'string' || !Array.isArray(d.rows)) return null
  return {
    date: d.date,
    period: typeof d.period === 'string' ? d.period : '',
    periodLabel: typeof d.periodLabel === 'string' ? d.periodLabel : '',
    units: (d.units as ForecastDay['units']) ?? null,
    rows: d.rows.map(rowOf),
    version: typeof d.version === 'string' ? d.version : '',
  }
}

/** ce que les blocs gardaient de la prévision quand chacun avait la sienne */
const LEGACY = {
  forecast: ['period', 'date', 'version', 'periodLabel'],
  cities: ['period', 'date', 'periodLabel', 'units', 'rows', 'version'],
} as const

/** La prévision d'un document tel que le serveur le garde. Un document d'avant prend
 *  l'heure de son premier bloc, et un numéro les lignes que ses blocs villes avaient
 *  figées. Les blocs perdent ce qu'ils gardaient (ils sont modifiés). */
export function forecastOf(stored: unknown, blocks: Block[]): DocForecast {
  const s = record(stored)
  const found = forecastBlocks(blocks)
  const legacy = found.map((b) => b as unknown as Record<string, unknown>)
  const firstPeriod = legacy.map((b) => b.period).find((p): p is string => typeof p === 'string' && HHMM.test(p))
  const f: DocForecast = {
    period: typeof s.period === 'string' && HHMM.test(s.period) ? s.period : (firstPeriod ?? null),
    label: typeof s.label === 'string' ? s.label : '',
    days: {},
  }
  for (const [key, value] of Object.entries(record(s.days))) {
    const day = dayOf(value)
    if (day) f.days[key] = day
  }
  if (!('days' in s)) {
    for (const b of legacy) {
      const key = String(b.dayOffset ?? 0)
      const day = b.type === 'cities' ? dayOf(b) : null
      if (day && !f.days[key]) f.days[key] = day
    }
  }
  for (const b of found) {
    for (const key of LEGACY[b.type]) delete (b as unknown as Record<string, unknown>)[key]
    b.dayOffset = Number(b.dayOffset) || 0
    if (b.type === 'forecast') b.drawn ??= null
  }
  adoptDrawn(blocks, f)
  return f
}

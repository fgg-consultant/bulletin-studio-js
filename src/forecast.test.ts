import { describe, expect, it } from 'vitest'
import type { WeatherCondition } from './api'
import {
  emptyForecast,
  forecastLabel,
  forecastOf,
  isStale,
  refreshed,
  restore,
  setCondition,
  signature,
  usedOffsets,
} from './forecast'
import { renderHtml } from './render'
import type { Block, CityForecastRow, ForecastBlock, ForecastDay } from './types'

const icon = (symbol: string) => `/static/forecastmanager/weathericons/${symbol}.svg`
const RAIN: WeatherCondition = { symbol: 'rain', label: 'Rain', icon: icon('rain') }
const SUN: WeatherCondition = { symbol: 'clearsky_day', label: 'Clear sky', icon: icon('clearsky_day') }

const row = (slug: string, c: WeatherCondition | null = SUN, tmax = 35): CityForecastRow => ({
  slug, name: slug, symbol: c?.symbol ?? null, icon: c?.icon ?? null, condition: c?.label ?? '',
  tmax, tmin: 22, temp: null, wind: null, windDir: null,
})
const day = (rows: CityForecastRow[], version = 'v1'): ForecastDay => ({
  date: '2026-12-08', period: '15:00', periodLabel: '15:00',
  units: { temperature: '°C', wind: 'km/h' }, rows, version,
})
const map = (extra: Partial<ForecastBlock> = {}): ForecastBlock => ({
  id: 'm', type: 'forecast', preset: 'bulletin', dayOffset: 0,
  src: null, imageId: null, drawn: null, alt: '', caption: '', ...extra,
})

describe('the signature of a map', () => {
  it('is what issues.py writes for a map it draws, with no correction', () => {
    expect(signature(day([row('ouaga'), row('bobo')]), 'Après-midi')).toBe('v1|Après-midi|')
  })

  it('changes with a correction, the version and the name of the hour', () => {
    const d = day([row('ouaga'), row('bobo'), row('po')])
    setCondition(d.rows[2], RAIN)
    setCondition(d.rows[0], null)
    expect(signature(d, 'Après-midi')).toBe('v1|Après-midi|ouaga=,po=rain')
  })

  it('tells a map that no longer shows its forecast', () => {
    const f = { ...emptyForecast(), period: '14:00', label: 'Après-midi', days: { '0': day([row('ouaga')]) } }
    const b = map({ src: '/media/images/x.png', drawn: 'v1|Après-midi|' })
    expect(isStale(b, f)).toBe(false)
    setCondition(f.days['0'].rows[0], RAIN)
    expect(isStale(b, f)).toBe(true)
    restore(f.days['0'].rows[0])
    expect(isStale(b, f)).toBe(false)
    f.label = 'Soir'
    expect(isStale(b, f)).toBe(true)
    expect(isStale(map({ drawn: 'old' }), f)).toBe(false) // no map yet: nothing to be behind
  })
})

describe('a correction', () => {
  it('keeps the office’s condition, to put it back', () => {
    const r = row('ouaga')
    setCondition(r, RAIN)
    expect(r).toMatchObject({ symbol: 'rain', icon: icon('rain'), condition: 'Rain' })
    expect(r.office).toEqual({ symbol: 'clearsky_day', icon: icon('clearsky_day'), condition: 'Clear sky' })
    setCondition(r, null)
    expect(r.office?.symbol).toBe('clearsky_day') // still the office's, not the first correction
    restore(r)
    expect(r).toEqual(row('ouaga'))
  })

  it('back to the office’s condition is no correction', () => {
    const r = row('ouaga')
    setCondition(r, RAIN)
    setCondition(r, SUN)
    expect(r).toEqual(row('ouaga'))
    // two conditions of a site can share a symbol under two labels
    setCondition(r, { ...SUN, label: 'Sunny' })
    expect(r.office?.condition).toBe('Clear sky')
  })

  it('survives a newer forecast of the office', () => {
    const old = day([row('ouaga'), row('bobo'), row('po')])
    setCondition(old.rows[0], RAIN)
    setCondition(old.rows[1], RAIN)
    const fresh = day([row('ouaga', SUN, 37), row('bobo', RAIN), row('po', RAIN)], 'v2')
    const now = refreshed(old, fresh)
    expect(now.version).toBe('v2')
    expect(now.rows[0]).toMatchObject({ symbol: 'rain', tmax: 37, office: { symbol: 'clearsky_day' } })
    expect(now.rows[1]).toEqual(row('bobo', RAIN)) // the office agrees now
    expect(now.rows[2]).toEqual(row('po', RAIN)) // never corrected: the office's
    expect(refreshed(undefined, fresh)).toEqual(fresh)
  })
})

describe('reading a document', () => {
  it('reads what it saved', () => {
    const stored = { period: '14:00', label: 'Après-midi', days: { '0': day([row('ouaga')]), '1': 'garbage' } }
    const blocks: Block[] = [map({ src: '/x.png', drawn: 'v1|Après-midi|' })]
    expect(forecastOf(stored, blocks)).toEqual({ period: '14:00', label: 'Après-midi', days: { '0': day([row('ouaga')]) } })
    for (const nothing of [undefined, null, 'x', [], { period: '6h' }]) expect(forecastOf(nothing, [])).toEqual(emptyForecast())
  })

  it('takes over what the blocks held before the document had a forecast', () => {
    const legacyRows = [{ ...row('ouaga'), symbol: undefined }]
    const blocks = [
      { id: 'm', type: 'forecast', period: '06:00', preset: 'bulletin', dayOffset: 0, date: '2026-12-08',
        src: '/media/images/old.png', imageId: 4, version: 'pngsha', periodLabel: 'Journalière', alt: '', caption: '' },
      { id: 'cols', type: 'columns', ratios: [1], columns: [[
        { id: 'c', type: 'cities', period: '06:00', dayOffset: 0, cities: ['ouaga'], columns: 2, date: '2026-12-08',
          periodLabel: 'Journalière', units: { temperature: '°C', wind: null }, rows: legacyRows, version: 'v0' },
      ]] },
    ] as unknown as Block[]
    const f = forecastOf(undefined, blocks)
    expect(f.period).toBe('06:00')
    expect(f.label).toBe('')
    expect(f.days['0'].rows[0].symbol).toBe('clearsky_day') // from its icon: the map needs it
    expect(f.days['0']).toMatchObject({ date: '2026-12-08', periodLabel: 'Journalière', version: 'v0' })
    expect(blocks[0]).toEqual(map({ src: '/media/images/old.png', imageId: 4, drawn: 'v0|Journalière|' }))
    expect((blocks[1] as { columns: Block[][] }).columns[0][0]).toEqual(
      { id: 'c', type: 'cities', dayOffset: 0, cities: ['ouaga'], columns: 2 })
    expect(isStale(blocks[0] as ForecastBlock, f)).toBe(false) // the map it froze shows it
  })
})

describe('the forecast of a document', () => {
  const blocks: Block[] = [
    map({ dayOffset: 1 }),
    { id: 'cols', type: 'columns', ratios: [1, 1], columns: [[{ id: 'c', type: 'cities', dayOffset: 0, cities: null, columns: 2 }], []] },
    map({ id: 'n', dayOffset: 1 }),
  ]

  it('covers the days its blocks show', () => {
    expect(usedOffsets(blocks)).toEqual([0, 1])
  })

  it('names the hour as the template does, else as forecastmanager', () => {
    const d = day([])
    expect(forecastLabel({ period: '14:00', label: ' Après-midi ', days: {} }, d)).toBe('Après-midi')
    expect(forecastLabel({ period: '14:00', label: '', days: {} }, d)).toBe('15:00')
    expect(forecastLabel({ period: '14:00', label: '', days: {} })).toBe('14:00')
  })

  it('is what the published city grid and map show', () => {
    const forecast = { period: '14:00', label: 'Après-midi', days: { '0': day([row('ouaga'), row('bobo')]) } }
    setCondition(forecast.days['0'].rows[0], RAIN)
    const html = renderHtml(
      [{ id: 'c', type: 'cities', dayOffset: 0, cities: ['ouaga'], columns: 1 },
       { id: 'd', type: 'cities', dayOffset: 1, cities: null, columns: 1 },
       map({ src: '/media/images/x.png' })],
      { forecast },
    )
    expect(html).toContain(`<img src="${icon('rain')}" alt="Rain">`)
    expect(html).not.toContain('bobo') // not chosen
    expect(html).toContain('Après-midi')
    expect(html.match(/bs-cities"/g)).toHaveLength(1) // nothing published for the next day
    expect(html).toContain('alt="Weather forecast map, Après-midi, ')
  })
})

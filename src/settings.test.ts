import { describe, expect, it } from 'vitest'
import { citiesHtml, temperatureColors } from './cities'
import { contrastOnWhite } from './colors'
import type { CitiesBlock, ForecastDay } from './types'
import { DEFAULT_SETTINGS, settings, settingsOf } from './settings'

describe('settingsOf', () => {
  it('shows what the studio showed before its settings, when none are stored', () => {
    for (const stored of [null, undefined, {}, [], 'x']) expect(settingsOf(stored)).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS).toEqual({
      defaults: { basemap: 'ofm-light' },
      cities: { max: '#dc2626', min: '#1d4ed8' },
    })
    expect(settings).toEqual(DEFAULT_SETTINGS) // no mount point: no stored settings
  })

  it('keeps what reads, and completes the rest', () => {
    expect(settingsOf({ defaults: { basemap: 'open-topo' }, cities: { max: '#B91C1C' } })).toEqual({
      defaults: { basemap: 'open-topo' },
      cities: { max: '#b91c1c', min: '#1d4ed8' },
    })
  })

  it('drops a basemap retired since, and colours that are not', () => {
    const read = settingsOf({ defaults: { basemap: 'osm-standard' }, cities: { max: 'red', min: '#12345' } })
    expect(read).toEqual(DEFAULT_SETTINGS)
    // written into the html's style attribute: nothing but a colour gets there
    expect(settingsOf({ cities: { min: '#0369a1;"><b>' } }).cities.min).toBe(DEFAULT_SETTINGS.cities.min)
  })
})

describe('contrastOnWhite', () => {
  it('rates a colour as text on the page', () => {
    expect(contrastOnWhite('#000000')).toBeCloseTo(21)
    expect(contrastOnWhite('#ffffff')).toBeCloseTo(1)
    expect(contrastOnWhite(DEFAULT_SETTINGS.cities.max)).toBeGreaterThan(4.5)
    expect(contrastOnWhite('#fde047')).toBeLessThan(3) // a yellow reads poorly
  })
})

describe('the city forecasts', () => {
  const block: CitiesBlock = { id: 'c', type: 'cities', dayOffset: 0, cities: null, columns: 1 }
  const day: ForecastDay = {
    date: '2026-12-04', period: '06:00', periodLabel: '06:00', units: { temperature: '°C', wind: 'm/s' }, version: 'v',
    rows: [{ slug: 'a', name: 'A', symbol: null, icon: null, condition: '', tmax: 34, tmin: 22, temp: null, wind: null, windDir: null }],
  }

  it('write the colours of the moment into their html, which a published page keeps', () => {
    expect(temperatureColors()).toBe('--bs-tmax:#dc2626;--bs-tmin:#1d4ed8')
    settings.cities.max = '#b91c1c'
    try {
      expect(citiesHtml(block, day, 'Matin')).toContain('<div class="bs-cities" style="--bs-tmax:#b91c1c;--bs-tmin:#1d4ed8">')
    } finally {
      settings.cities.max = DEFAULT_SETTINGS.cities.max
    }
  })
})

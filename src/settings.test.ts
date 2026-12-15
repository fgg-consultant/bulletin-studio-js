import { describe, expect, it } from 'vitest'
import { citiesHtml, temperatureColors } from './cities'
import { contrast, contrastOnWhite, HEADER_BG, headerContrast, headerInk, PALETTE, paletteColor, TRANSPARENT } from './colors'
import type { CitiesBlock, ForecastDay } from './types'
import { DEFAULT_SETTINGS, headerBg, settings, settingsOf } from './settings'

describe('settingsOf', () => {
  it('shows what the studio showed before its settings, when none are stored', () => {
    for (const stored of [null, undefined, {}, [], 'x']) expect(settingsOf(stored)).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS).toEqual({
      defaults: { basemap: 'ofm-light', primaryColor: '#175243' },
      cities: { max: '#dc2626', min: '#1d4ed8' },
    })
    expect(settings).toEqual(DEFAULT_SETTINGS) // no mount point: no stored settings
  })

  it('keeps what reads, and completes the rest', () => {
    expect(settingsOf({ defaults: { basemap: 'open-topo', primaryColor: '#0C447C' }, cities: { max: '#B91C1C' } })).toEqual({
      defaults: { basemap: 'open-topo', primaryColor: '#0c447c' },
      cities: { max: '#b91c1c', min: '#1d4ed8' },
    })
  })

  it('drops a basemap retired since, and colours that are not', () => {
    const read = settingsOf({
      defaults: { basemap: 'osm-standard', primaryColor: 'blue' },
      cities: { max: 'red', min: '#12345' },
    })
    expect(read).toEqual(DEFAULT_SETTINGS)
    expect(settingsOf({ defaults: { primaryColor: TRANSPARENT } }).defaults.primaryColor).toBe(TRANSPARENT)
    // written into the html's style attribute: nothing but a colour gets there
    expect(settingsOf({ cities: { min: '#0369a1;"><b>' } }).cities.min).toBe(DEFAULT_SETTINGS.cities.min)
  })
})

describe('the main colour', () => {
  it('is the background of a header added, but never none in a flash', () => {
    expect(headerBg('bulletin')).toBe(HEADER_BG) // what the studio did before its settings
    settings.defaults.primaryColor = TRANSPARENT
    try {
      expect(headerBg('bulletin')).toBe(TRANSPARENT)
      expect(headerBg('flash')).toBe(HEADER_BG) // a flash's band lies on its image
      settings.defaults.primaryColor = '#0c447c'
      expect(headerBg('flash')).toBe('#0c447c')
    } finally {
      settings.defaults.primaryColor = DEFAULT_SETTINGS.defaults.primaryColor
    }
  })

  it('comes from a palette of thirteen colours and no background', () => {
    const colors = PALETTE.flatMap((f) => f.colors)
    expect(colors).toHaveLength(14)
    expect(new Set(colors.map((c) => c.id)).size).toBe(14)
    for (const c of colors) expect(c.hex === TRANSPARENT || /^#[0-9a-f]{6}$/.test(c.hex)).toBe(true)
    expect(paletteColor('#0C447C')?.id).toBe('ocean')
    expect(paletteColor(TRANSPARENT)?.id).toBe('none')
    expect(paletteColor(HEADER_BG)).toBeUndefined() // the default reads as a custom colour
  })

  it('pairs each colour with its text: a title and a softer summary, as the proposal gives them', () => {
    expect(headerInk('#0c447c')).toEqual({ title: '#ffffff', sub: '#d6e6f5' }) // ocean: white, a pale blue
    expect(headerInk('#E6F1FB')).toEqual({ title: '#0c447c', sub: '#3d5f80' }) // sky: an ink of its hue
    expect(headerInk('#f4e7c5')).toEqual({ title: '#5c4214', sub: '#6b5530' }) // light ochre: a brown
    expect(headerInk(TRANSPARENT)).toEqual({ title: '#0c447c', sub: '#3d5f80' }) // the page, in ocean blue
    expect(headerInk(TRANSPARENT, true)).toEqual({ title: '#ffffff', sub: '#ffffff' }) // a photo, no veil
    expect(headerInk('#0c447c', true)).toEqual(headerInk('#0c447c')) // the veil is the colour
  })

  it('writes a colour of its own by the rule: white and a pale of it on a dark one, slate on a light one', () => {
    const dark = headerInk(HEADER_BG)
    expect(dark.title).toBe('#ffffff')
    expect(dark.sub).toMatch(/^#[0-9a-f]{6}$/)
    expect(contrast(dark.sub, '#ffffff')).toBeLessThan(1.4) // pale, as the palette's (#d6e6f5: 1.25)
    expect(headerInk('#fde68a')).toEqual({ title: '#0f172a', sub: '#334155' })
  })

  it('reads every pairing at 4.5:1 or more, but the Seychelles blue kept in white as asked', () => {
    for (const c of PALETTE.flatMap((f) => f.colors)) {
      const ground = c.hex === TRANSPARENT ? '#ffffff' : c.hex
      const faint = c.id === 'seychelles'
      expect(contrast(c.ink, ground) >= 4.5, c.id).toBe(!faint)
      expect(headerContrast(c.hex) >= 4.5, c.id).toBe(!faint)
    }
    expect(headerContrast('#3fb1f7')).toBeCloseTo(2.4, 1)
  })

  it('warns when the header summary reads poorly on a colour of its own', () => {
    expect(headerContrast(HEADER_BG)).toBeGreaterThan(4.5)
    expect(headerContrast('#8a8a8a')).toBeLessThan(4.5) // a mid grey, under white text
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

import { describe, expect, it } from 'vitest'
import { basemapCredits, basemapOf, BASEMAPS, basemapStyle, DEFAULT_BASEMAP } from './basemaps'
import en from './locales/en'
import { renderHtml } from './render'
import type { MapBlock } from './types'

describe('basemaps', () => {
  it('those of ClimWeb’s home map, by its ids, without OSM Standard', () => {
    expect(BASEMAPS.map((b) => b.id)).toEqual(['esri-light-gray', 'ofm-light', 'ofm-bright', 'ofm-dark', 'open-topo'])
    expect(DEFAULT_BASEMAP).toBe('ofm-light')
  })

  it('falls back on the default for a block without one, or one gone since', () => {
    expect(basemapOf('ofm-dark').id).toBe('ofm-dark')
    expect(basemapOf(undefined).id).toBe(DEFAULT_BASEMAP)
    expect(basemapOf('osm-standard').id).toBe(DEFAULT_BASEMAP)
  })

  it('draws a vector style from its url, raster tiles in a style of their own', () => {
    expect(basemapStyle(basemapOf('ofm-light'))).toBe('https://tiles.openfreemap.org/styles/positron')
    const esri = basemapStyle(basemapOf('esri-light-gray')) as {
      sources: Record<string, { tiles: string[]; maxzoom: number; attribution: string }>
    }
    expect(esri.sources['bs-basemap'].tiles[0]).toMatch(/\/tile\/\{z\}\/\{y\}\/\{x\}$/)
    expect(esri.sources['bs-basemap'].maxzoom).toBe(16)
    expect(esri.sources['bs-basemap'].attribution).toContain('Esri')
  })

  it('credits each basemap once, whatever the number of maps', () => {
    expect(basemapCredits(['ofm-light', 'ofm-dark', undefined])).toEqual(['OpenFreeMap © OpenMapTiles © OpenStreetMap'])
    expect(basemapCredits(['esri-light-gray', 'open-topo'])).toEqual(['© Esri © OpenStreetMap', '© OpenTopoMap © OpenStreetMap'])
    expect(basemapCredits([])).toEqual([])
  })

  it('names every basemap in the catalogs', () => {
    for (const b of BASEMAPS) expect(en.basemaps[b.label]).toBeTruthy()
  })

  it('travels with the map to the published page', () => {
    const map: MapBlock = {
      id: 'm', type: 'map', layerId: 'l', layerTitle: 'Rain', tiles: '/tiles/{z}/{x}/{y}.png', time: null,
      legend: null, bounds: null, height: 'md', basemap: 'esri-light-gray',
    }
    expect(renderHtml([map])).toContain('data-basemap="esri-light-gray"')
  })
})

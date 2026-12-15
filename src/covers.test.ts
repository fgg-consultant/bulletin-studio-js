import { describe, expect, it } from 'vitest'
import { COVERS, coverOf, coversFor } from './covers'
import { templates } from './templates'

describe('covers', () => {
  it("keeps a template's own", () => {
    expect(coverOf({ kind: 'bulletin', cadence: 'daily', cover: 'seasonal' }).id).toBe('seasonal')
    // a bulletin may take a flash's drawing, the other way round too
    expect(coverOf({ kind: 'bulletin', cadence: 'daily', cover: 'citytable' }).id).toBe('citytable')
  })

  it('picks one by kind and cadence when it has none, or one the studio no longer draws', () => {
    expect(coverOf({ kind: 'bulletin', cadence: 'daily', cover: '' }).id).toBe('daily')
    expect(coverOf({ kind: 'bulletin', cadence: 'dekadal', cover: 'retired' }).id).toBe('dekadal')
    expect(coverOf({ kind: 'bulletin', cadence: 'monthly' }).id).toBe('monthly')
    expect(coverOf({ kind: 'flash', cadence: 'daily', cover: null }).id).toBe('photo')
  })

  it('offers them all, those of the kind first', () => {
    expect(coversFor('flash').map((g) => g.kind)).toEqual(['flash', 'bulletin'])
    expect(coversFor('bulletin').flatMap((g) => g.covers)).toHaveLength(COVERS.length)
  })

  it('gives every starting layout a cover it draws', () => {
    const ids = new Set(COVERS.map((c) => c.id))
    for (const s of templates) if (s.cover) expect(ids, s.key).toContain(s.cover)
    expect(new Set(COVERS.map((c) => c.id)).size).toBe(COVERS.length)
  })
})

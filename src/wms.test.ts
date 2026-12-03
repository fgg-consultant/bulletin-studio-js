import { describe, expect, it } from 'vitest'
import { stepLabels } from './wms'

describe('stepLabels', () => {
  it('gives the hour alone when every date falls on the same day', () => {
    expect(stepLabels(['2026-12-02T06:00:00Z', '2026-12-02T06:15:00Z'], 'en-GB')).toEqual(['06:00', '06:15'])
  })

  it('gives the day alone when every date is at midnight', () => {
    expect(stepLabels(['2026-11-21', '2026-12-01'], 'en-GB')).toEqual(['21 Nov', '1 Dec'])
  })

  it('gives both across days, and keeps what it cannot read', () => {
    const [first, second, third] = stepLabels(['2026-12-01T18:00:00Z', '2026-12-02T00:00:00Z', 'soon'], 'en-GB')
    expect(first).toMatch(/1 Dec.*18:00/)
    expect(second).toMatch(/2 Dec.*00:00/)
    expect(third).toBe('soon')
  })
})

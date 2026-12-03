import { describe, expect, it } from 'vitest'
import { clampFrames, DEFAULT_FRAMES, frameDelays, HOLD_LAST, MAX_FRAMES, MIN_FRAMES, stepsEndingAt } from './steps'

const hours = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00'].map((h) => `2026-12-02T${h}:00Z`)

describe('stepsEndingAt', () => {
  it('takes the count dates up to the chosen end, oldest first', () => {
    expect(stepsEndingAt(hours, hours[3], 3)).toEqual([hours[1], hours[2], hours[3]])
  })

  it('ends on the most recent date without an end, or with one the service dropped', () => {
    expect(stepsEndingAt(hours, null, 2)).toEqual([hours[4], hours[5]])
    expect(stepsEndingAt(hours, '2026-11-30T00:00:00Z', 2)).toEqual([hours[4], hours[5]])
  })

  it('gives every date there is when the service has fewer than asked', () => {
    expect(stepsEndingAt(hours, hours[1], 8)).toEqual([hours[0], hours[1]])
    expect(stepsEndingAt([], null, 8)).toEqual([])
  })

  it('never asks for fewer than two or more than the maximum', () => {
    expect(stepsEndingAt(hours, null, 1)).toHaveLength(MIN_FRAMES)
    const many = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 11, 1, i)).toISOString())
    expect(stepsEndingAt(many, null, 99)).toHaveLength(MAX_FRAMES)
  })
})

describe('clampFrames', () => {
  it('rounds into the allowed range, the default when it is not a number', () => {
    expect(clampFrames(0)).toBe(MIN_FRAMES)
    expect(clampFrames(5.4)).toBe(5)
    expect(clampFrames(1000)).toBe(MAX_FRAMES)
    expect(clampFrames(NaN)).toBe(DEFAULT_FRAMES)
  })
})

describe('frameDelays', () => {
  it('holds the last, most recent image longer', () => {
    expect(frameDelays(3, 400)).toEqual([400, 400, 400 * HOLD_LAST])
    expect(frameDelays(0, 400)).toEqual([])
  })
})

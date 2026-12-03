import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlayer, FRAME_WAIT, playerIn, players, type FrameSource } from './player'

/** une source qui note les images montrées ; `hang` : une image qui ne vient jamais */
function source(count: number, hang = new Set<number>()): FrameSource & { shown: number[] } {
  const shown: number[] = []
  return {
    count,
    shown,
    delay: () => 100,
    show: (i) => {
      shown.push(i)
      return hang.has(i) ? new Promise(() => {}) : Promise.resolve()
    },
  }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createPlayer', () => {
  it('loops over the frames at their pace', async () => {
    const s = source(3)
    const player = createPlayer(s)
    player.play()
    await vi.advanceTimersByTimeAsync(350)
    expect(s.shown).toEqual([0, 1, 2, 0])
    player.pause()
    await vi.advanceTimersByTimeAsync(1000)
    expect(s.shown).toEqual([0, 1, 2, 0])
  })

  it('tells when it plays and when it stops', async () => {
    const states: boolean[] = []
    const player = createPlayer(source(2), (on) => states.push(on))
    player.play()
    player.play() // déjà en lecture
    player.pause()
    expect(states).toEqual([true, false])
  })

  it('does not play a single frame', () => {
    const states: boolean[] = []
    createPlayer(source(1), (on) => states.push(on)).play()
    expect(states).toEqual([])
  })

  it('stops on the frame it seeks', async () => {
    const s = source(4)
    const player = createPlayer(s)
    player.play()
    await player.seek(2)
    await vi.advanceTimersByTimeAsync(1000)
    expect(s.shown.at(-1)).toBe(2)
  })

  it('records every frame in order, then plays again', async () => {
    const s = source(3)
    const states: boolean[] = []
    const player = createPlayer(s, (on) => states.push(on))
    player.play()
    const grabbed = await player.record(async (i) => `frame ${i}`)
    expect(grabbed).toEqual(['frame 0', 'frame 1', 'frame 2'])
    expect(states).toEqual([true, false, true])
    player.pause()
  })

  it('does not wait forever for a frame that never comes', async () => {
    const player = createPlayer(source(2, new Set([1])))
    const done = player.record(async (i) => i)
    await vi.advanceTimersByTimeAsync(FRAME_WAIT)
    await expect(done).resolves.toEqual([0, 1])
  })
})

describe('playerIn', () => {
  it('finds the player mounted inside an element', () => {
    const card = document.createElement('div')
    const block = card.appendChild(document.createElement('div'))
    const player = createPlayer(source(2))
    players.set(block, player)
    expect(playerIn(card)).toBe(player)
    expect(playerIn(document.createElement('div'))).toBeNull()
    players.delete(block)
  })
})

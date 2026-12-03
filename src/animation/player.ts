/** La lecture d'une animation dans l'éditeur, et son enregistrement image par image.
 *
 *  Le lecteur ne sait rien de la carte : une source montre l'image `i` (une promesse
 *  tenue quand elle est à l'écran) et dit combien de temps elle dure ; lui en tient la
 *  cadence. Pendant un enregistrement, c'est l'enregistreur qui avance d'une image à
 *  l'autre : la lecture s'arrête, et reprend après. */

export interface FrameSource {
  /** le nombre d'images */
  readonly count: number
  /** affiche l'image `i` : tenue quand elle est à l'écran, prête à être capturée */
  show(i: number): Promise<void>
  /** le temps de l'image `i` à l'écran, en ms */
  delay(i: number): number
}

export interface Player {
  readonly count: number
  delay(i: number): number
  play(): void
  pause(): void
  /** arrête la lecture sur l'image `i` */
  seek(i: number): Promise<void>
  /** Chaque image tour à tour, de la première à la dernière, passée à `grab` une fois
   *  à l'écran ; la lecture reprend ensuite si elle tournait. */
  record<T>(grab: (i: number) => Promise<T>): Promise<T[]>
}

/** Une image n'est pas attendue plus de 10 s : une tuile perdue ne doit bloquer ni la
 *  lecture ni l'enregistrement, qui prennent ce qui est là. */
export const FRAME_WAIT = 10_000

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

export function createPlayer(source: FrameSource, onPlaying: (playing: boolean) => void = () => {}): Player {
  /** chaque lecture a son numéro : une boucle dont le numéro n'est plus le dernier
   *  s'arrête */
  let run = 0
  let playing = false
  let current = 0

  const show = (i: number) => Promise.race([source.show(i), sleep(FRAME_WAIT)])

  function setPlaying(on: boolean) {
    playing = on
    onPlaying(on)
  }

  async function loop(id: number) {
    try {
      while (id === run) {
        await show(current)
        if (id !== run) return
        await sleep(source.delay(current))
        if (id !== run) return
        current = (current + 1) % source.count
      }
    } catch {
      if (id === run) setPlaying(false) // la carte a disparu sous la lecture
    }
  }

  const player: Player = {
    count: source.count,
    delay: (i) => source.delay(i),
    play() {
      if (playing || source.count < 2) return
      setPlaying(true)
      void loop(++run)
    },
    pause() {
      run++
      if (playing) setPlaying(false)
    },
    async seek(i) {
      player.pause()
      current = i
      await show(i)
    },
    async record(grab) {
      const resume = playing
      player.pause()
      const frames = []
      try {
        for (let i = 0; i < source.count; i++) {
          await show(i)
          frames.push(await grab(i))
        }
      } finally {
        if (resume) player.play()
      }
      return frames
    },
  }
  return player
}

/** les lecteurs montés, par élément : la capture d'un flash enregistre celui de son
 *  visuel */
export const players = new Map<HTMLElement, Player>()

/** le premier lecteur monté dans `root` : c'est lui qui rythme le GIF */
export const playerIn = (root: HTMLElement): Player | null =>
  [...players].find(([el]) => root.contains(el))?.[1] ?? null

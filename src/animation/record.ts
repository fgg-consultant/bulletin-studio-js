/** Le GIF d'un flash animé : le visuel entier, capturé à chaque date de son animation.
 *
 *  Pas de second moteur de mise en page : chaque image est la capture du studio, comme
 *  le PNG d'un flash (share.ts) ; entre deux, le lecteur (player.ts) avance la carte à
 *  la date suivante. Le contexte de modern-screenshot sert à toutes les captures : les
 *  polices et les images du visuel ne sont lues qu'une fois. */
import { createContext, destroyContext, domToCanvas } from 'modern-screenshot'
import type { Player } from './player'

export interface RecordOptions {
  /** la définition de l'image : pixels exportés par pixel CSS */
  scale: number
  /** après chaque image capturée */
  onProgress?: (done: number, total: number) => void
}

export async function recordGif(card: HTMLElement, player: Player, opts: RecordOptions): Promise<Blob> {
  const { gifWriter } = await import('./gif')
  const gif = gifWriter()
  const context = await createContext(card, { scale: opts.scale })
  try {
    await player.record(async (i) => {
      const canvas = await domToCanvas(context)
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
      gif.add(pixels, player.delay(i))
      opts.onProgress?.(i + 1, player.count)
    })
  } finally {
    destroyContext(context)
  }
  return gif.finish()
}

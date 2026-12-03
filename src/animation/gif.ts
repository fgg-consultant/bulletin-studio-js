/** Des images en GIF animé qui boucle sans fin : ce que WhatsApp, Facebook ou X montrent
 *  en mouvement, sans lecteur vidéo.
 *
 *  gifenc (5 Ko) : une palette de 256 couleurs par image, calculée sur l'image même —
 *  une image satellite et une carte de pluie n'ont pas les mêmes couleurs, et d'une
 *  date à l'autre les nuages changent. Chaque image est encodée dès qu'elle arrive : le
 *  GIF se construit pendant la capture des suivantes. Chargé à la demande (record.ts) :
 *  seul un flash animé en a besoin. */
import { applyPalette, GIFEncoder, quantize } from 'gifenc'

export interface GifWriter {
  /** une image de plus, affichée `delay` ms */
  add(frame: ImageData, delay: number): void
  finish(): Blob
}

export function gifWriter(): GifWriter {
  const gif = GIFEncoder()
  return {
    add(frame, delay) {
      const palette = quantize(frame.data, 256)
      gif.writeFrame(applyPalette(frame.data, palette), frame.width, frame.height, { palette, delay })
    },
    finish() {
      gif.finish()
      return new Blob([gif.bytes()], { type: 'image/gif' })
    },
  }
}

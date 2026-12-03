/** Les images d'une animation : quelles dates, combien, et combien de temps chacune.
 *
 *  Pur : des listes de dates en entrée, des listes en sortie, sans carte ni appel au
 *  serveur — le bloc (AnimationBlock.vue) et la capture du flash (record.ts) en
 *  dérivent. */

/** Deux images au moins, sans quoi rien ne bouge ; 24 au plus, une journée heure par
 *  heure. La carte charge les tuiles de toutes les dates d'un coup (map.ts), et le GIF
 *  doit rester sous le plafond de téléversement de wagtail (10 Mo par défaut). */
export const MIN_FRAMES = 2
export const MAX_FRAMES = 24
export const DEFAULT_FRAMES = 8

/** le temps de chaque image, en ms, du plus rapide au plus lent */
export const SPEEDS = [200, 400, 700, 1000, 1500] as const
export const DEFAULT_DELAY = 400

/** La dernière image dure plus : c'est la plus récente, celle qu'on lit avant que la
 *  boucle reparte. */
export const HOLD_LAST = 3

export const clampFrames = (n: number) =>
  Number.isFinite(n) ? Math.min(MAX_FRAMES, Math.max(MIN_FRAMES, Math.round(n))) : DEFAULT_FRAMES

/** Les `count` dates qui finissent à `end`, de la plus ancienne à la plus récente.
 *  `available` est triée, comme wms.ts et layers.ts la rendent. Une fin qu'elle n'a pas
 *  (null, ou une date que le service a retirée depuis) : sa plus récente. Moins de dates
 *  que demandé : toutes. */
export function stepsEndingAt(available: string[], end: string | null, count: number): string[] {
  const at = end === null ? -1 : available.indexOf(end)
  const last = at >= 0 ? at : available.length - 1
  return available.slice(Math.max(0, last - clampFrames(count) + 1), last + 1)
}

/** le temps de chaque image, en ms, la dernière tenue plus longtemps */
export const frameDelays = (count: number, delay: number): number[] =>
  Array.from({ length: count }, (_, i) => (i === count - 1 ? delay * HOLD_LAST : delay))

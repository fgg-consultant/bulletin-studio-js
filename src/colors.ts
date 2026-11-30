/** la couleur de l'en-tête d'un bulletin qui n'en a pas choisi d'autre */
export const HEADER_BG = '#175243'

/** Une couleur foncée (#rrggbb), sur laquelle on écrit en blanc : la règle de l'en-tête,
 *  que le pied du PDF suit aussi. */
export function isDark(hex: string): boolean {
  const [r = 0, g = 0, b = 0] = (hex.match(/\w\w/g) ?? []).map((h) => parseInt(h, 16))
  return r * 0.299 + g * 0.587 + b * 0.114 < 140
}

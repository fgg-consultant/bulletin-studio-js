/** la couleur de l'en-tête d'un bulletin qui n'en a pas choisi d'autre */
export const HEADER_BG = '#175243'

/** un en-tête sans couleur (un bulletin seulement) : son texte sur la page, ou sur sa
 *  photo sans voile */
export const TRANSPARENT = 'transparent'

/** le pied du PDF sous un en-tête sans couleur : un gris clair plutôt qu'une couleur que
 *  le bulletin n'a pas choisie */
const FOOTER_PLAIN = '#f1f5f9'

/** Une couleur foncée (#rrggbb), sur laquelle on écrit en blanc : la règle de l'en-tête,
 *  que le pied du PDF suit aussi. */
export function isDark(hex: string): boolean {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return false
  const [r = 0, g = 0, b = 0] = (hex.match(/[0-9a-f]{2}/gi) ?? []).map((h) => parseInt(h, 16))
  return r * 0.299 + g * 0.587 + b * 0.114 < 140
}

/** le texte d'un en-tête est blanc sur une couleur foncée, et sur une photo sans voile */
export const headerDark = (bg: string, photo: boolean) => (bg === TRANSPARENT ? photo : isDark(bg))

/** la couleur du pied du PDF : celle de l'en-tête du bulletin, s'il en a une */
export const footerColor = (bg: string | undefined) =>
  bg === undefined ? HEADER_BG : bg === TRANSPARENT ? FOOTER_PLAIN : bg

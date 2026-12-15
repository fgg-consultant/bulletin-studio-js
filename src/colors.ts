/** la couleur de l'en-tête d'un bulletin qui n'en a pas choisi d'autre */
export const HEADER_BG = '#175243'

/** un en-tête sans couleur (un bulletin seulement) : son texte sur la page, ou sur sa
 *  photo sans voile */
export const TRANSPARENT = 'transparent'

/** le pied du PDF sous un en-tête sans couleur : un gris clair plutôt qu'une couleur que
 *  le bulletin n'a pas choisie */
const FOOTER_PLAIN = '#f1f5f9'

const WHITE = '#ffffff'

/** les trois composantes d'une couleur #rrggbb, de 0 à 255 ; null pour ce qui n'en est pas une */
function channels(hex: string): number[] | null {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return null
  return (hex.match(/[0-9a-f]{2}/gi) ?? []).map((h) => parseInt(h, 16))
}

/** Une couleur foncée (#rrggbb), sur laquelle on écrit en blanc : la règle de l'en-tête
 *  pour une couleur hors de la palette. */
export function isDark(hex: string): boolean {
  const [r = 0, g = 0, b = 0] = channels(hex) ?? [255, 255, 255]
  return r * 0.299 + g * 0.587 + b * 0.114 < 140
}

/** `a` mêlée de `b` dans la proportion `t` (0 : `a`, 1 : `b`) */
function mix(a: string, b: string, t: number): string {
  const x = channels(a) ?? [0, 0, 0]
  const y = channels(b) ?? [0, 0, 0]
  return `#${x.map((v, i) => Math.round(v + ((y[i] ?? 0) - v) * t).toString(16).padStart(2, '0')).join('')}`
}

/** La luminance relative d'une couleur #rrggbb (WCAG 2) ; 1 pour ce qui n'en est pas une,
 *  qu'aucun contraste ne signale alors. */
function luminance(hex: string): number {
  const c = channels(hex)
  if (!c) return 1
  const [r = 0, g = 0, b = 0] = c.map((v) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** le contraste de deux couleurs #rrggbb, de 1 à 21 (WCAG 2) */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Le contraste d'une couleur de texte sur le blanc de la page : sous 3, un chiffre en
 *  gras se lit mal. */
export const contrastOnWhite = (hex: string) => contrast(hex, WHITE)

/** les couleurs du texte d'un en-tête */
export interface HeaderInk {
  /** son titre, sa première ligne et ses badges */
  title: string
  /** son résumé, un ton plus doux */
  sub: string
}

/** Le texte d'un en-tête suit son fond. Sur une couleur de la palette, les couleurs qui
 *  vont avec (la proposition de décembre 2026 : du blanc et un pâle de sa teinte sur une
 *  foncée, une encre foncée de sa teinte sur une claire, le bleu océan sur la page sans
 *  fond) ; sur une autre, la règle : du blanc et un pâle de la couleur sur une foncée,
 *  l'ardoise sinon. Sur une photo sans voile, du blanc, qu'une ombre détache
 *  (content.css). */
export function headerInk(bg: string, photo = false): HeaderInk {
  if (bg === TRANSPARENT && photo) return { title: WHITE, sub: WHITE }
  const c = paletteColor(bg)
  if (c) return { title: c.ink, sub: c.sub }
  return isDark(bg) ? { title: WHITE, sub: mix(bg, WHITE, 0.85) } : { title: '#0f172a', sub: '#334155' }
}

/** un en-tête écrit en clair : son fond est foncé, ou c'est une photo sans voile */
export const headerDark = (bg: string, photo: boolean) => luminance(headerInk(bg, photo).title) > 0.5

/** la couleur du pied du PDF : celle de l'en-tête du bulletin, s'il en a une */
export const footerColor = (bg: string | undefined) =>
  bg === undefined ? HEADER_BG : bg === TRANSPARENT ? FOOTER_PLAIN : bg

/** son texte : celui du titre de l'en-tête, sur la même couleur */
export const footerInk = (bg: string | undefined) => headerInk(footerColor(bg)).title

/** Le contraste du résumé d'un en-tête sur sa couleur, sur la page quand il n'en a pas :
 *  sous 4,5, il se lit mal. */
export const headerContrast = (bg: string) => contrast(headerInk(bg).sub, bg === TRANSPARENT ? WHITE : bg)

/** une couleur de la palette */
export interface PaletteColor {
  /** son nom dans les catalogues */
  id: string
  /** #rrggbb, ou TRANSPARENT */
  hex: string
  /** le texte qui va avec (HeaderInk) : le titre… */
  ink: string
  /** …et le résumé */
  sub: string
}

/** La palette de la couleur principale (Réglages), d'après l'étude des 30 sites ClimWeb
 *  joignables (décembre 2026) : des bleus et des verts, ceux de leurs thèmes et de leurs
 *  logos, des tons chauds pour les armoiries qui en ont. Trois familles, chacune une
 *  couleur foncée puis une claire ; leurs noms dans les catalogues (`palette.<id>`).
 *  Chacune avec le texte qui va avec, toutes au-dessus de 4,5:1 (WCAG AA) sauf le bleu
 *  des Seychelles, que la proposition garde en blanc comme demandé (2,4:1). */
export const PALETTE: readonly { family: string; colors: readonly PaletteColor[] }[] = [
  {
    family: 'blues',
    colors: [
      { id: 'ocean', hex: '#0c447c', ink: '#ffffff', sub: '#d6e6f5' },
      { id: 'sky', hex: '#e6f1fb', ink: '#0c447c', sub: '#3d5f80' },
      { id: 'atmosphere', hex: '#24609e', ink: '#ffffff', sub: '#dce9f6' },
      { id: 'seychelles', hex: '#3fb1f7', ink: '#ffffff', sub: '#ffffff' },
    ],
  },
  {
    family: 'greens',
    colors: [
      { id: 'deepTeal', hex: '#0e5e66', ink: '#ffffff', sub: '#d2ebec' },
      { id: 'lagoon', hex: '#e2f3f2', ink: '#0e5157', sub: '#3e6669' },
      { id: 'forest', hex: '#1d6447', ink: '#ffffff', sub: '#d5ebdf' },
      { id: 'mint', hex: '#e6f4ec', ink: '#1a5a3f', sub: '#41644f' },
    ],
  },
  {
    family: 'warm',
    colors: [
      { id: 'burntOrange', hex: '#a85a24', ink: '#ffffff', sub: '#fff3ea' },
      { id: 'lightOchre', hex: '#f4e7c5', ink: '#5c4214', sub: '#6b5530' },
      { id: 'darkRed', hex: '#7a2422', ink: '#ffffff', sub: '#f3dadd' },
      { id: 'cloud', hex: '#f3f5f8', ink: '#1f2d3d', sub: '#4f5d6e' },
      { id: 'nearBlack', hex: '#1e2a3a', ink: '#ffffff', sub: '#d5dce4' },
      { id: 'none', hex: TRANSPARENT, ink: '#0c447c', sub: '#3d5f80' },
    ],
  },
]

/** la couleur de la palette qui porte ce code, s'il y en a une */
export const paletteColor = (hex: string): PaletteColor | undefined =>
  PALETTE.flatMap((f) => f.colors).find((c) => c.hex === hex.toLowerCase())

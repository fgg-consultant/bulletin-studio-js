/** L'identité de l'organisation sur l'image d'un flash : ses réglages, que le document
 *  garde (un numéro les reçoit de son modèle), et ce qu'ils montrent. Le logo, le nom
 *  et le drapeau eux-mêmes viennent des réglages climweb > Organisation (`letterhead`),
 *  jamais du document : un changement vaut pour tous les flashs exportés ensuite. */

export interface FlashIdentity {
  logo: boolean
  /** le logo du site, foncé, pour un fond clair ; celui de son pied de page, clair,
   *  pour un fond sombre (une image satellite) */
  logoTone: 'dark' | 'light'
  flag: boolean
  /** sur une barre blanche au-dessus de l'image, ou posés sur l'image, qui prend alors
   *  le carré entier */
  placement: 'bar' | 'overlay'
}

/** ce que montraient les flashs avant leurs réglages : tout, sur une barre blanche */
export const DEFAULT_IDENTITY: FlashIdentity = { logo: true, logoTone: 'dark', flag: true, placement: 'bar' }

/** Les réglages d'un document, complétés : un document d'avant eux, ou d'avant l'un
 *  d'eux, garde ce qu'il montrait. */
export function identityOf(stored: Partial<FlashIdentity> | null | undefined): FlashIdentity {
  const s = stored ?? {}
  return {
    logo: typeof s.logo === 'boolean' ? s.logo : DEFAULT_IDENTITY.logo,
    logoTone: s.logoTone === 'light' ? 'light' : 'dark',
    flag: typeof s.flag === 'boolean' ? s.flag : DEFAULT_IDENTITY.flag,
    placement: s.placement === 'overlay' ? 'overlay' : 'bar',
  }
}

export interface Letterhead {
  logo: string
  logoLight: string
  flag: string
  text: string
}

/** Ce que l'identité montre : le logo choisi (l'autre quand le site n'a que lui), le nom
 *  de l'organisation à la place d'un logo qu'elle n'a pas, le drapeau. */
export function shownIdentity(identity: FlashIdentity, letterhead: Letterhead) {
  const [wanted, other] =
    identity.logoTone === 'light' ? [letterhead.logoLight, letterhead.logo] : [letterhead.logo, letterhead.logoLight]
  const logo = identity.logo ? wanted || other || null : null
  const name = identity.logo && !letterhead.logo && !letterhead.logoLight ? letterhead.text || null : null
  const flag = identity.flag ? letterhead.flag || null : null
  return { logo, light: !!logo && logo === letterhead.logoLight, name, flag, any: !!(logo || name || flag) }
}

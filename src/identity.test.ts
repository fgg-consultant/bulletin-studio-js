import { describe, expect, it } from 'vitest'
import { DEFAULT_IDENTITY, identityOf, shownIdentity } from './identity'

const site = { logo: '/logo.png', logoLight: '/logo-light.png', flag: '/flag.png', text: 'Météo' }

describe('flash identity', () => {
  it('keeps what a flash showed before its settings: all of it, on a bar', () => {
    expect(identityOf(undefined)).toEqual(DEFAULT_IDENTITY)
    expect(DEFAULT_IDENTITY).toEqual({ logo: true, logoTone: 'dark', flag: true, placement: 'bar' })
    expect(identityOf({ flag: false })).toEqual({ ...DEFAULT_IDENTITY, flag: false })
    expect(identityOf({ logoTone: 'grey' as 'dark', placement: 'top' as 'bar' })).toEqual(DEFAULT_IDENTITY)
  })

  it('shows the logo of the tone chosen, the other when the site has only it', () => {
    expect(shownIdentity(DEFAULT_IDENTITY, site)).toEqual({ logo: '/logo.png', light: false, name: null, flag: '/flag.png', any: true })
    const light = { ...DEFAULT_IDENTITY, logoTone: 'light' as const }
    expect(shownIdentity(light, site)).toMatchObject({ logo: '/logo-light.png', light: true })
    expect(shownIdentity(light, { ...site, logoLight: '' })).toMatchObject({ logo: '/logo.png', light: false })
    expect(shownIdentity(DEFAULT_IDENTITY, { ...site, logo: '' })).toMatchObject({ logo: '/logo-light.png', light: true })
  })

  it('names the organisation when it has no logo, and shows nothing it was told not to', () => {
    const bare = { ...site, logo: '', logoLight: '' }
    expect(shownIdentity(DEFAULT_IDENTITY, bare)).toMatchObject({ logo: null, name: 'Météo' })
    expect(shownIdentity({ ...DEFAULT_IDENTITY, logo: false }, bare)).toMatchObject({ name: null, any: true })
    expect(shownIdentity({ ...DEFAULT_IDENTITY, logo: false, flag: false }, site).any).toBe(false)
    expect(shownIdentity(DEFAULT_IDENTITY, { ...site, flag: '' }).flag).toBeNull()
  })
})

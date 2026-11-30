import { describe, expect, it } from 'vitest'
import { shortUrl } from './links'

describe('shortUrl', () => {
  it('écrit une adresse comme sur papier', () => {
    expect(shortUrl('https://www.facebook.com/meteoburkina/')).toBe('facebook.com/meteoburkina')
    expect(shortUrl('https://x.com/meteo')).toBe('x.com/meteo')
    expect(shortUrl('https://meteoburkina.bf/')).toBe('meteoburkina.bf')
    expect(shortUrl('http://localhost:8010/')).toBe('localhost:8010')
  })

  it('garde ce qui désigne le compte', () => {
    expect(shortUrl('https://www.youtube.com/@meteo')).toBe('youtube.com/@meteo')
    expect(shortUrl('https://www.youtube.com/channel/UC123?sub=1')).toBe('youtube.com/channel/UC123?sub=1')
    expect(shortUrl('https://wa.me/22625000000')).toBe('wa.me/22625000000')
  })

  it('décode les caractères accentués', () => {
    expect(shortUrl('https://example.org/m%C3%A9t%C3%A9o')).toBe('example.org/météo')
    expect(shortUrl('https://example.org/%E0%A4%A')).toBe('example.org/%E0%A4%A')
  })

  it("rend tel quel ce qui n'est pas une adresse", () => {
    expect(shortUrl('facebook.com/meteo')).toBe('facebook.com/meteo')
  })
})

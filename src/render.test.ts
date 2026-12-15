import { describe, expect, it } from 'vitest'
import { footerColor, footerInk, HEADER_BG, headerDark, headerInk, isDark } from './colors'
import { renderHtml } from './render'
import type { HeaderBlock } from './types'

const header = (over: Partial<HeaderBlock> = {}): HeaderBlock => ({
  id: 'h', type: 'header', eyebrow: '', title: 'Dekadal bulletin', subtitle: '', badges: [], bg: '#175243', image: null,
  ...over,
})

describe('header', () => {
  it('is its colour alone without a photo', () => {
    const html = renderHtml([header()])
    expect(html).toContain(`style="background-color:#175243;color:#ffffff;--bs-sub:${headerInk('#175243').sub}"`)
    expect(html).not.toContain('<img')
    expect(html).not.toContain('bs-header-photo')
  })

  it('lies on its photo, under its colour, the photo saying nothing the title does not', () => {
    const html = renderHtml([header({ image: { id: 7, src: '/media/images/field.width-1600.png' } })])
    expect(html).toMatch(/^<div class="bs-header bs-header-ink bs-header-dark bs-header-photo" style="background-color:#175243;/)
    expect(html).toContain('<img class="bs-header-image" src="/media/images/field.width-1600.png" alt="">')
  })

  it('opens on its first line, unless the author hid it: its text stays in the document', () => {
    const shown = renderHtml([header({ eyebrow: 'Agrometeorology' })])
    expect(shown).toContain('<span class="bs-eyebrow">Agrometeorology</span><h1 class="bs-header-title">')
    const hidden = header({ eyebrow: 'Agrometeorology', hideEyebrow: true })
    expect(renderHtml([hidden])).not.toContain('bs-eyebrow')
    expect(renderHtml([hidden])).toContain('<h1 class="bs-header-title">Dekadal bulletin</h1>')
    expect(hidden.eyebrow).toBe('Agrometeorology')
    expect(renderHtml([header({ eyebrow: 'Agrometeorology', hideEyebrow: false })])).toContain('bs-eyebrow')
  })

  it('reads a document made before photos', () => {
    const { image: _, ...old } = header()
    expect(renderHtml([old as HeaderBlock])).not.toContain('<img')
  })

  it('writes its text in the colours that go with its own', () => {
    expect(renderHtml([header({ bg: '#e6f1fb' })])).toMatch(
      /^<div class="bs-header bs-header-ink bs-header-light" style="background-color:#e6f1fb;color:#0c447c;--bs-sub:#3d5f80">/,
    )
    // the Seychelles blue is light, but its text white
    expect(renderHtml([header({ bg: '#3fb1f7' })])).toContain('bs-header-dark" style="background-color:#3fb1f7;color:#ffffff;--bs-sub:#ffffff"')
  })

  it('without colour, writes ocean blue on the page, white on its photo with no veil', () => {
    expect(renderHtml([header({ bg: 'transparent' })])).toMatch(
      /^<div class="bs-header bs-header-ink bs-header-light bs-header-bare" style="background-color:transparent;color:#0c447c;--bs-sub:#3d5f80">/,
    )
    const photo = renderHtml([header({ bg: 'transparent', image: { id: 7, src: '/media/images/sky.png' } })])
    expect(photo).toMatch(
      /^<div class="bs-header bs-header-ink bs-header-dark bs-header-photo bs-header-bare" style="background-color:transparent;color:#ffffff;--bs-sub:#ffffff">/,
    )
  })
})

describe('header colours', () => {
  it('writes white on a dark colour, and on a photo without veil', () => {
    expect(isDark('#175243')).toBe(true)
    expect(isDark('#f1f5f9')).toBe(false)
    expect(isDark('transparent')).toBe(false)
    expect(headerDark('transparent', false)).toBe(false)
    expect(headerDark('transparent', true)).toBe(true)
    expect(headerDark('#f1f5f9', true)).toBe(false)
    expect(headerDark('#3fb1f7', false)).toBe(true) // light, but paired with white
  })

  it('gives the PDF footer the header’s colour, a light grey under a header without one', () => {
    expect(footerColor('#7f1d1d')).toBe('#7f1d1d')
    expect(footerColor(undefined)).toBe(HEADER_BG)
    expect(footerColor('transparent')).toBe('#f1f5f9')
  })

  it('writes the PDF footer in the header title’s colour', () => {
    expect(footerInk('#e6f4ec')).toBe('#1a5a3f') // mint: its green ink
    expect(footerInk('#7f1d1d')).toBe('#ffffff')
    expect(footerInk('transparent')).toBe('#0f172a') // the light grey
  })
})

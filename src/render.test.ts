import { describe, expect, it } from 'vitest'
import { renderHtml } from './render'
import type { HeaderBlock } from './types'

const header = (over: Partial<HeaderBlock> = {}): HeaderBlock => ({
  id: 'h', type: 'header', eyebrow: '', title: 'Dekadal bulletin', subtitle: '', badges: [], bg: '#175243', image: null,
  ...over,
})

describe('header', () => {
  it('is its colour alone without a photo', () => {
    const html = renderHtml([header()])
    expect(html).toContain('style="background-color:#175243"')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('bs-header-photo')
  })

  it('lies on its photo, under its colour, the photo saying nothing the title does not', () => {
    const html = renderHtml([header({ image: { id: 7, src: '/media/images/field.width-1600.png' } })])
    expect(html).toMatch(/^<div class="bs-header bs-header-dark bs-header-photo" style="background-color:#175243">/)
    expect(html).toContain('<img class="bs-header-image" src="/media/images/field.width-1600.png" alt="">')
  })

  it('reads a document made before photos', () => {
    const { image: _, ...old } = header()
    expect(renderHtml([old as HeaderBlock])).not.toContain('<img')
  })
})

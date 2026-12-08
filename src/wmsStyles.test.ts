import { describe, expect, it } from 'vitest'
import { legendGraphicUrl, readStyles, styleOf, withStyle } from './wmsStyles'

const CAPS = 'https://eccharts.ecmwf.int/wms/?token=public&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities'
const TEMPLATE =
  'https://eccharts.ecmwf.int/wms/?token=public&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=850ws&STYLES=&BBOX={bbox-epsg-3857}&CRS=EPSG:3857&time={time}'

/** un <Layer> nommé `child`, sous un parent qui déclare ses propres styles */
function layerOf(xml: string, name: string): Element {
  const doc = new DOMParser().parseFromString(xml, 'text/xml')
  return [...doc.getElementsByTagName('Layer')].find((l) => l.querySelector(':scope > Name')?.textContent === name)!
}

const legend = (href: string) =>
  `<LegendURL><Format>image/png</Format><OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="${href}"/></LegendURL>`

const XML = `<WMS_Capabilities xmlns="http://www.opengis.net/wms"><Capability><Layer>
  <Name>parent</Name>
  <Style><Name>default</Name><Title>Parent default</Title></Style>
  <Style><Name>inherited</Name></Style>
  <Layer>
    <Name>850ws</Name>
    <Style><Name>sh_red</Name><Title>Contour shade, yellow-red</Title>${legend('https://x/legend?styles=sh_red')}</Style>
    <Style><Name>ct_red</Name><Title>Contour, orange-red</Title>${legend('https://x/legend?styles=ct_red')}</Style>
    <Style><Name>ct_red</Name><Title>A second ct_red</Title></Style>
    <Style><Name>default</Name></Style>
  </Layer>
</Layer></Capability></WMS_Capabilities>`

describe('readStyles', () => {
  const styles = readStyles(layerOf(XML, '850ws'), '850ws', CAPS)

  it('lists the layer’s styles first, the default one leading, each name once', () => {
    expect(styles.map((s) => s.name)).toEqual(['sh_red', 'ct_red', 'default', 'inherited'])
    expect(styles[1]).toEqual({ name: 'ct_red', title: 'Contour, orange-red', legendUrl: 'https://x/legend?styles=ct_red' })
  })

  it('titles a style by its name, and asks GetLegendGraphic for a legend the service does not declare', () => {
    const inherited = styles.at(-1)!
    expect(inherited.title).toBe('inherited')
    const url = new URL(inherited.legendUrl)
    expect(url.searchParams.get('REQUEST')).toBe('GetLegendGraphic')
    expect(url.searchParams.get('LAYER')).toBe('850ws')
    expect(url.searchParams.get('STYLE')).toBe('inherited')
  })
})

describe('legendGraphicUrl', () => {
  it('keeps the service’s own parameters, and replaces the request', () => {
    const url = new URL(legendGraphicUrl(CAPS, 'msg_iodc:rgb_convection', 'night'))
    expect(url.origin + url.pathname).toBe('https://eccharts.ecmwf.int/wms/')
    expect(url.searchParams.get('token')).toBe('public')
    expect(url.searchParams.getAll('REQUEST')).toEqual(['GetLegendGraphic'])
    expect(url.searchParams.get('LAYER')).toBe('msg_iodc:rgb_convection')
    expect(url.searchParams.get('FORMAT')).toBe('image/png')
  })
})

describe('styleOf and withStyle', () => {
  it('reads the default style from an empty STYLES', () => {
    expect(styleOf(TEMPLATE)).toBe('')
  })

  it('writes a style in place, leaving the placeholders alone', () => {
    const styled = withStyle(TEMPLATE, 'ct_red_i5')
    expect(styled).toBe(TEMPLATE.replace('STYLES=', 'STYLES=ct_red_i5'))
    expect(styleOf(styled)).toBe('ct_red_i5')
    expect(withStyle(styled, '')).toBe(TEMPLATE)
  })

  it('encodes what needs it, and adds STYLES to a template without it', () => {
    const styled = withStyle('https://x/wms?LAYERS=a&BBOX={bbox-epsg-3857}', 'night colours')
    expect(styled).toBe('https://x/wms?LAYERS=a&BBOX={bbox-epsg-3857}&STYLES=night%20colours')
    expect(styleOf(styled)).toBe('night colours')
    expect(styleOf('https://x/wms?styles=raw+name')).toBe('raw name')
  })
})

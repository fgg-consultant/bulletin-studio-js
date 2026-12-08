/** Un bloc animation neuf, tel que la palette et les départs de flash le posent : sans
 *  couche encore, les plus récentes dates à venir, la vitesse et le fond par défaut. */
import { settings } from '../settings'
import type { AnimationBlock } from '../types'
import { DEFAULT_DELAY, DEFAULT_FRAMES } from './steps'

export const newAnimation = (id: string, suggest?: 'satellite'): AnimationBlock => ({
  id,
  type: 'animation',
  layerId: null,
  layerTitle: '',
  tiles: null,
  frames: DEFAULT_FRAMES,
  latest: true,
  times: [],
  delay: DEFAULT_DELAY,
  bounds: null,
  basemap: settings.defaults.basemap,
  ...(suggest && { suggest }),
})

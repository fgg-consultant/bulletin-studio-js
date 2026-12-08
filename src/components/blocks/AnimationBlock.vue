<script setup lang="ts">
/** Une animation : une couche du catalogue, ses dates l'une après l'autre, en boucle.
 *
 *  Réservée aux flashs (Sidebar.vue). À l'export, le lecteur avance la carte d'une date
 *  à la suivante, et chaque image du GIF est le carré entier (animation/record.ts) : le
 *  bloc n'a pas d'image à lui, le document ne garde que la recette (types.ts).
 *
 *  Toutes les dates sont chargées d'emblée, une couche chacune (map.ts) : la boucle
 *  part une fois tout là, et chaque image est complète. La date de l'image est écrite
 *  dessus : une animation sans elle ne se lit pas. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Film, Satellite } from 'lucide-vue-next'
import type * as api from '../../api'
import { createPlayer, players, type Player } from '../../animation/player'
import { frameDelays, MIN_FRAMES, stepsEndingAt } from '../../animation/steps'
import { locale, t } from '../../i18n'
import { findLayer, layerData, mapConfig } from '../../layers'
import { MAP_HEIGHTS, mountMap, type MountedMap } from '../../map'
import { FLASH_PIXEL_RATIO } from '../../share'
import { doc, ui } from '../../store'
import type { AnimationBlock } from '../../types'
import { timeLabel } from '../../wms'
import type { WmsStyle } from '../../wmsStyles'
import AnimationSettings from '../AnimationSettings.vue'
import LayerPicker from '../LayerPicker.vue'

const props = defineProps<{ block: AnimationBlock; selected: boolean }>()

const flash = computed(() => doc.kind === 'flash')
/** le fond d'un flash : ses réglages passent sous le carré (FlashCanvas.vue) */
const backdrop = computed(() => ui.backdropId === props.block.id)

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLElement | null>(null)
const config = shallowRef<api.MapConfig | null>(null)
/** après « Changer de couche » : la liste d'emblée, sans repasser par l'invite */
const changing = ref(false)

// ---- les dates ----

/** celles que le service offre, triées ; lues à la demande, jamais gardées */
const available = ref<string[]>([])
/** sa date par défaut : la fin des « plus récentes » */
const current = ref<string | null>(null)
/** les styles de la couche, lus avec ses dates ; le choisi est dans `tiles` */
const styles = ref<WmsStyle[]>([])
const reading = ref(false)

/** Choisir une couche : ses tuiles, et ses dates les plus récentes. Une couche d'une
 *  seule date ne s'anime pas. */
async function pick(layer: api.GeoLayer) {
  const [data, cfg] = await Promise.all([layerData(layer), mapConfig()])
  if (data.times.length < MIN_FRAMES) throw new Error(t('animation.notTemporal'))
  config.value = cfg
  available.value = data.times
  current.value = data.current
  styles.value = data.styles
  props.block.layerId = layer.id
  props.block.layerTitle = layer.name
  props.block.tiles = data.tiles
  props.block.latest = true
  props.block.times = stepsEndingAt(data.times, data.current, props.block.frames)
  props.block.bounds = props.block.bounds ?? cfg.bounds ?? null
  changing.value = false
}

/** Les dates du service, pour en choisir d'autres. `refresh` : un brouillon qui suit les
 *  plus récentes prend celles du jour — un numéro fait d'un modèle, un flash rouvert le
 *  lendemain. Un flash en ligne garde les siennes : le rouvrir ne le modifie pas. */
async function readTimes(refresh: boolean) {
  reading.value = true
  try {
    const layer = props.block.layerId ? await findLayer(props.block.layerId) : null
    if (!layer) return
    const data = await layerData(layer)
    available.value = data.times
    current.value = data.current
    styles.value = data.styles
    if (!refresh || !props.block.latest) return
    const times = stepsEndingAt(data.times, data.current, props.block.frames)
    if (times.length >= MIN_FRAMES && times.join() !== props.block.times.join()) props.block.times = times
  } catch {
    // le service ne répond pas : les dates figées restent, et se rejouent
  } finally {
    reading.value = false
  }
}

onMounted(() => props.block.tiles && props.block.latest && !doc.live && readTimes(true))

watch(
  () => props.selected,
  (on) => on && props.block.layerId && !available.value.length && readTimes(false),
)

// ---- la carte et sa lecture ----

/** l'image à l'écran */
const frame = ref(0)
/** la première image est dessinée ; avant, l'invite « chargement » */
const ready = ref(false)
const playing = ref(false)

let map: MountedMap | null = null
let player: Player | null = null

const delays = computed(() => frameDelays(props.block.times.length, props.block.delay))
const label = computed(() => {
  const time = props.block.times[frame.value]
  return time ? timeLabel(time, locale) : ''
})
const progress = computed(() => `${((frame.value + 1) / Math.max(1, props.block.times.length)) * 100}%`)

function stop() {
  player?.pause()
  if (root.value) players.delete(root.value)
  player = null
  map?.destroy()
  map = null
  ready.value = false
  playing.value = false
}

/** une carte, une couche par date ; son lecteur part aussitôt, et la capture du flash le
 *  trouve (player.ts) */
function draw() {
  stop()
  const times = [...props.block.times]
  if (!canvas.value || !root.value || !props.block.tiles || times.length < MIN_FRAMES) return
  const mounted = mountMap(
    canvas.value,
    {
      tiles: props.block.tiles,
      time: null,
      frames: times,
      bounds: props.block.bounds,
      boundaryTiles: config.value?.boundaryTilesUrl,
      basemap: props.block.basemap,
    },
    // comme une carte de flash : à la définition de l'image, son cadrage suit l'auteur
    { pixelRatio: FLASH_PIXEL_RATIO, padding: 0, onMove: (bounds: number[]) => (props.block.bounds = bounds) },
  )
  const source = {
    count: times.length,
    delay: (i: number) => delays.value[i] ?? props.block.delay,
    show: async (i: number) => {
      frame.value = i
      await mounted.showFrame(i)
      ready.value = true
      await nextTick() // la date écrite sur l'image est celle de la carte
    },
  }
  map = mounted
  player = createPlayer(source, (on) => (playing.value = on))
  players.set(root.value, player)
  player.play()
}

watch(
  () => [props.block.tiles, props.block.times.join(), props.block.basemap] as const,
  async () => {
    if (props.block.tiles && !config.value) config.value = await mapConfig().catch(() => null)
    draw()
  },
  { immediate: true, flush: 'post' },
)

onBeforeUnmount(stop)

const play = () => player?.play()
const pause = () => player?.pause()
const seek = (i: number) => player?.seek(i)

function changeLayer() {
  stop()
  props.block.tiles = null
  props.block.layerId = null
  available.value = []
  styles.value = []
  changing.value = true
}
</script>

<template>
  <div ref="root">
    <LayerPicker
      v-if="!block.tiles"
      :icon="block.suggest === 'satellite' ? Satellite : Film"
      :label="t(block.suggest === 'satellite' ? 'animation.chooseSatellite' : 'animation.chooseLayer')"
      :select="pick"
      :suggest="block.suggest"
      :immediate="changing"
    />

    <div v-else class="bs-map-frame">
      <!-- hors d'un flash, il ne devrait pas être : la hauteur d'une carte moyenne -->
      <div ref="canvas" class="bs-map w-full rounded" :style="flash ? {} : { height: MAP_HEIGHTS.md }" />
      <p v-if="label" class="bs-anim-time">
        {{ label }}
        <span class="bs-anim-bar"><i :style="{ width: progress }" /></span>
      </p>
      <p v-if="!ready" class="bs-map-state print:hidden">{{ t('animation.loading', { count: block.times.length }) }}</p>
    </div>

    <Teleport defer to="#bs-flash-tools" :disabled="!backdrop">
      <AnimationSettings
        v-if="block.tiles && selected"
        :block="block"
        :available="available"
        :current="current"
        :styles="styles"
        :reading="reading"
        :frame="frame"
        :playing="playing"
        @play="play"
        @pause="pause"
        @seek="seek"
        @change-layer="changeLayer"
      />
    </Teleport>
  </div>
</template>

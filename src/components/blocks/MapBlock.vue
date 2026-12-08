<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { Crop, Layers, Map as MapIcon, RefreshCw, Satellite } from 'lucide-vue-next'
import type * as api from '../../api'
import { basemapOf, BASEMAPS } from '../../basemaps'
import { locale, t } from '../../i18n'
import { findLayer, layerData, legendOf, mapConfig, type LayerData } from '../../layers'
import * as wms from '../../wms'
import { styleOf, withStyle } from '../../wmsStyles'
import { legendHtml, MAP_HEIGHTS, mountMap, tileUrl, type MountedMap } from '../../map'
import { FLASH_PIXEL_RATIO } from '../../share'
import { doc, ui } from '../../store'
import type { MapBlock } from '../../types'
import LayerPicker from '../LayerPicker.vue'
import StylePicker from '../StylePicker.vue'

const props = defineProps<{ block: MapBlock; selected: boolean }>()

/** dans un flash, la carte prend la hauteur que les autres blocs lui laissent (style.css),
 *  et elle est dessinée à la définition de l'image exportée */
const flash = computed(() => doc.kind === 'flash')
/** le fond d'un flash : ses réglages passent sous le carré (FlashCanvas.vue) */
const backdrop = computed(() => ui.backdropId === props.block.id)

const SIZES = ['sm', 'md', 'lg'] as const

/** le fond de la carte, l'un de ceux de la carte d'accueil de climweb ; un fond inconnu
 *  s'affiche et se lit comme le défaut */
const basemap = computed({
  get: () => basemapOf(props.block.basemap).id,
  set: (id: string) => (props.block.basemap = id),
})

const canvas = ref<HTMLElement | null>(null)
const mounted = shallowRef<MountedMap | null>(null)

/** la couche, et ce que son service en dit : ses dates, ses styles. Pas stockés, ils
 *  changent : seuls la date et le style choisis sont figés dans le document. */
const layer = shallowRef<api.GeoLayer | null>(null)
const data = shallowRef<LayerData | null>(null)
const times = computed(() => data.value?.times ?? [])
const styles = computed(() => data.value?.styles ?? [])
const config = shallowRef<api.MapConfig | null>(null)
/** après « Changer de couche » : la liste d'emblée, sans repasser par l'invite */
const changing = ref(false)

/** Choisir une couche fige aussi ses tuiles, sa date et sa légende dans le document ;
 *  son style est celui du service par défaut. */
async function pick(picked: api.GeoLayer) {
  const [read, cfg] = await Promise.all([layerData(picked), mapConfig()])
  config.value = cfg
  layer.value = picked
  data.value = read
  props.block.layerId = picked.id
  props.block.layerTitle = picked.name
  props.block.tiles = read.tiles
  props.block.time = read.current
  props.block.legend = legendOf(picked, read)
  props.block.bounds = props.block.bounds ?? cfg.bounds ?? null
  changing.value = false
}

/** Ses dates et ses styles, redemandés quand l'auteur veut en changer. */
const loading = ref(false)
async function loadLayer() {
  loading.value = true
  try {
    const found = props.block.layerId ? await findLayer(props.block.layerId) : null
    if (!found) return
    data.value = await layerData(found)
    layer.value = found
  } finally {
    loading.value = false
  }
}

/** Un autre style : le gabarit le demande au service, la légende le suit. */
function setStyle(name: string) {
  if (!props.block.tiles || !layer.value || !data.value) return
  props.block.tiles = withStyle(props.block.tiles, name)
  props.block.legend = legendOf(layer.value, data.value, name)
}

/** la date figée reste choisissable même sortie de la liste du service (ses 60
 *  dernières pour un WMS) */
const timeOptions = computed(() =>
  props.block.time && !times.value.includes(props.block.time) ? [props.block.time, ...times.value] : times.value,
)

/** Ce que montre la couche, dit sur la carte (dans l'éditeur seulement) : une carte
 *  sans couleur n'explique pas si le service est lent, s'il a refusé, ou s'il n'a
 *  rien à montrer ici à cette date. */
const layerState = ref<'loading' | 'error' | 'empty' | null>(null)
let slow: ReturnType<typeof setTimeout> | undefined
function onStatus(status: 'loading' | 'ready' | 'error') {
  clearTimeout(slow)
  // pas pour un déplacement que les tuiles suivent aussitôt
  if (status === 'loading') slow = setTimeout(() => (layerState.value = 'loading'), 800)
  else if (status === 'error') layerState.value = 'error'
  else checkBlank()
}

/** Une image WMS vide sur la vue entière : la couche n'a rien ici à cette date. Une
 *  requête par vue, pas par tuile ; la réponse est gardée pour la vue. */
const blank = new Map<string, Promise<boolean | null>>()
async function checkBlank() {
  const view = mounted.value?.bounds()
  const tiles = props.block.tiles
  if (!view || !tiles?.includes('{bbox-epsg-3857}')) return (layerState.value = null)
  const url = tileUrl({ tiles, time: props.block.time, bounds: null }).replace('{bbox-epsg-3857}', wms.bbox3857(view))
  if (!blank.has(url)) blank.set(url, wms.isBlank(url))
  const empty = await blank.get(url)
  // une vue plus récente a pu répondre entre-temps
  if (mounted.value?.bounds()?.join() === view.join() && props.block.tiles === tiles)
    layerState.value = empty ? 'empty' : null
}

function draw() {
  mounted.value?.destroy()
  mounted.value = null
  clearTimeout(slow)
  layerState.value = null
  if (!canvas.value || !props.block.tiles) return
  mounted.value = mountMap(
    canvas.value,
    {
      tiles: props.block.tiles,
      time: props.block.time,
      bounds: props.block.bounds,
      boundaryTiles: config.value?.boundaryTilesUrl,
      basemap: props.block.basemap,
    },
    // un flash exporte ce que l'on voit : son cadrage suit l'auteur, sans « Cadrer ici »
    {
      onStatus,
      ...(flash.value
        ? { pixelRatio: FLASH_PIXEL_RATIO, padding: 0, onMove: (bounds: number[]) => (props.block.bounds = bounds) }
        : {}),
    },
  )
}

watch(
  () => [props.block.tiles, props.block.time, props.block.height, props.block.basemap] as const,
  async () => {
    if (props.block.tiles && !config.value) config.value = await mapConfig()
    draw()
  },
  { immediate: true, flush: 'post' },
)

watch(
  () => props.selected,
  (on) => {
    if (!on) return
    if (props.block.layerId && !data.value) loadLayer().catch(() => {})
  },
)

/** Fige le cadrage courant : sans lui, un bulletin publié s'ouvre sur le cadrage
 *  par défaut du site plutôt que sur la zone que l'auteur a choisie. */
function frame() {
  props.block.bounds = mounted.value?.bounds() ?? null
}

onBeforeUnmount(() => {
  clearTimeout(slow)
  mounted.value?.destroy()
})
</script>

<template>
  <div>
    <LayerPicker
      v-if="!block.tiles"
      :icon="block.suggest === 'satellite' ? Satellite : MapIcon"
      :label="t(block.suggest === 'satellite' ? 'map.chooseSatellite' : 'map.chooseLayer')"
      :select="pick"
      :suggest="block.suggest"
      :immediate="changing"
    />

    <template v-else>
      <div class="bs-map-frame">
        <div ref="canvas" class="bs-map w-full rounded" :style="flash ? {} : { height: MAP_HEIGHTS[block.height] }" />
        <!-- pas de légende sur l'image d'un flash : le post dit ce que montre la carte -->
        <div v-if="block.legend && !flash" class="bs-legend-host" v-html="legendHtml(block.legend)" />
        <p v-if="layerState" class="bs-map-state print:hidden" :class="{ 'bs-map-state-error': layerState === 'error' }">
          {{ layerState === 'loading' ? t('map.layerLoading') : layerState === 'empty' ? t('map.layerEmpty') : t('map.layerError') }}
        </p>
      </div>
    </template>

    <Teleport defer to="#bs-flash-tools" :disabled="!backdrop">
      <div v-if="block.tiles && selected" class="mt-2 flex flex-col gap-2" @click.stop>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-medium text-slate-600">{{ block.layerTitle }}</span>
          <select
            v-if="times.length"
            v-model="block.time"
            class="rounded border border-slate-200 py-1 ps-2 pe-7 text-xs focus:outline-1 focus:outline-sky-600"
            :aria-label="t('map.date')"
          >
            <option v-for="ts in timeOptions" :key="ts" :value="ts">{{ wms.timeLabel(ts, locale) }}</option>
          </select>
          <span v-else-if="loading" class="text-xs text-slate-400">{{ t('map.loading') }}</span>
          <label class="flex items-center gap-1 text-slate-500" :title="t('map.basemap')">
            <Layers :size="12" aria-hidden="true" />
            <select
              v-model="basemap"
              class="rounded border border-slate-200 py-1 ps-2 pe-7 text-xs text-slate-800 focus:outline-1 focus:outline-sky-600"
              :aria-label="t('map.basemap')"
            >
              <option v-for="b in BASEMAPS" :key="b.id" :value="b.id">{{ t(`basemaps.${b.label}`) }}</option>
            </select>
          </label>
          <div v-if="!flash" class="flex rounded border border-slate-200 p-0.5">
            <button
              v-for="sz in SIZES"
              :key="sz"
              class="rounded px-2 py-0.5 text-[10px] font-semibold"
              :class="block.height === sz ? 'bg-sky-50 text-sky-700' : 'text-slate-400 hover:text-slate-600'"
              @click="block.height = sz"
            >
              {{ sz.toUpperCase() }}
            </button>
          </div>
          <button
            v-if="!flash"
            class="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
            :title="t('map.frameHint')"
            @click="frame"
          >
            <Crop :size="12" /> {{ t('map.frame') }}
          </button>
          <button
            class="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
            @click="((block.tiles = null), (block.layerId = null), (changing = true))"
          >
            <RefreshCw :size="12" /> {{ t('map.changeLayer') }}
          </button>
        </div>
        <StylePicker v-if="styles.length > 1" :styles="styles" :value="styleOf(block.tiles)" @select="setStyle" />
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
/** Les réglages d'une animation, sous le carré du flash : quelles dates (la dernière
 *  image, combien d'images), à quelle vitesse, sur quel fond, dans quel style ; et la
 *  lecture. Les dates de l'animation sont listées : un clic arrête la lecture sur la
 *  sienne. */
import { computed } from 'vue'
import { Layers, Pause, Play, RefreshCw } from 'lucide-vue-next'
import { clampFrames, MAX_FRAMES, MIN_FRAMES, SPEEDS, stepsEndingAt } from '../animation/steps'
import { basemapOf, BASEMAPS } from '../basemaps'
import { locale, t } from '../i18n'
import type { AnimationBlock } from '../types'
import { stepLabels, timeLabel } from '../wms'
import { styleOf, withStyle, type WmsStyle } from '../wmsStyles'
import StylePicker from './StylePicker.vue'

const props = defineProps<{
  block: AnimationBlock
  /** les dates du service, triées ; vide tant qu'elles ne sont pas lues */
  available: string[]
  /** sa date par défaut : la fin des « plus récentes » */
  current: string | null
  /** ceux de la couche, lus avec ses dates */
  styles: WmsStyle[]
  reading: boolean
  /** l'image à l'écran */
  frame: number
  playing: boolean
}>()

const emit = defineEmits<{ play: []; pause: []; seek: [frame: number]; changeLayer: [] }>()

/** les dates de l'animation : `count` images jusqu'à `end`, ou jusqu'à la date par
 *  défaut du service */
function resolve(end: string | null, count: number) {
  props.block.frames = clampFrames(count)
  props.block.times = stepsEndingAt(props.available, end ?? props.current, props.block.frames)
}

/** la dernière image ; null : les plus récentes, relues à chaque ouverture d'un
 *  brouillon */
const end = computed({
  get: () => (props.block.latest ? null : (props.block.times.at(-1) ?? null)),
  set: (value: string | null) => {
    props.block.latest = value === null
    resolve(value, props.block.frames)
  },
})
const count = computed({
  get: () => props.block.frames,
  set: (n: number) => resolve(end.value, n),
})

/** les fins possibles, la plus récente d'abord ; la fin figée reste choisissable même
 *  sortie de la liste du service */
const ends = computed(() => {
  const last = props.block.times.at(-1)
  const list = last && !props.available.includes(last) ? [...props.available, last] : props.available
  return [...list].reverse()
})
const counts = computed(() => {
  const max = Math.min(MAX_FRAMES, Math.max(props.available.length, props.block.frames))
  return Array.from({ length: max - MIN_FRAMES + 1 }, (_, i) => MIN_FRAMES + i)
})

const seconds = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
const speedLabel = (ms: number) => t('animation.perImage', { seconds: seconds.format(ms / 1000) })

const labels = computed(() => stepLabels(props.block.times, locale))

/** un autre style : toutes les images se rechargent dans celui-ci */
function setStyle(name: string) {
  if (props.block.tiles) props.block.tiles = withStyle(props.block.tiles, name)
}

const basemap = computed({
  get: () => basemapOf(props.block.basemap).id,
  set: (id: string) => (props.block.basemap = id),
})

const select =
  'rounded border border-slate-200 py-1 ps-2 pe-7 text-xs text-slate-800 focus:outline-1 focus:outline-sky-600 disabled:opacity-50'
</script>

<template>
  <div class="mt-2 flex max-w-[540px] flex-col gap-2" @click.stop>
    <div class="flex flex-wrap items-center gap-2">
      <button
        class="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-700 p-0 text-white hover:bg-sky-800"
        :title="t(playing ? 'animation.pause' : 'animation.play')"
        :aria-label="t(playing ? 'animation.pause' : 'animation.play')"
        @click="playing ? emit('pause') : emit('play')"
      >
        <Pause v-if="playing" :size="13" class="shrink-0" />
        <Play v-else :size="13" class="shrink-0" />
      </button>
      <span class="text-xs font-medium text-slate-600">{{ block.layerTitle }}</span>
      <label class="flex items-center gap-1 text-slate-500" :title="t('map.basemap')">
        <Layers :size="12" aria-hidden="true" />
        <select v-model="basemap" :class="select" :aria-label="t('map.basemap')">
          <option v-for="b in BASEMAPS" :key="b.id" :value="b.id">{{ t(`basemaps.${b.label}`) }}</option>
        </select>
      </label>
      <button
        class="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
        @click="emit('changeLayer')"
      >
        <RefreshCw :size="12" /> {{ t('map.changeLayer') }}
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-600">
      <label class="flex items-center gap-1.5">
        {{ t('animation.end') }}
        <select v-model="end" :class="select" :disabled="!available.length">
          <option :value="null">
            {{ current ? t('animation.latestOn', { date: timeLabel(current, locale) }) : t('animation.latest') }}
          </option>
          <option v-for="v in ends" :key="v" :value="v">{{ timeLabel(v, locale) }}</option>
        </select>
      </label>
      <label class="flex items-center gap-1.5">
        {{ t('animation.frames') }}
        <select v-model.number="count" :class="select" :disabled="!available.length">
          <option v-for="n in counts" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>
      <label class="flex items-center gap-1.5">
        {{ t('animation.speed') }}
        <select v-model.number="block.delay" :class="select">
          <option v-for="ms in SPEEDS" :key="ms" :value="ms">{{ speedLabel(ms) }}</option>
        </select>
      </label>
      <span v-if="reading" class="text-slate-400">{{ t('map.reading') }}</span>
    </div>

    <ol class="flex flex-wrap gap-1" :aria-label="t('animation.steps')">
      <li v-for="(time, i) in block.times" :key="time">
        <button
          class="rounded px-1.5 py-0.5 text-[11px] tabular-nums"
          :class="i === frame ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          :title="timeLabel(time, locale)"
          :aria-current="i === frame ? 'step' : undefined"
          @click="emit('seek', i)"
        >
          {{ labels[i] }}
        </button>
      </li>
    </ol>

    <StylePicker v-if="styles.length > 1" :styles="styles" :value="styleOf(block.tiles ?? '')" @select="setStyle" />
  </div>
</template>

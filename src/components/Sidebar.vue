<script setup lang="ts">
import { computed, nextTick } from 'vue'
import draggable from 'vuedraggable'
import {
  Building2,
  Calendar,
  CloudSun,
  Film,
  Heading1,
  Image as ImageIcon,
  Map as MapIcon,
  Minus,
  MousePointerClick,
  MoveVertical,
  PanelTop,
  Table,
  Type,
} from 'lucide-vue-next'
import { newAnimation } from '../animation/block'
import { hasForecast } from '../api'
import { defaultBadges } from '../fields'
import { forecastBlocks } from '../forecast'
import { t } from '../i18n'
import { headerBg, settings } from '../settings'
import { doc, ui, uid } from '../store'
import CoverSettings from './CoverSettings.vue'
import FlashSettings from './FlashSettings.vue'
import ForecastSettings from './ForecastSettings.vue'
import type { Block, BlockType } from '../types'

interface PaletteItem {
  key: string
  label: string
  type: BlockType
  icon?: unknown
  ratios?: number[]
  create: () => Block
}

const content: PaletteItem[] = [
  {
    key: 'header',
    label: t('sidebar.header'),
    type: 'header',
    icon: PanelTop,
    create: () => ({
      id: uid(),
      type: 'header',
      eyebrow: t('defaults.eyebrow'),
      title: '',
      subtitle: '',
      badges: defaultBadges(uid),
      bg: headerBg(doc.kind),
      image: null,
    }),
  },
  { key: 'heading', label: t('sidebar.heading'), type: 'text', icon: Heading1, create: () => ({ id: uid(), type: 'text', preset: 'heading', state: null }) },
  { key: 'text', label: t('sidebar.text'), type: 'text', icon: Type, create: () => ({ id: uid(), type: 'text', preset: 'text', state: null }) },
  {
    key: 'map',
    label: t('sidebar.map'),
    type: 'map',
    icon: MapIcon,
    create: () => ({
      id: uid(), type: 'map', layerId: null, layerTitle: '', tiles: null,
      time: null, legend: null, bounds: null, height: 'md', basemap: settings.defaults.basemap,
    }),
  },
  { key: 'animation', label: t('sidebar.animation'), type: 'animation', icon: Film, create: () => newAnimation(uid()) },
  // la carte de prévision de climweb et la grille des villes : seulement là où
  // forecastmanager tourne
  ...(hasForecast
    ? [
        {
          key: 'forecast',
          label: t('sidebar.forecast'),
          type: 'forecast',
          icon: CloudSun,
          create: (): Block => ({
            id: uid(), type: 'forecast', preset: 'bulletin', dayOffset: 0,
            src: null, imageId: null, drawn: null, alt: '', caption: '',
          }),
        } satisfies PaletteItem,
        {
          key: 'cities',
          label: t('sidebar.cities'),
          type: 'cities',
          icon: Building2,
          create: (): Block => ({ id: uid(), type: 'cities', dayOffset: 0, cities: null, columns: 2 }),
        } satisfies PaletteItem,
      ]
    : []),
  { key: 'image', label: t('sidebar.image'), type: 'image', icon: ImageIcon, create: () => ({ id: uid(), type: 'image', src: null, alt: '', caption: '' }) },
  { key: 'button', label: t('sidebar.button'), type: 'button', icon: MousePointerClick, create: () => ({ id: uid(), type: 'button', label: t('defaults.button'), href: '', align: 'center' }) },
  {
    key: 'table',
    label: t('sidebar.table'),
    type: 'table',
    icon: Table,
    create: () => ({
      id: uid(),
      type: 'table',
      header: true,
      rows: [
        [1, 2, 3].map((n) => t('defaults.column', { n })),
        ['', '', ''],
        ['', '', ''],
      ],
    }),
  },
  {
    key: 'date',
    label: t('sidebar.date'),
    type: 'date',
    icon: Calendar,
    create: () => ({ id: uid(), type: 'date', date: new Date().toISOString().slice(0, 10), align: 'left' }),
  },
  { key: 'divider', label: t('sidebar.divider'), type: 'divider', icon: Minus, create: () => ({ id: uid(), type: 'divider' }) },
  { key: 'spacer', label: t('sidebar.spacer'), type: 'spacer', icon: MoveVertical, create: () => ({ id: uid(), type: 'spacer', size: 'md' }) },
]

const columns = (ratios: number[]): (() => Block) => () => ({
  id: uid(),
  type: 'columns',
  ratios,
  columns: ratios.map(() => []),
})

const layouts: PaletteItem[] = [
  { key: 'c1', label: t('sidebar.c1'), type: 'columns', ratios: [1], create: columns([1]) },
  { key: 'c2', label: t('sidebar.c2'), type: 'columns', ratios: [1, 1], create: columns([1, 1]) },
  { key: 'c3', label: t('sidebar.c3'), type: 'columns', ratios: [1, 1, 1], create: columns([1, 1, 1]) },
  { key: 'c12', label: t('sidebar.c12'), type: 'columns', ratios: [1, 2], create: columns([1, 2]) },
  { key: 'c21', label: t('sidebar.c21'), type: 'columns', ratios: [2, 1], create: columns([2, 1]) },
]

/** Pas de texte sur l'image d'un flash : il est dans le post, qui l'accompagne (la
 *  légende de l'image sur WhatsApp). Le bandeau, son titre et sa date, suffit. Un
 *  tableau, si : des chiffres par lieu se lisent mieux sur l'image qu'en lignes de
 *  texte (le départ « Tableau »). Ni bouton, qui ne se clique pas sur une image. */
const NOT_IN_FLASH: BlockType[] = ['text', 'date', 'button']
/** Une animation, au contraire, n'est que d'un flash : son image devient un GIF. Un
 *  bulletin s'imprime, et sur papier rien ne bouge. */
const ONLY_IN_FLASH: BlockType[] = ['animation']
const palette = computed(() =>
  doc.kind === 'flash'
    ? content.filter((i) => !NOT_IN_FLASH.includes(i.type))
    : content.filter((i) => !ONLY_IN_FLASH.includes(i.type)),
)

const paletteGroup = { name: 'blocks', pull: 'clone', put: false }
const clone = (item: PaletteItem) => item.create()

function add(item: PaletteItem) {
  const b = item.create()
  doc.blocks.push(b)
  ui.selectedId = b.id
  nextTick(() =>
    document.querySelector(`[data-id="${b.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
  )
}

/** Les réglages du document, dans un onglet voisin de la palette : la couverture d'un
 *  modèle (CoverSettings.vue), ceux d'un flash (FlashSettings.vue), la prévision d'un
 *  document qui en montre une (ForecastSettings.vue). */
const flash = computed(() => doc.kind === 'flash')
const withForecast = computed(() => hasForecast && forecastBlocks(doc.blocks).length > 0)
const tabs = computed(() => doc.isTemplate || flash.value || withForecast.value)
const tab = computed(() => (tabs.value ? ui.sidebarTab : 'content'))
const TABS = ['content', 'settings'] as const
</script>

<template>
  <aside class="flex w-72 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white">
    <div v-if="tabs" role="tablist" class="flex shrink-0 gap-1 border-b border-slate-200 px-3">
      <button
        v-for="key in TABS"
        :id="`bs-sidebar-tab-${key}`"
        :key="key"
        type="button"
        role="tab"
        :aria-selected="tab === key"
        aria-controls="bs-sidebar-panel"
        class="bs-focus -mb-px cursor-pointer border-b-2 px-3 pt-3 pb-2 text-sm font-semibold"
        :class="tab === key ? 'border-sky-700 text-sky-800' : 'border-transparent text-slate-500 hover:text-slate-800'"
        @click="ui.sidebarTab = key"
      >
        {{ t(`sidebar.${key}`) }}
      </button>
    </div>

    <div v-if="tab === 'settings'" id="bs-sidebar-panel" role="tabpanel" aria-labelledby="bs-sidebar-tab-settings">
      <div v-if="doc.isTemplate" class="p-4">
        <CoverSettings />
      </div>
      <FlashSettings v-if="flash" :class="doc.isTemplate && 'border-t border-slate-200'" />
      <div v-if="withForecast" class="p-4" :class="(flash || doc.isTemplate) && 'border-t border-slate-200'">
        <ForecastSettings />
      </div>
    </div>
    <div
      v-else
      :id="tabs ? 'bs-sidebar-panel' : undefined"
      :role="tabs ? 'tabpanel' : undefined"
      :aria-labelledby="tabs ? 'bs-sidebar-tab-content' : undefined"
    >
      <div class="px-4 pt-5">
        <!-- l'onglet le dit déjà -->
        <h2 v-if="!tabs" class="text-sm font-semibold text-slate-800">{{ t('sidebar.content') }}</h2>
        <p class="mt-0.5 text-xs leading-relaxed text-slate-500">{{ t('sidebar.contentHint') }}</p>
      </div>
      <draggable
        :list="palette"
        :group="paletteGroup"
        :clone="clone"
        :sort="false"
        item-key="key"
        class="grid grid-cols-2 gap-2 p-4"
      >
        <template #item="{ element }">
          <button
            class="flex cursor-grab flex-col items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-3 hover:border-sky-500 hover:shadow-sm active:cursor-grabbing"
            :class="element.key === 'header' && 'col-span-2'"
            :data-block-type="element.type"
            @click="add(element)"
          >
            <component :is="element.icon" :size="18" class="text-slate-500" />
            <!-- centré : « City forecast (Table) » passe sur deux lignes -->
            <span class="text-center text-xs leading-snug font-medium text-slate-700">{{ element.label }}</span>
          </button>
        </template>
      </draggable>

      <div class="px-4 pt-2">
        <h2 class="text-sm font-semibold text-slate-800">{{ t('sidebar.layout') }}</h2>
        <p class="mt-0.5 text-xs leading-relaxed text-slate-500">{{ t('sidebar.layoutHint') }}</p>
      </div>
      <draggable
        :list="layouts"
        :group="paletteGroup"
        :clone="clone"
        :sort="false"
        item-key="key"
        class="flex flex-col gap-2 p-4"
      >
        <template #item="{ element }">
          <button
            class="group w-full cursor-grab rounded-lg border border-slate-200 bg-white p-3 hover:border-sky-500 hover:shadow-sm active:cursor-grabbing"
            :data-block-type="element.type"
            @click="add(element)"
          >
            <div class="flex h-7 gap-1">
              <div
                v-for="(r, i) in element.ratios"
                :key="i"
                class="rounded-[3px] bg-slate-200 group-hover:bg-sky-200"
                :style="{ flexGrow: r, flexBasis: 0 }"
              />
            </div>
            <div class="mt-1.5 text-left text-xs font-medium text-slate-600">{{ element.label }}</div>
          </button>
        </template>
      </draggable>
    </div>
  </aside>
</template>

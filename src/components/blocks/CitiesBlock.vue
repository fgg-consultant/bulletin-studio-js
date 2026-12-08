<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import draggable from 'vuedraggable'
import { Building2, GripVertical, RefreshCw, Settings2 } from 'lucide-vue-next'
import { citiesHtml } from '../../cities'
import { forecastLabel } from '../../forecast'
import { dayOf, forecast, loadForecast, setDayOffset, targetDay } from '../../forecastState'
import { formatDay, t } from '../../i18n'
import { doc, ui } from '../../store'
import type { CitiesBlock } from '../../types'
import ForecastNotices from '../ForecastNotices.vue'

const props = defineProps<{ block: CitiesBlock; selected: boolean }>()

const choosing = ref(false)

/** Comme la carte de prévision : un numéro montre la prévision qu'il a figée,
 *  corrections comprises ; un modèle celle d'aujourd'hui, en aperçu. */
const day = computed(() => dayOf(props.block.dayOffset))
const label = computed(() => forecastLabel(doc.forecast, day.value))
const target = computed(() => targetDay(props.block.dayOffset))
const html = computed(() => (day.value ? citiesHtml(props.block, day.value, label.value) : ''))
const days = computed(() => Array.from({ length: Math.max(7, props.block.dayOffset + 1) }, (_, i) => i))

/** toutes les villes : celles du site, et celles d'un numéro figé (supprimées depuis, peut-être) */
const names = computed(() => {
  const all = forecast.live[String(props.block.dayOffset)]?.cities ?? []
  const m = new Map<string, string>(all.map((c) => [c.slug, c.name]))
  for (const r of day.value?.rows ?? []) if (!m.has(r.slug)) m.set(r.slug, r.name)
  return m
})
const withData = computed(() => new Set((day.value?.rows ?? []).map((r) => r.slug)))
/** les villes choisies qui n'ont pas de prévision ce jour-là : absentes de la grille */
const missing = computed(() =>
  day.value
    ? (props.block.cities ?? []).filter((s) => !withData.value.has(s)).map((s) => names.value.get(s) ?? s)
    : [],
)

const dayLabel = (n: number) => (n === 0 ? t('forecast.day0') : t('forecast.dayN', { n }))

// ---- le choix des villes : cochées dans l'ordre, puis les autres par nom
interface Choice {
  slug: string
  name: string
  on: boolean
}
const choice = ref<Choice[]>([])

function openChoice() {
  const all = [...names.value]
  const on = props.block.cities?.filter((s) => names.value.has(s)) ?? all.map(([s]) => s)
  choice.value = [
    ...on.map((slug) => ({ slug, name: names.value.get(slug)!, on: true })),
    ...all.filter(([s]) => !on.includes(s)).map(([slug, name]) => ({ slug, name, on: false })),
  ]
  choosing.value = true
}

function commitChoice() {
  props.block.cities = choice.value.filter((c) => c.on).map((c) => c.slug)
}

function resetChoice() {
  props.block.cities = null
  openChoice()
}

const chosenLabel = computed(() =>
  props.block.cities
    ? t('cities.chosen', { count: props.block.cities.length, total: names.value.size })
    : t('cities.allCities'),
)

onMounted(loadForecast)
// l'éditeur passe d'un document à l'autre sans démonter ses blocs : un numéro garde
// les ids des blocs de son modèle
watch(() => [doc.id, doc.date], loadForecast)
// sélectionner le bloc relit l'état du serveur : la prévision a pu changer
watch(
  () => props.selected,
  (on) => {
    if (on) loadForecast()
    else choosing.value = false
  },
)
</script>

<template>
  <div>
    <template v-if="day">
      <!-- à gauche, même en arabe : la barre d'outils du bloc occupe le coin droit -->
      <div v-if="doc.isTemplate" class="mb-1 flex rtl:justify-end">
        <span class="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
          {{ t('cities.preview', { date: formatDay(target) }) }}
        </span>
      </div>
      <div v-if="html" v-html="html" />
      <p v-else class="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        {{ t('cities.noneChosen', { date: formatDay(day.date) }) }}
      </p>
    </template>

    <div
      v-else
      class="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center"
      @click.stop
    >
      <Building2 :size="26" class="text-slate-400" />
      <template v-if="!doc.forecast.period">
        <p class="text-sm text-slate-500">{{ t('forecast.noPeriod') }}</p>
        <button
          class="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
          @click="ui.sidebarTab = 'settings'"
        >
          <Settings2 :size="14" /> {{ t('forecast.choosePeriod') }}
        </button>
      </template>
      <p v-else-if="forecast.loading" class="text-sm text-slate-500">{{ t('cities.loading') }}</p>
      <template v-else>
        <p class="text-sm text-slate-500">{{ t('cities.missing', { date: formatDay(target) }) }}</p>
        <button
          class="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
          @click="loadForecast"
        >
          <RefreshCw :size="14" /> {{ t('forecast.retry') }}
        </button>
      </template>
    </div>

    <div v-if="selected" class="mt-2 flex flex-wrap items-center gap-2" @click.stop>
      <select
        :value="block.dayOffset"
        :aria-label="t('forecast.day')"
        class="rounded border border-slate-200 py-1 ps-2 pe-9 text-xs focus:outline-1 focus:outline-sky-600"
        @change="setDayOffset(block, Number(($event.target as HTMLSelectElement).value))"
      >
        <option v-for="n in days" :key="n" :value="n">{{ dayLabel(n) }}</option>
      </select>
      <select
        v-model.number="block.columns"
        :aria-label="t('cities.columns')"
        class="rounded border border-slate-200 py-1 ps-2 pe-9 text-xs focus:outline-1 focus:outline-sky-600"
      >
        <option v-for="n in [1, 2, 3]" :key="n" :value="n">{{ t(`sidebar.c${n}`) }}</option>
      </select>
      <button
        v-if="names.size"
        class="self-stretch rounded border px-2 py-1 text-xs"
        :class="choosing ? 'border-sky-600 bg-sky-50 text-sky-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'"
        :aria-expanded="choosing"
        @click="choosing ? (choosing = false) : openChoice()"
      >
        {{ chosenLabel }}
      </button>
      <button
        class="flex items-center gap-1 self-stretch rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
        :title="t('forecast.periodHint')"
        @click="ui.sidebarTab = 'settings'"
      >
        <Settings2 :size="12" /> {{ doc.forecast.period ? label : t('forecast.choosePeriod') }}
      </button>
      <span v-if="doc.isTemplate" class="text-xs text-slate-500">{{ t('cities.templateHint') }}</span>
      <span v-if="missing.length" class="w-full text-xs text-amber-700">
        {{ t('cities.missingCities', { names: missing.join(', ') }) }}
      </span>
    </div>

    <div v-if="selected && choosing" class="mt-2 rounded-md border border-slate-200 bg-white p-2" @click.stop>
      <div class="mb-1 flex items-center justify-between gap-2 text-xs">
        <span class="font-medium text-slate-700">{{ t('cities.choose') }}</span>
        <button v-if="block.cities" class="text-sky-700 hover:underline" @click="resetChoice">
          {{ t('cities.reset') }}
        </button>
      </div>
      <draggable
        v-model="choice"
        item-key="slug"
        handle=".city-handle"
        :animation="150"
        class="max-h-64 overflow-y-auto"
        @change="commitChoice"
      >
        <template #item="{ element }">
          <div class="flex items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-slate-50">
            <GripVertical :size="12" class="city-handle shrink-0 cursor-grab text-slate-400" />
            <label class="flex min-w-0 flex-1 items-center gap-2">
              <input v-model="element.on" type="checkbox" @change="commitChoice" />
              <span class="truncate" :class="withData.has(element.slug) ? 'text-slate-700' : 'text-slate-400'">
                {{ element.name }}
              </span>
              <span v-if="!withData.has(element.slug)" class="shrink-0 text-slate-400 italic">{{ t('cities.noData') }}</span>
            </label>
          </div>
        </template>
      </draggable>
    </div>

    <ForecastNotices v-if="!doc.isTemplate" :offset="block.dayOffset" />
    <p v-if="forecast.error && selected" class="mt-1 text-xs text-red-600">{{ forecast.error }}</p>
  </div>
</template>

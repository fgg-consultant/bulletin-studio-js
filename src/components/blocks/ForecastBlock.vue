<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { CloudSun, RefreshCw, Settings2 } from 'lucide-vue-next'
import { forecastLabel } from '../../forecast'
import { dayOf, drawMap, forecast, loadForecast, previewMap, setDayOffset, targetDay } from '../../forecastState'
import { formatDay, t } from '../../i18n'
import { forecastAlt } from '../../render'
import { doc, pastePlain, ui } from '../../store'
import type { ForecastBlock } from '../../types'
import ForecastNotices from '../ForecastNotices.vue'

const props = defineProps<{ block: ForecastBlock; selected: boolean }>()

/** le fond d'un flash : ses réglages passent sous le carré (FlashCanvas.vue) */
const backdrop = computed(() => ui.backdropId === props.block.id)

// initialise le texte des contenteditable sans le lier (le caret sauterait à chaque frappe)
const vInitText = {
  mounted: (el: HTMLElement, { value }: { value: string }) => {
    el.textContent = value
  },
}

/** La prévision que la carte dessine : dans un numéro, celle qu'il a figée (corrections
 *  comprises) ; un modèle n'a pas de date, il montre en aperçu celle d'aujourd'hui. */
const day = computed(() => dayOf(props.block.dayOffset))
const label = computed(() => forecastLabel(doc.forecast, day.value))
const target = computed(() => targetDay(props.block.dayOffset))
const drawing = computed(() => Boolean(forecast.drawing[props.block.id]))

/** l'aperçu d'un modèle, redessiné quand la prévision ou le nom de l'heure change */
const preview = ref<string | null>(null)
let previewTimer: number | undefined
watch(
  [day, label, () => props.block.preset],
  ([d, l, preset]) => {
    clearTimeout(previewTimer)
    if (!doc.isTemplate || !d) {
      preview.value = null
      return
    }
    // le nom de l'heure se tape : un dessin quand l'auteur s'arrête
    previewTimer = window.setTimeout(async () => {
      try {
        preview.value = await previewMap(d, l, preset)
      } catch (e) {
        forecast.error = (e as Error).message
      }
    }, 400)
  },
  { immediate: true },
)

const shown = computed(() => (doc.isTemplate ? preview.value : props.block.src))
// une semaine : ce que couvre un pull de prévisions
const days = computed(() => Array.from({ length: Math.max(7, props.block.dayOffset + 1) }, (_, i) => i))
const dayLabel = (n: number) => (n === 0 ? t('forecast.day0') : t('forecast.dayN', { n }))

onMounted(loadForecast)
// l'éditeur passe d'un document à l'autre sans démonter ses blocs ; sélectionner le
// bloc relit l'état du serveur : la prévision a pu être republiée
watch(() => [doc.id, doc.date], loadForecast)
watch(
  () => props.selected,
  (on) => on && loadForecast(),
)
</script>

<template>
  <div>
    <figure v-if="shown">
      <div class="relative">
        <img
          :src="shown"
          :alt="doc.isTemplate ? '' : forecastAlt(block, day, label)"
          class="block w-full rounded"
          :class="drawing && 'opacity-60'"
        />
        <!-- en bas : le haut de la carte porte son propre titre -->
        <span
          v-if="doc.isTemplate"
          class="bs-forecast-preview absolute right-2 bottom-2 rounded bg-amber-50/95 px-2 py-0.5 text-xs font-medium text-amber-800 shadow-sm"
        >
          {{ t('forecast.preview', { date: formatDay(target) }) }}
        </span>
      </div>
      <figcaption
        v-init-text="block.caption ?? ''"
        contenteditable="true"
        spellcheck="false"
        :data-placeholder="t('image.caption')"
        class="mt-1.5 text-center text-xs leading-relaxed text-slate-500 italic outline-none"
        @click.stop
        @input="block.caption = ($event.target as HTMLElement).textContent ?? ''"
        @paste="pastePlain"
        @keydown.enter.prevent
      ></figcaption>
    </figure>

    <div
      v-else
      class="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center"
      @click.stop
    >
      <CloudSun :size="26" class="text-slate-400" />
      <template v-if="!doc.forecast.period">
        <p class="text-sm text-slate-500">{{ t('forecast.noPeriod') }}</p>
        <button
          class="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
          @click="ui.sidebarTab = 'settings'"
        >
          <Settings2 :size="14" /> {{ t('forecast.choosePeriod') }}
        </button>
      </template>
      <p v-else-if="drawing || (day && doc.isTemplate && !forecast.error)" class="text-sm text-slate-500">
        {{ t('forecast.drawing') }}
      </p>
      <p v-else-if="forecast.loading && !day" class="text-sm text-slate-500">{{ t('forecast.loading') }}</p>
      <template v-else>
        <p class="text-sm text-slate-500">
          {{ day ? t('forecast.notDrawn') : t('forecast.missing', { date: formatDay(target) }) }}
        </p>
        <button
          class="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
          @click="day && !doc.isTemplate ? drawMap(block) : loadForecast()"
        >
          <RefreshCw :size="14" /> {{ t('forecast.retry') }}
        </button>
      </template>
    </div>

    <Teleport defer to="#bs-flash-tools" :disabled="!backdrop">
      <div v-if="selected" class="mt-2 flex flex-wrap items-center gap-2" @click.stop>
        <select
          :value="block.dayOffset"
          :aria-label="t('forecast.day')"
          class="rounded border border-slate-200 py-1 ps-2 pe-7 text-xs focus:outline-1 focus:outline-sky-600"
          @change="setDayOffset(block, Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-for="n in days" :key="n" :value="n">{{ dayLabel(n) }}</option>
        </select>
        <button
          class="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
          :title="t('forecast.periodHint')"
          @click="ui.sidebarTab = 'settings'"
        >
          <Settings2 :size="12" /> {{ doc.forecast.period ? label : t('forecast.choosePeriod') }}
        </button>
        <template v-if="!doc.isTemplate && block.src">
          <span class="text-xs text-slate-500">
            {{ t('forecast.frozen', { date: formatDay(day?.date), period: label }) }}
          </span>
          <input
            v-model="block.alt"
            name="forecast-alt"
            :aria-label="t('image.altLabel')"
            :placeholder="t('image.alt')"
            class="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-xs focus:outline-1 focus:outline-sky-600"
          />
        </template>
        <span v-else-if="doc.isTemplate" class="text-xs text-slate-500">{{ t('forecast.templateHint') }}</span>
      </div>

      <ForecastNotices v-if="!doc.isTemplate" :offset="block.dayOffset" maps />
      <p v-if="forecast.error && selected" class="mt-1 text-xs text-red-600">{{ forecast.error }}</p>
    </Teleport>
  </div>
</template>

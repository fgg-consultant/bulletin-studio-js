<script setup lang="ts">
/** La prévision du document, dans l'onglet Réglages : l'heure de forecastmanager que le
 *  modèle choisit et le nom qu'il lui donne (« Après-midi » : 14:00 n'est qu'une
 *  source) ; dans un numéro, pour chaque jour que ses blocs montrent, les villes et
 *  leur condition, que le prévisionniste corrige. La grille des villes suit aussitôt,
 *  la carte quand il a fini (« Mettre à jour la carte », et de toute façon avant de
 *  publier). */
import { computed, onMounted, ref } from 'vue'
import { RefreshCw, RotateCcw } from 'lucide-vue-next'
import { restore, setCondition, usedOffsets } from '../forecast'
import { forecast, loadForecast, setPeriod, targetDay } from '../forecastState'
import { formatDay, t } from '../i18n'
import { doc } from '../store'
import type { CityForecastRow } from '../types'
import ForecastNotices from './ForecastNotices.vue'

const periods = computed(() => forecast.options?.periods ?? [])
const conditions = computed(() => forecast.options?.conditions ?? [])
const offsets = computed(() => usedOffsets(doc.blocks))
/** le libellé de forecastmanager de l'heure choisie : ce que le nom remplace */
const officeLabel = computed(() => periods.value.find((p) => p.time === doc.forecast.period)?.label ?? '')
const periodName = (p: { time: string; label: string }) => (p.label === p.time ? p.time : `${p.label} (${p.time})`)
const dayLabel = (n: number) => (n === 0 ? t('forecast.day0') : t('forecast.dayN', { n }))

const select = ref<HTMLSelectElement>()

function changePeriod(value: string) {
  const corrected = Object.values(doc.forecast.days).some((d) => d.rows.some((r) => r.office))
  if (corrected && !confirm(t('forecastSettings.periodConfirm'))) {
    if (select.value) select.value.value = doc.forecast.period ?? ''
    return
  }
  setPeriod(value || null)
}

/** une condition du site n'en a plus le libellé (renommée, supprimée) : on la garde
 *  dans la liste, sinon le choix afficherait la première */
const known = computed(() => new Set(conditions.value.map((c) => c.label)))

function pick(row: CityForecastRow, label: string) {
  setCondition(row, conditions.value.find((c) => c.label === label) ?? null)
}

onMounted(loadForecast)
</script>

<template>
  <section class="flex flex-col gap-3">
    <div>
      <h2 class="text-sm font-semibold text-slate-800">{{ t('forecastSettings.title') }}</h2>
      <p class="mt-0.5 text-xs leading-relaxed text-slate-500">
        {{ doc.isTemplate ? t('forecastSettings.templateHint') : t('forecastSettings.issueHint') }}
      </p>
    </div>

    <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
      {{ t('forecastSettings.period') }}
      <select
        ref="select"
        :value="doc.forecast.period ?? ''"
        class="rounded border border-slate-200 py-1.5 ps-2 pe-8 text-sm font-normal focus:outline-1 focus:outline-sky-600"
        @change="changePeriod(($event.target as HTMLSelectElement).value)"
      >
        <option value="" disabled>{{ t('forecast.choosePeriod') }}</option>
        <option v-for="p in periods" :key="p.time" :value="p.time">{{ periodName(p) }}</option>
      </select>
    </label>
    <p v-if="forecast.options && !periods.length" class="-mt-2 text-xs text-amber-700">{{ t('forecastSettings.noPeriods') }}</p>

    <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
      {{ t('forecastSettings.label') }}
      <input
        v-model="doc.forecast.label"
        name="forecast-label"
        :placeholder="officeLabel || t('forecastSettings.labelPlaceholder')"
        class="rounded border border-slate-200 px-2 py-1.5 text-sm font-normal focus:outline-1 focus:outline-sky-600"
      />
      <span class="font-normal text-slate-500">{{ t('forecastSettings.labelHint') }}</span>
    </label>

    <template v-if="!doc.isTemplate && doc.forecast.period">
      <div v-for="o in offsets" :key="o" class="flex flex-col gap-1.5 border-t border-slate-200 pt-3">
        <h3 class="text-xs font-semibold text-slate-800">
          {{ dayLabel(o) }} · {{ formatDay(doc.forecast.days[o]?.date ?? targetDay(o)) }}
        </h3>
        <template v-if="doc.forecast.days[o]">
          <p v-if="doc.forecast.days[o].period !== doc.forecast.period" class="text-xs text-slate-500">
            {{ t('forecastSettings.nearest', { hour: doc.forecast.days[o].period, wanted: doc.forecast.period }) }}
          </p>
          <!-- wagtail met un retrait aux listes et 42 px de haut aux select -->
          <ul class="m-0 flex flex-col ps-0">
            <li
              v-for="row in doc.forecast.days[o].rows"
              :key="row.slug"
              class="flex items-center gap-1.5 rounded px-1 py-0.5"
              :class="row.office && 'bg-amber-50'"
            >
              <span class="w-[5.5rem] shrink-0 truncate text-xs text-slate-700" :title="row.name">{{ row.name }}</span>
              <img v-if="row.icon" :src="row.icon" alt="" class="size-5 shrink-0" />
              <span v-else class="size-5 shrink-0" />
              <select
                :value="row.condition"
                :aria-label="t('forecastSettings.condition', { city: row.name })"
                class="h-7 min-h-0 min-w-0 flex-1 rounded border border-slate-200 py-0 ps-1.5 pe-5 text-xs focus:outline-1 focus:outline-sky-600"
                @change="pick(row, ($event.target as HTMLSelectElement).value)"
              >
                <option value="">{{ t('forecastSettings.noCondition') }}</option>
                <option v-if="row.condition && !known.has(row.condition)" :value="row.condition">{{ row.condition }}</option>
                <option v-for="c in conditions" :key="c.label" :value="c.label">{{ c.label }}</option>
              </select>
              <button
                class="grid size-5 shrink-0 place-items-center rounded text-slate-500 hover:bg-amber-100 hover:text-slate-800 disabled:invisible"
                :disabled="!row.office"
                :title="row.office ? t('forecastSettings.restore', { condition: row.office.condition || t('forecastSettings.noCondition') }) : ''"
                :aria-label="row.office ? t('forecastSettings.restore', { condition: row.office.condition || t('forecastSettings.noCondition') }) : ''"
                @click="restore(row)"
              >
                <RotateCcw :size="12" />
              </button>
            </li>
          </ul>
          <ForecastNotices :offset="o" maps />
        </template>
        <template v-else>
          <p class="text-xs text-slate-500">
            {{ forecast.loading ? t('cities.loading') : t('cities.missing', { date: formatDay(targetDay(o)) }) }}
          </p>
          <button
            v-if="!forecast.loading"
            class="flex items-center gap-1 self-start rounded bg-white px-2 py-0.5 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            @click="loadForecast"
          >
            <RefreshCw :size="12" /> {{ t('forecast.retry') }}
          </button>
        </template>
      </div>
    </template>
    <p v-if="forecast.error" class="text-xs text-red-600">{{ forecast.error }}</p>
  </section>
</template>

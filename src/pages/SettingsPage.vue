<script setup lang="ts">
/** Les réglages du studio (settings.ts), ceux de tout le site : les valeurs par défaut
 *  des blocs qu'on ajoute, puis une section par sorte de bloc. On les change sur une
 *  copie, que « Enregistrer » envoie : un réglage vaut pour tous, il ne part pas à
 *  chaque clic. Sans le droit de les changer, on les lit seulement. */
import { computed, reactive, ref } from 'vue'
import { Map as MapIcon, RotateCcw, Thermometer, TriangleAlert } from 'lucide-vue-next'
import { canChangeSettings } from '../api'
import { BASEMAPS } from '../basemaps'
import { temperatureColors } from '../cities'
import { contrastOnWhite } from '../colors'
import { locale, t } from '../i18n'
import { DEFAULT_SETTINGS, saveSettings, settings, settingsOf, type StudioSettings } from '../settings'
import StudioLayout from '../components/studio/StudioLayout.vue'

/** ce qu'on règle, avant d'enregistrer */
const draft = reactive<StudioSettings>(settingsOf(JSON.parse(JSON.stringify(settings))))
const dirty = computed(() => JSON.stringify(draft) !== JSON.stringify(settings))
const saving = ref(false)
const saved = ref(false)
const error = ref<string | null>(null)

async function save() {
  saving.value = true
  error.value = null
  try {
    await saveSettings(draft)
    Object.assign(draft, settingsOf(JSON.parse(JSON.stringify(settings))))
    saved.value = true
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

const TEMPERATURES = ['max', 'min'] as const
/** sous 3:1 sur le blanc de la page, un chiffre se lit mal */
const faint = (hex: string) => contrastOnWhite(hex) < 3

/** l'aperçu : quelques maximales et minimales, comme la grille les écrit */
const number = new Intl.NumberFormat(locale)
const SAMPLE = [
  [34, 22],
  [29, 17],
  [38, 26],
].map((pair) => pair.map((v) => number.format(v)))
</script>

<template>
  <StudioLayout section="settings">
    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h1 class="m-0 text-2xl font-bold text-slate-900">{{ t('settings.title') }}</h1>
        <p class="m-0 mt-1 text-slate-500">{{ t('settings.intro') }}</p>
      </div>
      <div v-if="canChangeSettings" class="flex items-center gap-3">
        <span class="text-[13px] text-slate-500" role="status">
          {{ dirty ? t('settings.unsaved') : saved ? t('settings.saved') : '' }}
        </span>
        <button type="button" class="bs-btn bs-btn-primary" :disabled="!dirty || saving" @click="save">
          {{ saving ? t('settings.saving') : t('settings.save') }}
        </button>
      </div>
    </div>

    <p v-if="!canChangeSettings" class="m-0 rounded-lg bg-slate-100 px-4 py-2.5 text-[13px] text-slate-600">
      {{ t('settings.readOnly') }}
    </p>
    <p v-if="error" role="alert" class="m-0 rounded-lg bg-red-50 px-4 py-2.5 text-red-700">{{ error }}</p>

    <fieldset :disabled="!canChangeSettings" class="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
      <section aria-labelledby="bs-settings-defaults" class="bs-card">
        <div class="px-5 pt-4 pb-3">
          <h2 id="bs-settings-defaults" class="m-0 text-[15px] font-semibold text-slate-900">
            {{ t('settings.defaults') }}
          </h2>
          <p class="m-0 mt-0.5 text-[13px] text-slate-500">{{ t('settings.defaultsHint') }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-5 py-4">
          <label for="bs-settings-basemap" class="flex min-w-56 items-center gap-2 font-medium text-slate-700">
            <MapIcon :size="16" class="text-slate-400" aria-hidden="true" />
            {{ t('settings.basemap') }}
          </label>
          <select id="bs-settings-basemap" v-model="draft.defaults.basemap" class="bs-input w-auto! min-w-64">
            <option v-for="b in BASEMAPS" :key="b.id" :value="b.id">{{ t(`basemaps.${b.label}`) }}</option>
          </select>
        </div>
      </section>

      <section aria-labelledby="bs-settings-cities" class="bs-card">
        <div class="px-5 pt-4 pb-3">
          <h2 id="bs-settings-cities" class="m-0 text-[15px] font-semibold text-slate-900">
            {{ t('settings.cities') }}
          </h2>
          <p class="m-0 mt-0.5 text-[13px] text-slate-500">{{ t('settings.citiesHint') }}</p>
        </div>
        <div class="flex flex-wrap items-start gap-x-10 gap-y-5 border-t border-slate-100 px-5 py-4">
          <div class="flex flex-col gap-3">
            <div v-for="key in TEMPERATURES" :key="key" class="flex flex-col gap-1">
              <div class="flex items-center gap-3">
                <input
                  :id="`bs-settings-${key}`"
                  v-model="draft.cities[key]"
                  type="color"
                  class="h-10! w-14! cursor-pointer rounded-lg! border! border-slate-300! bg-white! p-1! disabled:cursor-default"
                />
                <label :for="`bs-settings-${key}`" class="flex min-w-44 items-center gap-2 font-medium text-slate-700">
                  <Thermometer :size="16" class="text-slate-400" aria-hidden="true" />
                  {{ t(`settings.${key}`) }}
                </label>
                <code class="text-xs text-slate-500" dir="ltr">{{ draft.cities[key] }}</code>
                <button
                  v-if="canChangeSettings && draft.cities[key] !== DEFAULT_SETTINGS.cities[key]"
                  type="button"
                  class="bs-btn bs-btn-icon min-h-8! min-w-8!"
                  :title="t('settings.reset')"
                  :aria-label="t('settings.resetColor', { name: t(`settings.${key}`) })"
                  @click="draft.cities[key] = DEFAULT_SETTINGS.cities[key]"
                >
                  <RotateCcw :size="14" aria-hidden="true" />
                </button>
              </div>
              <p v-if="faint(draft.cities[key])" class="m-0 flex items-center gap-1 ps-[68px] text-xs text-amber-700">
                <TriangleAlert :size="12" aria-hidden="true" /> {{ t('settings.faint') }}
              </p>
            </div>
          </div>

          <!-- les classes de la grille (content.css), sous les couleurs qu'on règle -->
          <figure class="m-0 flex flex-col gap-1.5">
            <figcaption class="text-xs font-medium text-slate-500">{{ t('settings.preview') }}</figcaption>
            <div
              class="bs-cities rounded-lg border border-slate-200 bg-white px-4 py-3"
              :style="temperatureColors(draft.cities)"
            >
              <div class="flex gap-6">
                <span v-for="(pair, i) in SAMPLE" :key="i" class="whitespace-nowrap">
                  <span class="bs-temps"><span class="bs-tmax">{{ pair[0] }}</span><span class="bs-tmin">{{ pair[1] }}</span></span>
                  <span class="bs-unit">°C</span>
                </span>
              </div>
              <p class="bs-cities-meta">
                <span class="bs-tmax">{{ t('cities.max') }}</span> / <span class="bs-tmin">{{ t('cities.min') }}</span>
              </p>
            </div>
          </figure>
        </div>
      </section>
    </fieldset>
  </StudioLayout>
</template>

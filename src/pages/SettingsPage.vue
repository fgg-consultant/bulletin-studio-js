<script setup lang="ts">
/** Les réglages du studio (settings.ts), ceux de tout le site : les valeurs par défaut
 *  des blocs qu'on ajoute (la couleur principale, celle des en-têtes, en pastilles comme
 *  dans l'en-tête, chacune avec le texte qui va avec), puis une section par sorte de bloc. On les change sur une
 *  copie, que « Enregistrer » envoie : un réglage vaut pour tous, il ne part pas à
 *  chaque clic. Sans le droit de les changer, on les lit seulement. */
import { computed, reactive, ref } from 'vue'
import { Map as MapIcon, Palette, RotateCcw, Thermometer, TriangleAlert } from 'lucide-vue-next'
import { canChangeSettings } from '../api'
import { BASEMAPS } from '../basemaps'
import { temperatureColors } from '../cities'
import { contrastOnWhite, headerContrast, headerDark, headerInk, PALETTE, paletteColor, TRANSPARENT, type PaletteColor } from '../colors'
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

/** la couleur principale : une de la palette, ou la sienne (le sélecteur, qui ne connaît
 *  que #rrggbb, part de la couleur choisie, du blanc sans fond) */
const primary = computed(() => draft.defaults.primaryColor)
const primaryName = computed(() => {
  const c = paletteColor(primary.value)
  return c ? t(`palette.${c.id}`) : t('palette.custom')
})
const custom = computed(() => !paletteColor(primary.value))
const swatchTitle = (c: PaletteColor) =>
  c.hex === TRANSPARENT ? t(`palette.${c.id}`) : `${t(`palette.${c.id}`)} · ${c.hex}`
/** le texte de l'en-tête suit sa couleur (colors.ts headerInk) : se lit-il dessus ? */
const primaryInk = computed(() => headerInk(primary.value))
const primaryDark = computed(() => headerDark(primary.value, false))
const primaryFaint = computed(() => headerContrast(primary.value) < 4.5)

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
        <div class="flex flex-wrap items-start gap-x-10 gap-y-5 border-t border-slate-100 px-5 py-4">
          <div class="flex min-w-0 flex-col gap-3">
            <div>
              <p id="bs-settings-primary" class="m-0 flex items-center gap-2 font-medium text-slate-700">
                <Palette :size="16" class="text-slate-400" aria-hidden="true" />
                {{ t('settings.primaryColor') }}
              </p>
              <p class="m-0 mt-0.5 max-w-xl text-[13px] text-slate-500">{{ t('settings.primaryColorHint') }}</p>
            </div>

            <!-- les pastilles de l'en-tête, avec toute la palette : une famille par ligne,
                 chacune une couleur foncée puis une claire, un « Aa » de son texte dessus -->
            <div role="group" aria-labelledby="bs-settings-primary" class="flex flex-col gap-2.5">
              <div v-for="f in PALETTE" :key="f.family" class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span class="w-40 text-xs text-slate-500">{{ t(`palette.${f.family}`) }}</span>
                <div class="flex flex-wrap gap-2.5">
                  <button
                    v-for="c in f.colors"
                    :key="c.id"
                    type="button"
                    class="flex size-7 items-center justify-center rounded-full border border-slate-300 p-0 text-[10px] leading-none font-bold enabled:cursor-pointer"
                    :class="[
                      c.hex === TRANSPARENT && 'bs-swatch-transparent',
                      primary === c.hex && 'ring-2 ring-sky-600 ring-offset-2',
                    ]"
                    :style="c.hex === TRANSPARENT ? { color: c.ink } : { backgroundColor: c.hex, color: c.ink }"
                    :aria-pressed="primary === c.hex"
                    :aria-label="t(`palette.${c.id}`)"
                    :title="swatchTitle(c)"
                    @click="draft.defaults.primaryColor = c.hex"
                  >
                    <span aria-hidden="true">Aa</span>
                  </button>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <label for="bs-settings-custom" class="w-40 text-xs text-slate-500">{{ t('palette.custom') }}</label>
                <input
                  id="bs-settings-custom"
                  :value="primary === TRANSPARENT ? '#ffffff' : primary"
                  type="color"
                  class="h-8! w-12! cursor-pointer rounded-lg! border! border-slate-300! bg-white! p-0.5! disabled:cursor-default"
                  :class="custom && 'ring-2 ring-sky-600 ring-offset-2'"
                  @input="draft.defaults.primaryColor = ($event.target as HTMLInputElement).value"
                />
              </div>
            </div>

            <div class="flex items-center gap-2 text-[13px] text-slate-600">
              <span class="font-medium">{{ primaryName }}</span>
              <code v-if="primary !== TRANSPARENT" class="text-xs text-slate-500" dir="ltr">{{ primary }}</code>
              <button
                v-if="canChangeSettings && primary !== DEFAULT_SETTINGS.defaults.primaryColor"
                type="button"
                class="bs-btn bs-btn-icon min-h-8! min-w-8!"
                :title="t('settings.reset')"
                :aria-label="t('settings.resetColor', { name: t('settings.primaryColor') })"
                @click="draft.defaults.primaryColor = DEFAULT_SETTINGS.defaults.primaryColor"
              >
                <RotateCcw :size="14" aria-hidden="true" />
              </button>
            </div>
            <p v-if="primaryFaint" class="m-0 flex items-center gap-1 text-xs text-amber-700">
              <TriangleAlert :size="12" aria-hidden="true" /> {{ t('settings.headerFaint') }}
            </p>
          </div>

          <!-- un en-tête en petit, écrit comme le sera le sien : le texte qui va avec sa
               couleur, le titre d'un ton, le résumé d'un autre -->
          <figure class="m-0 flex flex-col gap-1.5">
            <figcaption class="text-xs font-medium text-slate-500">{{ t('settings.preview') }}</figcaption>
            <div
              class="w-72 rounded-lg px-5 py-4 transition-colors"
              :class="primary === TRANSPARENT && 'border border-dashed border-slate-300 bg-white'"
              :style="{ backgroundColor: primary === TRANSPARENT ? undefined : primary, color: primaryInk.title }"
            >
              <div class="flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase">
                <span class="h-px w-6 shrink-0" :class="primaryDark ? 'bg-current/55' : 'bg-current'" />
                {{ t('defaults.eyebrow') }}
              </div>
              <p class="m-0 mt-2 text-lg leading-tight font-bold">{{ t('header.title') }}</p>
              <p class="m-0 mt-1 text-[13px]" :style="{ color: primaryInk.sub }">{{ t('header.subtitle') }}</p>
            </div>
          </figure>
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

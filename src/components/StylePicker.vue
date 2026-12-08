<script setup lang="ts">
/** Les styles d'une couche WMS, chacun avec sa légende (le GetLegendGraphic du service) :
 *  l'auteur choisit sur l'image ce que la carte montrera. Pour les blocs carte et
 *  animation, qui écrivent le style choisi dans leur gabarit (wmsStyles.ts).
 *
 *  Des boutons radio natifs : les flèches passent d'un style à l'autre. Cachés de force
 *  (`sr-only!`) : la règle de wagtail sur `input[type=radio]`, plus précise, les remet
 *  sinon dans le flux, 24 px au-dessus de chaque titre. */
import { reactive, useId } from 'vue'
import { Palette } from 'lucide-vue-next'
import { t } from '../i18n'
import type { WmsStyle } from '../wmsStyles'

const props = defineProps<{
  styles: WmsStyle[]
  /** le style que demande le bloc ; '' : celui par défaut, le premier */
  value: string
}>()

const emit = defineEmits<{ select: [name: string] }>()

const group = useId()
const chosen = (style: WmsStyle, i: number) => (props.value ? style.name === props.value : i === 0)

/** les légendes que le service ne sert pas : le titre seul */
const broken = reactive(new Set<string>())
</script>

<template>
  <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
    <legend class="mb-1 flex items-center gap-1 p-0 text-xs font-medium text-slate-600">
      <Palette :size="12" aria-hidden="true" /> {{ t('map.style') }}
    </legend>
    <div class="grid max-h-64 gap-1 overflow-y-auto rounded border border-slate-200 p-1 sm:grid-cols-2">
      <label
        v-for="(style, i) in styles"
        :key="style.name"
        class="relative flex cursor-pointer flex-col items-start gap-1 rounded border p-1.5 has-focus-visible:outline-2 has-focus-visible:outline-sky-600"
        :class="chosen(style, i) ? 'border-sky-600 bg-sky-50' : 'border-transparent hover:bg-slate-50'"
        :title="style.name"
      >
        <input
          type="radio"
          class="sr-only!"
          :name="group"
          :value="style.name"
          :checked="chosen(style, i)"
          @change="emit('select', style.name)"
        />
        <span class="flex w-full items-baseline gap-1 text-[11px] leading-tight text-slate-700">
          <span class="min-w-0 flex-1">{{ style.title }}</span>
          <span v-if="i === 0" class="shrink-0 text-slate-400">{{ t('map.styleDefault') }}</span>
        </span>
        <img
          v-if="!broken.has(style.name)"
          :src="style.legendUrl"
          alt=""
          loading="lazy"
          class="max-h-14 max-w-full object-contain"
          @error="broken.add(style.name)"
        />
      </label>
    </div>
  </fieldset>
</template>

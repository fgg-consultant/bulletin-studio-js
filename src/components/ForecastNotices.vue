<script setup lang="ts">
/** Ce qu'un numéro doit savoir de la prévision d'un jour : l'office l'a republiée depuis
 *  qu'il l'a figée (« Actualiser », qui garde les corrections), et ses cartes ne
 *  montrent pas encore les corrections du prévisionniste (« Mettre à jour la carte »).
 *  Sous les blocs et dans le panneau des réglages : les mêmes boutons partout. */
import { computed } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { forecast, newerOf, redrawStaleMaps, refresh, staleMaps } from '../forecastState'
import { t } from '../i18n'

const props = defineProps<{ offset: number; maps?: boolean }>()

const newer = computed(() => newerOf(props.offset))
const stale = computed(() => (props.maps ? staleMaps(props.offset).filter((b) => b.src) : []))
const drawing = computed(() => staleMaps(props.offset).some((b) => forecast.drawing[b.id]))
const button =
  'flex items-center gap-1 rounded bg-white px-2 py-0.5 font-medium text-sky-700 shadow-sm ring-1 ring-sky-200 hover:bg-sky-100 disabled:opacity-50'
</script>

<template>
  <div v-if="newer" class="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-sky-50 px-3 py-1.5 text-xs text-sky-800 print:hidden" @click.stop>
    {{ t('forecast.newer') }}
    <button :class="button" :disabled="drawing" @click="refresh(offset)">
      <RefreshCw :size="12" /> {{ t('forecast.refresh') }}
    </button>
  </div>
  <div
    v-if="stale.length"
    class="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-amber-50 px-3 py-1.5 text-xs text-amber-900 print:hidden"
    @click.stop
  >
    {{ drawing ? t('forecast.drawing') : t('forecast.stale') }}
    <button :class="button" :disabled="drawing" @click="redrawStaleMaps(offset)">
      <RefreshCw :size="12" :class="drawing && 'animate-spin'" /> {{ t('forecast.redraw') }}
    </button>
  </div>
</template>

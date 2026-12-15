<script setup lang="ts">
/** La bibliothèque d'images de climweb, où l'on en choisit une : celle du bloc image,
 *  celle de la couverture d'un modèle. Cherchée par titre, à la frappe ; sans recherche,
 *  les dernières ajoutées, hors cartes de prévision et captures de flash (le serveur les
 *  écarte). Qui l'ouvre lui donne son cadre. */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as api from '../api'
import { t } from '../i18n'

withDefaults(defineProps<{ columns?: number }>(), { columns: 4 })
const emit = defineEmits<{ pick: [image: api.StoredImage]; cancel: [] }>()

const query = ref('')
const results = ref<api.StoredImage[]>([])
/** la première réponse arrivée : « aucune image » ne se dit qu'ensuite */
const loaded = ref(false)
const error = ref<string | null>(null)
const field = ref<HTMLInputElement | null>(null)

let timer: number | undefined
/** la recherche part à la frappe, un quart de seconde après la dernière touche */
function search(delay = 250) {
  clearTimeout(timer)
  timer = window.setTimeout(async () => {
    try {
      results.value = await api.listImages(query.value)
      error.value = null
    } catch (err) {
      error.value = (err as Error).message
    } finally {
      loaded.value = true
    }
  }, delay)
}
onMounted(() => {
  search(0)
  field.value?.focus()
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="flex flex-col gap-2" @keydown.esc.stop="emit('cancel')">
    <div class="flex items-center gap-2">
      <input
        ref="field"
        v-model="query"
        name="image-search"
        :aria-label="t('image.search')"
        :placeholder="t('image.search')"
        class="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-sm focus:outline-1 focus:outline-sky-600"
        @input="search()"
        @keydown.enter.prevent="search(0)"
      />
      <button
        type="button"
        class="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
        @click="emit('cancel')"
      >
        {{ t('image.cancel') }}
      </button>
    </div>
    <div
      v-if="results.length"
      class="grid min-h-0 flex-1 gap-2 overflow-y-auto"
      :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
    >
      <button
        v-for="img in results"
        :key="img.id"
        type="button"
        class="overflow-hidden rounded border border-slate-200 p-0 hover:border-sky-500"
        :title="img.title"
        @click="emit('pick', img)"
      >
        <img :src="img.thumb" :alt="img.title" class="block h-20 w-full object-cover" />
      </button>
    </div>
    <p v-else-if="loaded && !error" class="flex-1 py-6 text-center text-sm text-slate-500">{{ t('image.noImages') }}</p>
    <p v-if="error" class="text-xs text-red-600">{{ error }}</p>
  </div>
</template>

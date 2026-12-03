<script setup lang="ts">
/** Le choix d'une couche du catalogue geomanager, pour une carte ou une animation.
 *
 *  Le catalogue compte des centaines de couches (487 sur un site du Data Helper) : on
 *  les cherche par mots, dans leur nom et celui de leur jeu de données, accents
 *  ignorés, et par catégorie — celle des images satellite d'emblée pour un départ
 *  « satellite ». Le bloc dit ce que choisir une couche veut dire (`select`) : le
 *  sélecteur attend sa réponse, et affiche son erreur. */
import { computed, onMounted, ref, type Component } from 'vue'
import * as api from '../api'
import { t } from '../i18n'
import { catalogLayers, mapConfig } from '../layers'

const props = defineProps<{
  /** l'icône de l'invite */
  icon: Component
  /** le bouton de l'invite */
  label: string
  select: (layer: api.GeoLayer) => Promise<void>
  suggest?: 'satellite'
  /** la liste tout de suite, sans l'invite : après « Changer de couche » */
  immediate?: boolean
}>()

const SHOWN = 80

const layers = ref<api.GeoLayer[] | null>(null)
const categoryList = ref<api.LayerCategory[]>([])
const busy = ref(false)
const error = ref<string | null>(null)
const query = ref('')
const category = ref<number | null>(null)

async function load() {
  busy.value = true
  error.value = null
  try {
    const cfg = await mapConfig()
    categoryList.value = cfg.categories ?? []
    layers.value = await catalogLayers()
    if (!cfg.datasetsUrl) error.value = t('map.noGeomanager')
    if (props.suggest === 'satellite' && category.value === null)
      category.value = api.satelliteCategory(cfg.categories)?.id ?? null
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}

onMounted(() => props.immediate && load())

/** les catégories qui ont des couches à dessiner, dans l'ordre du site */
const categories = computed(() => {
  const used = new Set((layers.value ?? []).map((l) => l.category))
  return categoryList.value.filter((c) => used.has(c.id))
})
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
/** les couches de la catégorie choisie, que la recherche parcourt */
const pool = computed(() =>
  (layers.value ?? []).filter((l) => category.value === null || l.category === category.value),
)
const matches = computed(() => {
  const words = fold(query.value).split(/\s+/).filter(Boolean)
  return pool.value.filter((l) => {
    const text = fold(`${l.name} ${l.dataset}`)
    return words.every((w) => text.includes(w))
  })
})

async function pick(layer: api.GeoLayer) {
  busy.value = true
  error.value = null
  try {
    await props.select(layer)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div
    class="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 print:hidden"
    @click.stop
  >
    <component :is="icon" :size="26" class="text-slate-400" />
    <button
      v-if="!layers"
      class="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50"
      :disabled="busy"
      @click="load"
    >
      {{ busy ? t('map.loading') : label }}
    </button>
    <p v-else-if="!layers.length && !error" class="max-w-sm text-center text-sm text-slate-500">
      {{ t('map.noLayers') }}
    </p>
    <div v-else-if="layers.length" class="w-full max-w-md">
      <div class="flex gap-2">
        <input
          v-model="query"
          type="search"
          :placeholder="t('map.search', { count: pool.length })"
          class="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-sky-600"
        />
        <select
          v-if="categories.length"
          v-model="category"
          class="max-w-40 rounded-lg border border-slate-300 bg-white py-2 ps-2 pe-7 text-sm focus:outline-2 focus:outline-sky-600"
          :aria-label="t('map.category')"
        >
          <option :value="null">{{ t('map.allCategories') }}</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.title }}</option>
        </select>
      </div>
      <ul class="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white text-left">
        <li v-for="l in matches.slice(0, SHOWN)" :key="l.id">
          <button
            class="block w-full px-3 py-1.5 text-left hover:bg-sky-50 disabled:opacity-50"
            :disabled="busy"
            @click="pick(l)"
          >
            <span class="block text-sm text-slate-800">{{ l.name }}</span>
            <span v-if="l.dataset && l.dataset !== l.name" class="block text-xs text-slate-500">{{ l.dataset }}</span>
          </button>
        </li>
        <li v-if="!matches.length" class="px-3 py-2 text-sm text-slate-500">{{ t('map.noMatch') }}</li>
      </ul>
      <p class="mt-1 text-xs text-slate-500">
        {{ busy ? t('map.reading') : matches.length > SHOWN ? t('map.more', { count: matches.length - SHOWN }) : '' }}
      </p>
    </div>
    <p v-if="error" class="max-w-md text-center text-xs text-red-600">{{ error }}</p>
  </div>
</template>

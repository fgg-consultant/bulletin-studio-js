<script setup lang="ts">
/** Les modèles : chacun avec son rythme, ses brouillons automatiques, son produit, ses
 *  numéros, et de quoi en faire un nouveau.
 *
 *  Deux affichages : par service d'abord (l'arbre, le défaut), chaque secteur nommé une
 *  fois au-dessus de ses modèles ; ou une liste triée par date de création, de dernière
 *  modification, par nom, par type ou par service. Le choix vit dans l'adresse, comme
 *  les filtres des publications : en revenant d'un modèle, on retrouve la page telle
 *  qu'on l'a laissée. */
import { computed, onMounted } from 'vue'
import { ArrowDownWideNarrow, ArrowUpNarrowWide, LayoutTemplate, List, ListTree, Plus, Shapes } from 'lucide-vue-next'
import { bySector, readTemplateView, SORT_DIR, sortTemplates, templatesOf, writeTemplateView, type TemplateSort, type TemplateView } from '../catalog'
import { t } from '../i18n'
import { library, refresh } from '../library'
import { href, replace } from '../router'
import Breadcrumbs from '../components/studio/Breadcrumbs.vue'
import ServiceIcon from '../components/studio/ServiceIcon.vue'
import StudioLayout from '../components/studio/StudioLayout.vue'
import TemplateRow from '../components/studio/TemplateRow.vue'

const props = defineProps<{ query?: Record<string, string> }>()

onMounted(refresh)

const view = computed(() => readTemplateView(props.query))
function set(patch: Partial<TemplateView>) {
  replace({ name: 'templates', query: writeTemplateView({ ...view.value, ...patch }) })
}

const all = computed(() => templatesOf(library.items))
const shown = computed(() => all.value.filter((tpl) => view.value.kind === 'all' || tpl.kind === view.value.kind))
const filters = computed(() =>
  (['all', 'bulletin', 'flash'] as const).map((key) => ({
    key,
    label: t(`filters.${key}`),
    count: key === 'all' ? all.value.length : all.value.filter((tpl) => tpl.kind === key).length,
  })),
)

const views = [
  { key: 'tree', label: t('templates.byService'), icon: ListTree },
  { key: 'list', label: t('templates.asList'), icon: List },
] as const

const sectors = computed(() => bySector(shown.value))
const sorted = computed(() => sortTemplates(shown.value, view.value.sort, view.value.dir))

const SORTS: TemplateSort[] = ['updated', 'created', 'name', 'kind', 'service']
/** un autre tri reprend son sens naturel : du plus récent, de A à Z */
const sort = computed({
  get: () => view.value.sort,
  set: (sort: TemplateSort) => set({ sort, dir: SORT_DIR[sort] }),
})
const ORDERS: Record<TemplateSort, [asc: string, desc: string]> = {
  created: ['oldest', 'newest'],
  updated: ['oldest', 'newest'],
  name: ['az', 'za'],
  kind: ['bulletinsFirst', 'flashesFirst'],
  service: ['az', 'za'],
}
const order = computed(() => {
  const label = t(`templates.order.${ORDERS[view.value.sort][view.value.dir === 'asc' ? 0 : 1]}`)
  return t('templates.reverse', { order: label })
})
/** la date selon laquelle la liste est triée, dite sur chaque ligne */
const dated = computed(() => (view.value.sort === 'created' || view.value.sort === 'updated' ? view.value.sort : null))
</script>

<template>
  <StudioLayout section="templates">
    <Breadcrumbs :items="[{ label: t('nav.home'), href: href({ name: 'home' }) }, { label: t('nav.templates') }]" />

    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div class="min-w-0 flex-[1_1_420px]">
        <h1 class="m-0 text-2xl font-bold text-slate-900">{{ t('templates.title') }}</h1>
        <p class="m-0 mt-1 text-slate-500">{{ t('templates.intro') }}</p>
      </div>
      <a :href="href({ name: 'newTemplate' })" class="bs-btn bs-btn-outline">
        <Plus :size="16" aria-hidden="true" />
        {{ t('templates.new') }}
      </a>
    </div>

    <div v-if="all.length" class="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div role="group" :aria-label="t('filters.byType')" class="flex flex-wrap gap-2">
        <button
          v-for="f in filters"
          :key="f.key"
          type="button"
          :aria-pressed="view.kind === f.key"
          class="bs-focus min-h-9 cursor-pointer rounded-full border px-3.5 font-medium"
          :class="view.kind === f.key ? 'border-sky-700 bg-sky-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'"
          @click="set({ kind: f.key })"
        >
          {{ f.label }} <span class="opacity-75">{{ f.count }}</span>
        </button>
      </div>

      <!-- à droite, même passé à la ligne -->
      <div class="ms-auto flex flex-wrap items-center justify-end gap-x-4 gap-y-3">
        <div v-if="view.view === 'list'" class="flex items-center gap-1">
          <label class="flex items-center gap-2 text-slate-600">
            {{ t('templates.sortBy') }}
            <select v-model="sort" class="bs-input w-auto! shrink-0">
              <option v-for="key in SORTS" :key="key" :value="key">{{ t(`templates.sort.${key}`) }}</option>
            </select>
          </label>
          <!-- l'infobulle est celle de l'admin wagtail (son contrôleur stimulus) -->
          <button
            type="button"
            class="bs-btn bs-btn-icon"
            :aria-label="order"
            data-controller="w-tooltip"
            :data-w-tooltip-content-value="order"
            @click="set({ dir: view.dir === 'asc' ? 'desc' : 'asc' })"
          >
            <ArrowUpNarrowWide v-if="view.dir === 'asc'" :size="18" aria-hidden="true" />
            <ArrowDownWideNarrow v-else :size="18" aria-hidden="true" />
          </button>
        </div>

        <div role="group" :aria-label="t('templates.display')" class="flex rounded-[9px] bg-slate-100 p-[3px]">
          <button
            v-for="v in views"
            :key="v.key"
            type="button"
            :aria-pressed="view.view === v.key"
            :aria-label="v.label"
            data-controller="w-tooltip"
            :data-w-tooltip-content-value="v.label"
            class="bs-focus flex size-8 cursor-pointer items-center justify-center rounded-[7px] p-0"
            :class="view.view === v.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'"
            @click="set({ view: v.key })"
          >
            <component :is="v.icon" :size="17" class="rtl:-scale-x-100" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    <template v-if="shown.length">
      <div v-if="view.view === 'tree'" class="flex flex-col gap-7">
        <section v-for="(s, i) in sectors" :key="s.service?.name ?? ''" :aria-labelledby="`bs-sector-${i}`">
          <h2 :id="`bs-sector-${i}`" class="m-0 flex items-center gap-3 text-base font-semibold text-slate-900">
            <span aria-hidden="true" class="contents">
              <ServiceIcon v-if="s.service" :service="s.service" size="lg" />
              <span v-else class="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 text-slate-400">
                <Shapes :size="20" />
              </span>
            </span>
            {{ s.service?.name ?? t('templates.noService') }}
            <span class="text-sm font-normal text-slate-500">{{ t('count.templates', { count: s.templates.length }) }}</span>
          </h2>
          <ul class="bs-tree">
            <li v-for="tpl in s.templates" :key="tpl.id">
              <TemplateRow :tpl="tpl" :sector="false" />
            </li>
          </ul>
        </section>
      </div>

      <ul v-else class="m-0 flex list-none flex-col gap-2.5 p-0">
        <li v-for="tpl in sorted" :key="tpl.id">
          <TemplateRow :tpl="tpl" :date="dated" />
        </li>
      </ul>
    </template>

    <div
      v-else-if="library.loaded && !all.length"
      class="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center"
    >
      <span class="rounded-full bg-amber-50 p-4 text-amber-700" aria-hidden="true"><LayoutTemplate :size="24" /></span>
      <p class="m-0 font-medium text-slate-700">{{ t('templates.empty') }}</p>
      <p class="m-0 max-w-sm text-slate-500">{{ t('templates.emptyHint') }}</p>
      <a :href="href({ name: 'newTemplate' })" class="bs-btn bs-btn-primary mt-2">
        <Plus :size="16" aria-hidden="true" />
        {{ t('templates.create') }}
      </a>
    </div>
  </StudioLayout>
</template>

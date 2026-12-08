<script setup lang="ts">
/** Un modèle de la page Modèles, dans l'arbre comme dans la liste : son secteur (pas
 *  dans l'arbre, qui le dit une fois au-dessus), son produit (sa vignette, son nom sur
 *  une ligne à lui), son rythme, ses numéros, et de quoi en faire un nouveau.
 *
 *  `date` : la date selon laquelle la liste est triée, ajoutée à ce qu'il en dit — un
 *  tri par date qu'on ne verrait pas ne se lirait pas. */
import { computed } from 'vue'
import { ChevronRight, Clock, Plus } from 'lucide-vue-next'
import type { BulletinMeta } from '../../api'
import { describe, issuesOf, schedule, statusOf } from '../../catalog'
import { formatDayOf, formatWhen, t } from '../../i18n'
import { library } from '../../library'
import { newIssueOf, newPublication } from '../../newPublication'
import { href } from '../../router'
import KindTile from './KindTile.vue'
import ServiceIcon from './ServiceIcon.vue'

const props = withDefaults(defineProps<{ tpl: BulletinMeta; sector?: boolean; date?: 'created' | 'updated' | null }>(), {
  sector: true,
  date: null,
})

/** « 31 numéros », et le dernier : « N° 31 · 1–10 nov. 2026, publié le 1 nov. » */
const summary = computed(() => {
  const list = issuesOf(library.items, props.tpl.id)
  const last = list[0]
  const count = t(props.tpl.kind === 'flash' ? 'count.flashes' : 'count.issues', { count: list.length })
  if (!last) return { count, last: t('templates.noIssue') }
  const state = statusOf(last)
  const when =
    state === 'draft'
      ? t(last.preparedAt ? 'templates.autoDraft' : 'templates.draft')
      : t('templates.publishedOn', { date: formatDayOf(last.publishedAt ?? 0) })
  return { count, last: t('templates.last', { issue: describe(last).detail, state: when }) }
})

const dated = computed(() => {
  if (props.date === 'created' && props.tpl.createdAt) return t('templates.created', { date: formatDayOf(props.tpl.createdAt) })
  if (props.date === 'updated' && props.tpl.updatedAt) return t('home.modified', { when: formatWhen(props.tpl.updatedAt) })
  return null
})
const open = computed(() => href({ name: 'template', id: props.tpl.id }))
</script>

<template>
  <div class="bs-card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
    <span class="flex shrink-0 items-center gap-1.5">
      <ServiceIcon v-if="sector" :service="tpl.service" size="md" />
      <!-- la vignette est celle du produit : son nom au survol (l'infobulle de wagtail) -->
      <KindTile
        :kind="tpl.kind"
        template
        size="md"
        :image="tpl.productImage"
        data-controller="w-tooltip"
        :data-w-tooltip-content-value="t('templates.product', { title: tpl.parentTitle })"
      />
    </span>
    <div class="flex min-w-0 flex-[1_1_340px] flex-col gap-0.5">
      <a :href="open" class="text-[15px] font-semibold text-slate-900 hover:text-sky-800 hover:underline">
        {{ tpl.title }}
      </a>
      <span class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500">
        <span class="font-medium" :class="tpl.kind === 'flash' ? 'text-violet-700' : 'text-sky-700'">
          {{ t(`kind.${tpl.kind}`) }}
        </span>
        <span>{{ tpl.kind === 'flash' ? t('schedule.onDemand') : t(`cadence.${tpl.cadence}`) }}</span>
        <span class="flex items-center gap-1">
          <Clock :size="13" aria-hidden="true" />
          {{ schedule(tpl) ? t('templates.draftSchedule', { schedule: schedule(tpl)! }) : t('schedule.none') }}
        </span>
      </span>
      <!-- toujours sur sa ligne, avec la date du tri : des lignes de même hauteur, le nom
           du produit abrégé s'il le faut (entier au survol de sa vignette) -->
      <span class="flex min-w-0 gap-2.5 text-[13px] text-slate-500">
        <span class="truncate">{{ t('templates.product', { title: tpl.parentTitle }) }}</span>
        <span v-if="dated" class="shrink-0 font-medium text-slate-600">{{ dated }}</span>
      </span>
    </div>
    <a :href="open" class="flex min-w-0 flex-[0_1_240px] flex-col text-slate-800 hover:text-sky-800">
      <span class="font-semibold">{{ summary.count }}</span>
      <span class="truncate text-[13px] text-slate-500">{{ summary.last }}</span>
    </a>
    <button
      type="button"
      class="bs-btn bs-btn-secondary text-sky-700!"
      :disabled="newPublication.creating === tpl.id"
      @click="newIssueOf(tpl)"
    >
      <Plus :size="15" aria-hidden="true" />
      {{ t(newPublication.creating === tpl.id ? 'newPublication.creating' : tpl.kind === 'flash' ? 'templates.newFlash' : 'templates.newIssue') }}
    </button>
    <a :href="open" :aria-label="t('templates.open', { title: tpl.title })" class="bs-btn bs-btn-icon">
      <ChevronRight :size="18" class="rtl:rotate-180" aria-hidden="true" />
    </a>
  </div>
</template>

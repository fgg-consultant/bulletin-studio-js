<script setup lang="ts">
/** L'accueil, d'après la maquette « Bulletin module: template thumbnails » (déc. 2026) :
 *  ce qui attend l'office d'abord (les brouillons préparés tout seuls), puis deux
 *  cartes. Bulletins : les chiffres, et de quoi en commencer un — la couverture d'un
 *  modèle, dont un clic fait le numéro de la période en cours (le chemin de « Nouveau
 *  numéro »). Modèles : ce qu'ils sont, et leurs couvertures, qui les ouvrent. Ensuite ce qui reste à publier et les dernières publications. */
import { computed, onMounted } from 'vue'
import { Bell, ChevronRight, FileText, Info, LayoutTemplate, Megaphone, Plus } from 'lucide-vue-next'
import type { BulletinMeta } from '../api'
import { counts, describe, nextAutoDraft, notifications, recent, templatesOfKind, toPublish } from '../catalog'
import { siteToday } from '../fields'
import { formatAge, formatDayAt, formatWhen, t } from '../i18n'
import { library, refresh } from '../library'
import { newIssueOf, newPublication } from '../newPublication'
import { href } from '../router'
import CoverItem from '../components/studio/CoverItem.vue'
import KindTile from '../components/studio/KindTile.vue'
import ServiceIcon from '../components/studio/ServiceIcon.vue'
import StatusPills from '../components/studio/StatusPills.vue'
import StudioLayout from '../components/studio/StudioLayout.vue'

onMounted(refresh)

const today = siteToday()
const DAY = 86_400_000

/** chaque ligne avec son nom et son détail (« Météo journalière », « N° 312 · 8 nov. ») */
const rows = (list: BulletinMeta[]) => list.map((b) => ({ b, ...describe(b) }))
const waiting = computed(() => rows(notifications(library.items)))
const pending = computed(() => rows(toPublish(library.items)))
const latest = computed(() => rows(recent(library.items)))
const n = computed(() => counts(library.items))
const nextDraft = computed(() => nextAutoDraft(library.items))
const lastPublished = computed(() => latest.value[0]?.b ?? null)

const bulletinTemplates = computed(() => templatesOfKind(library.items, 'bulletin'))
const flashTemplates = computed(() => templatesOfKind(library.items, 'flash'))

/** une phrase dont un mot mène ailleurs : ses deux moitiés, autour de `{link}` */
function around(key: string): [string, string] {
  const [before, after = ''] = t(key, { link: '\u0000' }).split('\u0000')
  return [before, after]
}
const startHint = around('home.startHint')
const templatesHint = around('home.templatesHint')

/** l'autre carte de la page, sous les yeux, et le focus sur son titre */
function show(id: string) {
  const el = document.getElementById(id)
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  el?.querySelector<HTMLElement>('h2 a')?.focus({ preventScroll: true })
}

const editor = (id: number) => href({ name: 'editor', id })
</script>

<template>
  <StudioLayout section="home">
    <h1 class="sr-only">{{ t('home.title') }}</h1>

    <!-- les brouillons préparés automatiquement : l'office les relit, puis publie -->
    <section
      v-if="waiting.length"
      aria-labelledby="bs-notifications"
      class="overflow-hidden rounded-xl border border-orange-200 bg-white"
    >
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-orange-50 px-5 py-4">
        <span class="flex size-8 items-center justify-center rounded-lg bg-orange-100 text-orange-700" aria-hidden="true">
          <Bell :size="17" />
        </span>
        <h2 id="bs-notifications" class="m-0 text-base font-semibold text-slate-900">
          {{ t('home.notifications') }} <span class="text-orange-800">· {{ waiting.length }}</span>
        </h2>
        <p class="m-0 min-w-0 flex-[1_1_320px] text-[13px] text-orange-900">{{ t('home.notificationsHint') }}</p>
      </div>
      <ul class="m-0 list-none p-0">
        <li
          v-for="{ b, name, detail } in waiting"
          :key="b.id"
          class="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-orange-100 px-5 py-3.5"
        >
          <span class="flex shrink-0 items-center gap-1.5">
            <ServiceIcon :service="b.service" size="md" />
            <KindTile :kind="b.kind" size="md" />
          </span>
          <span class="flex min-w-0 flex-[1_1_300px] flex-col">
            <span class="font-semibold text-slate-900">
              {{ name }} <span class="font-medium text-slate-600">— {{ detail }}</span>
            </span>
            <span class="text-[13px] text-slate-500">{{ t('home.prepared', { when: formatWhen(b.preparedAt!) }) }}</span>
          </span>
          <span
            class="bs-pill"
            :class="Date.now() - b.preparedAt! > DAY ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-600'"
          >
            {{ t('home.waiting', { age: formatAge(b.preparedAt!) }) }}
          </span>
          <a :href="editor(b.id)" class="bs-btn bs-btn-primary">{{ t('home.review') }}</a>
        </li>
      </ul>
    </section>

    <!-- BULLETINS : les chiffres, et de quoi en commencer un -->
    <section
      id="bs-home-bulletins"
      aria-labelledby="bs-home-bulletins-title"
      class="min-w-0 scroll-mt-6 rounded-3xl border border-slate-200 bg-white px-7 pt-6 pb-7"
    >
      <h2 id="bs-home-bulletins-title" class="m-0">
        <a
          :href="href({ name: 'bulletins', query: {} })"
          class="bs-focus flex items-center gap-4 rounded-lg text-slate-900 no-underline hover:text-sky-800"
        >
          <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-800" aria-hidden="true">
            <FileText :size="20" />
          </span>
          <span class="grow text-xl font-semibold">{{ t('nav.bulletins') }}</span>
          <ChevronRight :size="20" class="text-slate-600 rtl:rotate-180" aria-hidden="true" />
        </a>
      </h2>
      <p class="m-0 mt-5 flex items-baseline gap-3">
        <span class="text-[56px] leading-none font-bold text-slate-900">{{ n.publications.total }}</span>
        <span class="text-lg text-slate-500">
          {{
            n.publications.drafts
              ? t('home.includingDrafts', { count: n.publications.drafts })
              : t('home.publicationsWord', { count: n.publications.total })
          }}
        </span>
      </p>
      <p class="m-0 mt-[18px] flex flex-wrap gap-2.5">
        <span class="rounded-full bg-sky-100 px-4 py-1.5 text-[15px] font-medium text-sky-800">
          {{ t('count.bulletins', { count: n.publications.bulletin }) }}
        </span>
        <span class="rounded-full bg-violet-100 px-4 py-1.5 text-[15px] font-medium text-violet-800">
          {{ t('count.flashes', { count: n.publications.flash }) }}
        </span>
      </p>
      <p class="m-0 mt-[22px] border-t border-slate-100 pt-4 text-[15px] leading-normal text-slate-600">
        <template v-if="lastPublished">
          {{ t('home.lastPublication') }}
          <strong class="font-semibold text-slate-900">{{ lastPublished.title }}</strong>,
          {{ formatWhen(lastPublished.publishedAt!) }}
        </template>
        <template v-else>{{ t('home.noPublication') }}</template>
      </p>

      <div class="mt-5 border-t border-slate-100 pt-[22px]">
        <div class="flex items-center gap-3">
          <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-800" aria-hidden="true">
            <FileText :size="16" />
          </span>
          <h3 class="m-0 text-[15px] font-semibold text-slate-900">{{ t('home.startBulletin') }}</h3>
        </div>
        <p class="m-0 mt-1 text-[13.5px] leading-normal text-slate-500">
          {{ startHint[0]
          }}<button
            type="button"
            class="bs-focus cursor-pointer rounded-sm border-0 bg-transparent p-0 font-semibold text-sky-800 underline-offset-2 hover:underline"
            @click="show('bs-home-templates')"
          >{{ t('nav.templates') }}</button>{{ startHint[1] }}
        </p>
        <div v-if="bulletinTemplates.length" class="mt-4 flex flex-wrap gap-x-4 gap-y-5">
          <!-- un clic : le numéro de la période en cours ; la fenêtre ne paraît que s'il existe déjà -->
          <CoverItem
            v-for="tpl in bulletinTemplates"
            :key="tpl.id"
            :tpl="tpl"
            :label="t('home.newBulletinFrom', { name: tpl.title })"
            :busy="newPublication.creating === tpl.id"
            :disabled="newPublication.creating != null"
            @pick="newIssueOf(tpl)"
          />
        </div>
        <p v-else-if="library.loaded" class="m-0 mt-4 text-[13.5px] text-slate-500">
          {{ t('home.noBulletinTemplate') }}
          <a :href="href({ name: 'newTemplate' })" class="font-semibold text-sky-800">{{ t('templates.create') }}</a>
        </p>
      </div>

      <div class="mt-6 border-t border-slate-100 pt-[22px]">
        <div class="flex items-center gap-3">
          <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-800" aria-hidden="true">
            <Megaphone :size="16" />
          </span>
          <h3 class="m-0 text-[15px] font-semibold text-slate-900">{{ t('home.startFlash') }}</h3>
        </div>
        <div v-if="flashTemplates.length" class="mt-4 flex flex-wrap gap-x-4 gap-y-5">
          <!-- un clic : le numéro de la période en cours ; la fenêtre ne paraît que s'il existe déjà -->
          <CoverItem
            v-for="tpl in flashTemplates"
            :key="tpl.id"
            :tpl="tpl"
            :label="t('home.newFlashFrom', { name: tpl.title })"
            :busy="newPublication.creating === tpl.id"
            :disabled="newPublication.creating != null"
            @pick="newIssueOf(tpl)"
          />
        </div>
        <p v-else-if="library.loaded" class="m-0 mt-4 text-[13.5px] text-slate-500">
          {{ t('home.noFlashTemplate') }}
          <a :href="href({ name: 'newTemplate' })" class="font-semibold text-sky-800">{{ t('templates.create') }}</a>
        </p>
      </div>

    </section>

    <!-- MODÈLES : ce qu'ils sont, et leurs couvertures, qui les ouvrent -->
    <section
      id="bs-home-templates"
      aria-labelledby="bs-home-templates-title"
      class="min-w-0 scroll-mt-6 rounded-3xl border border-slate-200 bg-white px-7 pt-6 pb-7"
    >
      <h2 id="bs-home-templates-title" class="m-0">
        <a :href="href({ name: 'templates' })" class="bs-focus flex items-center gap-4 rounded-lg text-slate-900 no-underline hover:text-sky-800">
          <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700" aria-hidden="true">
            <LayoutTemplate :size="20" />
          </span>
          <span class="grow text-xl font-semibold">{{ t('nav.templates') }}</span>
          <ChevronRight :size="20" class="text-slate-600 rtl:rotate-180" aria-hidden="true" />
        </a>
      </h2>
      <div role="note" class="mt-5 flex gap-3 rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3.5">
        <Info :size="20" class="mt-px shrink-0 text-amber-800" aria-hidden="true" />
        <div class="text-sm leading-relaxed text-amber-950">
          <p class="m-0">
            <strong class="font-semibold">{{ t('home.whatAreTemplates') }}</strong> {{ t('home.templatesAre') }}
          </p>
          <p class="m-0 mt-1.5">
            {{ templatesHint[0]
            }}<button
              type="button"
              class="bs-focus cursor-pointer rounded-sm border-0 bg-transparent p-0 font-semibold text-sky-800 underline-offset-2 hover:underline"
              @click="show('bs-home-bulletins')"
            >{{ t('nav.bulletins') }}</button>{{ templatesHint[1] }}
          </p>
        </div>
      </div>
      <p class="m-0 mt-5 flex items-baseline gap-3">
        <span class="text-[56px] leading-none font-bold text-slate-900">{{ n.templates.total }}</span>
        <span class="text-lg text-slate-500">{{ t('home.templatesWord', { count: n.templates.total }) }}</span>
      </p>
      <p class="m-0 mt-[18px] flex flex-wrap gap-2.5">
        <span class="rounded-full bg-sky-100 px-4 py-1.5 text-[15px] font-medium text-sky-800">
          {{ t('count.bulletins', { count: n.templates.bulletin }) }}
        </span>
        <span class="rounded-full bg-violet-100 px-4 py-1.5 text-[15px] font-medium text-violet-800">
          {{ t('count.flashes', { count: n.templates.flash }) }}
        </span>
      </p>
      <p class="m-0 mt-[22px] border-t border-slate-100 pt-4 text-[15px] leading-normal text-slate-600">
        <template v-if="nextDraft">
          {{ t('home.nextDraft') }}
          <strong class="font-semibold text-slate-900">{{ nextDraft.template.title }}</strong>,
          {{ formatDayAt(nextDraft.at.slice(0, 10), nextDraft.at.slice(11, 16), today) }}
        </template>
        <template v-else>{{ t('home.noNextDraft') }}</template>
      </p>

      <div class="mt-5 border-t border-slate-100 pt-[22px]">
        <div class="flex items-center gap-3">
          <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-800" aria-hidden="true">
            <FileText :size="16" />
          </span>
          <h3 class="m-0 text-[15px] font-semibold text-slate-900">{{ t('home.bulletinTemplates') }}</h3>
          <span class="text-sm text-slate-500">{{ bulletinTemplates.length }}</span>
        </div>
        <div v-if="bulletinTemplates.length" class="mt-4 flex flex-wrap gap-x-4 gap-y-5">
          <CoverItem v-for="tpl in bulletinTemplates" :key="tpl.id" :tpl="tpl" :href="href({ name: 'template', id: tpl.id })" />
        </div>
      </div>

      <div class="mt-6 border-t border-slate-100 pt-[22px]">
        <div class="flex items-center gap-3">
          <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-800" aria-hidden="true">
            <Megaphone :size="16" />
          </span>
          <h3 class="m-0 text-[15px] font-semibold text-slate-900">{{ t('home.flashTemplates') }}</h3>
          <span class="text-sm text-slate-500">{{ flashTemplates.length }}</span>
        </div>
        <div class="mt-4 flex flex-wrap gap-x-4 gap-y-5">
          <CoverItem v-for="tpl in flashTemplates" :key="tpl.id" :tpl="tpl" :href="href({ name: 'template', id: tpl.id })" />
          <a
            :href="href({ name: 'newTemplate' })"
            class="bs-focus flex h-[148px] w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-slate-400 bg-slate-50 text-[13px] font-medium text-slate-600 no-underline hover:border-sky-600 hover:text-sky-800"
          >
            <Plus :size="22" aria-hidden="true" />
            {{ t('home.addTemplate') }}
          </a>
        </div>
      </div>
    </section>

    <div class="flex flex-wrap items-start gap-4">
      <section aria-labelledby="bs-to-publish" class="bs-card min-w-0 flex-[1_1_420px]">
        <div class="px-5 pt-4 pb-3">
          <h2 id="bs-to-publish" class="m-0 text-[15px] font-semibold text-slate-900">
            {{ t('home.toPublish') }} <span class="font-medium text-slate-500">· {{ pending.length }}</span>
          </h2>
          <p class="m-0 mt-0.5 text-[13px] text-slate-500">{{ t('home.toPublishHint') }}</p>
        </div>
        <ul v-if="pending.length" class="m-0 list-none p-0">
          <li v-for="{ b, name, detail } in pending" :key="b.id" class="border-t border-slate-100">
            <a :href="editor(b.id)" class="bs-focus flex items-center gap-3 px-5 py-3 text-slate-800 hover:bg-slate-50">
              <span class="flex shrink-0 items-center gap-1.5">
                <ServiceIcon :service="b.service" />
                <KindTile :kind="b.kind" />
              </span>
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate font-semibold">{{ name }}</span>
                <span class="text-[13px] text-slate-500">
                  {{ detail }}<template v-if="b.updatedAt"> · {{ t('home.modified', { when: formatWhen(b.updatedAt) }) }}</template>
                </span>
              </span>
              <StatusPills :live="b.live" :has-unpublished-changes="b.hasUnpublishedChanges" />
            </a>
          </li>
        </ul>
        <p v-else class="m-0 border-t border-slate-100 px-5 py-4 text-slate-500">{{ t('home.nothingToPublish') }}</p>
      </section>

      <section aria-labelledby="bs-recent" class="bs-card min-w-0 flex-[1_1_420px]">
        <h2 id="bs-recent" class="m-0 px-5 pt-4 pb-3 text-[15px] font-semibold text-slate-900">{{ t('home.recent') }}</h2>
        <ul v-if="latest.length" class="m-0 list-none p-0">
          <li v-for="{ b, name, detail } in latest" :key="b.id" class="border-t border-slate-100">
            <a :href="editor(b.id)" class="bs-focus flex items-center gap-3 px-5 py-3 text-slate-800 hover:bg-slate-50">
              <span class="flex shrink-0 items-center gap-1.5">
                <ServiceIcon :service="b.service" />
                <KindTile :kind="b.kind" />
              </span>
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate font-semibold">{{ name }}</span>
                <span class="text-[13px] text-slate-500">{{ detail }}</span>
              </span>
              <span class="shrink-0 text-[13px] text-slate-500">{{ formatWhen(b.publishedAt!) }}</span>
            </a>
          </li>
        </ul>
        <p v-else class="m-0 border-t border-slate-100 px-5 py-4 text-slate-500">{{ t('home.noRecent') }}</p>
      </section>
    </div>
  </StudioLayout>
</template>

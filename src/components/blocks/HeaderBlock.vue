<script setup lang="ts">
import { computed, ref } from 'vue'
import { Ban, CalendarPlus, Plus, X } from 'lucide-vue-next'
import { headerDark, headerInk, TRANSPARENT } from '../../colors'
import { FIELDS, fieldLabel, type Field } from '../../fields'
import { t } from '../../i18n'
import { doc, uid } from '../../store'
import type { HeaderBlock } from '../../types'
import FieldText from '../FieldText.vue'

const props = defineProps<{ block: HeaderBlock; selected: boolean }>()

/** dans un flash, chaque ligne compte : un sous-titre ou des badges laissés vides ne
 *  gardent leur place que le temps de les remplir */
const compact = computed(() => doc.kind === 'flash' && !props.selected)

const swatches = ['#175243', '#0c4a6e', '#1e293b', '#7f1d1d', '#b45309', '#f1f5f9']
/** sans couleur : un bulletin seulement. Le bandeau d'un flash se pose sur sa carte ou
 *  son image, il lui faut un fond pour se lire */
const bare = computed(() => doc.kind === 'bulletin')

/** son texte suit son fond (colors.ts) : le titre, la première ligne et les badges d'une
 *  couleur, le résumé d'une autre, plus douce */
const ink = computed(() => headerInk(props.block.bg, !!props.block.image))
const dark = computed(() => headerDark(props.block.bg, !!props.block.image))

/** La photo du service ou du produit, sous la couleur, qui devient un voile : celles
 *  qu'offre la page, et celle du bloc si elle n'en est plus (le modèle d'un autre
 *  produit, une bannière changée depuis), qu'on puisse l'enlever. Pas dans un flash,
 *  dont le fond est déjà une carte ou une image. */
const photos = computed(() => (doc.kind === 'bulletin' ? doc.backgrounds : []))
const canPhoto = computed(() => doc.kind === 'bulletin' && (photos.value.length > 0 || !!props.block.image))

// une date s'insère là où est le curseur, dans l'un des textes de l'en-tête : les
// boutons ne prennent pas le focus (mousedown.prevent), le texte le garde
const inField = ref(false)
const track = (e: FocusEvent) => {
  inField.value = e.type === 'focusin' && (e.target as HTMLElement).matches('[data-fields]')
}
function insert(field: Field) {
  if (inField.value) document.execCommand('insertText', false, `{${field}}`)
}
</script>

<template>
  <div
    class="bs-header rounded-lg px-8 py-9 transition-colors"
    :class="[block.image && 'bs-header-photo', block.bg === TRANSPARENT && 'bs-header-bare']"
    :style="{ backgroundColor: block.bg, color: ink.title }"
    @focusin="track"
    @focusout="track"
  >
    <img v-if="block.image" :src="block.image.src" alt="" class="bs-header-image" />
    <!-- la première ligne se masque comme un badge se retire, mais garde son texte :
         « + Première ligne » la remet telle qu'elle était -->
    <div v-if="!block.hideEyebrow" class="flex items-center gap-3">
      <span class="h-px w-8 shrink-0" :class="dark ? 'bg-current/55' : 'bg-current'" />
      <FieldText
        v-model="block.eyebrow"
        :placeholder="t('header.eyebrow')"
        class="text-xs font-semibold tracking-[0.15em] uppercase outline-none"
      />
      <button
        v-if="selected"
        class="-ml-1 rounded-full p-0.5 opacity-60 hover:opacity-100"
        :title="t('header.hideEyebrow')"
        :aria-label="t('header.hideEyebrow')"
        @click.stop="block.hideEyebrow = true"
      >
        <X :size="12" />
      </button>
    </div>
    <button
      v-else-if="selected"
      class="flex items-center gap-1 rounded-full border border-dashed px-3 py-1 text-xs font-medium opacity-70 hover:opacity-100"
      :class="dark ? 'border-white/40' : 'border-slate-400'"
      @click.stop="block.hideEyebrow = false"
    >
      <Plus :size="11" /> {{ t('header.showEyebrow') }}
    </button>

    <FieldText
      v-model="block.title"
      tag="h1"
      :placeholder="t('header.title')"
      class="bs-header-title text-4xl leading-tight font-extrabold tracking-tight text-inherit outline-none"
      :class="block.hideEyebrow && !selected ? 'mt-0' : 'mt-4'"
    />

    <FieldText
      v-show="!compact || block.subtitle.trim()"
      v-model="block.subtitle"
      tag="p"
      :placeholder="t('header.subtitle')"
      class="bs-header-sub mt-4 max-w-2xl text-base leading-relaxed outline-none"
      :style="{ color: ink.sub }"
    />

    <div v-show="!compact || block.badges.length" class="bs-badges mt-6 flex flex-wrap items-center gap-2">
      <span
        v-for="badge in block.badges"
        :key="badge.id"
        class="flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium"
        :class="dark ? 'border-current/45 bg-white/10' : 'border-current/25 bg-white/60'"
      >
        <FieldText v-model="badge.text" class="outline-none" />
        <button
          v-if="selected"
          class="-mr-1 rounded-full p-0.5 opacity-60 hover:opacity-100"
          :title="t('header.removeBadge')"
          @click.stop="block.badges.splice(block.badges.indexOf(badge), 1)"
        >
          <X :size="11" />
        </button>
      </span>
      <button
        v-if="selected"
        class="flex items-center gap-1 rounded-full border border-dashed px-3 py-1 text-xs font-medium opacity-70 hover:opacity-100"
        :class="dark ? 'border-white/40' : 'border-slate-400'"
        @click.stop="block.badges.push({ id: uid(), text: t('header.badge') })"
      >
        <Plus :size="11" /> {{ t('header.badge') }}
      </button>
    </div>

    <div
      v-if="selected"
      class="mt-6 flex w-fit flex-wrap items-center gap-1.5 rounded-lg bg-white/95 p-2 shadow"
      :title="inField ? '' : t('header.fieldsHint')"
      @click.stop
    >
      <span class="flex items-center gap-1 px-1 text-xs font-medium text-slate-600">
        <CalendarPlus :size="13" /> {{ t('header.insertDate') }}
      </span>
      <button
        v-for="f in FIELDS"
        :key="f"
        class="rounded border border-slate-200 px-2 py-0.5 text-xs text-slate-700 enabled:hover:border-sky-600 enabled:hover:text-sky-700 disabled:opacity-40"
        :disabled="!inField"
        @mousedown.prevent
        @click="insert(f)"
      >
        {{ fieldLabel(f) }}
      </button>
    </div>

    <div v-if="selected" class="mt-2 flex w-fit items-center gap-2 rounded-lg bg-white/95 p-2 shadow" @click.stop>
      <span class="px-1 text-xs font-medium text-slate-600">{{ t('header.background') }}</span>
      <button
        v-for="c in swatches"
        :key="c"
        class="size-5 rounded-full border border-slate-300 p-0"
        :class="block.bg === c && 'ring-2 ring-sky-600 ring-offset-1'"
        :style="{ backgroundColor: c }"
        :title="c"
        @click="block.bg = c"
      />
      <!-- un damier : la page, ou la photo, se voit au travers -->
      <button
        v-if="bare"
        class="bs-swatch-transparent size-5 rounded-full border border-slate-300 p-0"
        :class="block.bg === TRANSPARENT && 'ring-2 ring-sky-600 ring-offset-1'"
        :aria-pressed="block.bg === TRANSPARENT"
        :aria-label="t('header.transparent')"
        :title="t('header.transparent')"
        @click="block.bg = TRANSPARENT"
      />
      <!-- le sélecteur ne connaît que #rrggbb : sans couleur, il part du blanc -->
      <input
        :value="block.bg === TRANSPARENT ? '#ffffff' : block.bg"
        type="color"
        :aria-label="t('header.customColor')"
        class="size-6 cursor-pointer rounded border border-slate-300"
        @input="block.bg = ($event.target as HTMLInputElement).value"
      />
    </div>

    <div v-if="selected && canPhoto" class="mt-2 flex w-fit items-center gap-2 rounded-lg bg-white/95 p-2 shadow" @click.stop>
      <span class="px-1 text-xs font-medium text-slate-600">{{ t('header.photo') }}</span>
      <button
        class="flex h-7 w-11 items-center justify-center rounded border border-slate-300 bg-white p-0 text-slate-500 hover:text-slate-800"
        :class="!block.image && 'ring-2 ring-sky-600 ring-offset-1'"
        :aria-pressed="!block.image"
        :aria-label="t('header.noPhoto')"
        :title="t('header.noPhoto')"
        @click="block.image = null"
      >
        <Ban :size="14" />
      </button>
      <button
        v-for="p in photos"
        :key="p.id"
        class="h-7 w-11 overflow-hidden rounded border border-slate-300 p-0"
        :class="block.image?.id === p.id && 'ring-2 ring-sky-600 ring-offset-1'"
        :aria-pressed="block.image?.id === p.id"
        :aria-label="t(`header.photoOf.${p.source}`, { name: p.name })"
        :title="t(`header.photoOf.${p.source}`, { name: p.name })"
        @click="block.image = { id: p.id, src: p.src }"
      >
        <img :src="p.src" alt="" class="size-full object-cover" />
      </button>
    </div>
  </div>
</template>

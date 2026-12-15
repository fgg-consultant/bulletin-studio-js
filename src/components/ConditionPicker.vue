<script setup lang="ts">
/** La condition d'une ville, choisie sur son icône : la liste d'un select natif n'a que
 *  du texte, et c'est l'icône que la carte et la grille des villes montrent.
 *
 *  Une liste déroulante qui se tient comme un select (le motif « combobox » select-only
 *  de l'ARIA) : le bouton garde le focus et désigne l'option active ; flèches, Début,
 *  Fin, Page, Entrée, Espace, Échap et la frappe des premières lettres y font ce
 *  qu'elles font dans un select. Posée sur la page comme le sélecteur d'emojis, que le
 *  défilement du panneau ne la coupe pas ; elle se ferme quand il défile, comme un
 *  select. */
import { computed, nextTick, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import { Check, ChevronDown } from 'lucide-vue-next'
import type { WeatherCondition } from '../api'
import { t } from '../i18n'

const props = defineProps<{
  /** le libellé de la condition de la ville ; '' : sans condition */
  value: string
  /** son icône : celle de la ville, même si le site n'a plus sa condition */
  icon: string | null
  conditions: WeatherCondition[]
  /** le nom accessible : « Condition à Ouagadougou » */
  label: string
}>()

const emit = defineEmits<{ pick: [label: string] }>()

const MAX_HEIGHT = 288
/** assez large pour lire « Averses de pluie et orages » quand le panneau est étroit */
const MIN_WIDTH = 224
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase()

interface Option {
  value: string
  label: string
  icon: string | null
}

/** sans condition d'abord ; une condition que le site n'a plus (renommée, supprimée)
 *  reste dans la liste, sinon la ville semblerait en avoir une autre */
const options = computed<Option[]>(() => {
  const list: Option[] = [{ value: '', label: t('forecastSettings.noCondition'), icon: null }]
  if (props.value && !props.conditions.some((c) => c.label === props.value))
    list.push({ value: props.value, label: props.value, icon: props.icon })
  return list.concat(props.conditions.map((c) => ({ value: c.label, label: c.label, icon: c.icon })))
})
const selected = computed(() => options.value.findIndex((o) => o.value === props.value))

const id = useId()
const optionId = (i: number) => `${id}-${i}`
const open = ref(false)
const active = ref(0)
const button = ref<HTMLButtonElement>()
const list = ref<HTMLElement>()
const pos = reactive({ top: 0, left: 0, width: 0, maxHeight: MAX_HEIGHT })

/** sous le bouton, vers l'intérieur de l'écran ; au-dessus s'il n'y a pas la place */
function place() {
  const a = button.value?.getBoundingClientRect()
  if (!a || !list.value) return
  const width = Math.max(a.width, MIN_WIDTH)
  const rtl = getComputedStyle(button.value!).direction === 'rtl'
  pos.width = width
  pos.left = Math.max(8, Math.min(rtl ? a.right - width : a.left, innerWidth - width - 8))
  const height = Math.min(list.value.scrollHeight, MAX_HEIGHT)
  const below = innerHeight - a.bottom - 12
  const above = a.top - 12
  if (height <= below || below >= above) {
    pos.maxHeight = Math.min(MAX_HEIGHT, below)
    pos.top = a.bottom + 4
  } else {
    pos.maxHeight = Math.min(MAX_HEIGHT, above)
    pos.top = a.top - 4 - Math.min(height, pos.maxHeight)
  }
}

/** l'option active dans la partie visible de la liste ; centrée à l'ouverture */
function reveal(center = false) {
  const box = list.value
  const el = box?.children[active.value] as HTMLElement | undefined
  if (!box || !el) return
  if (center) box.scrollTop = el.offsetTop - (box.clientHeight - el.offsetHeight) / 2
  else if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop
  else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight)
    box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight
}

async function show(at = Math.max(0, selected.value)) {
  active.value = at
  if (open.value) return reveal()
  open.value = true
  await nextTick()
  place()
  reveal(true)
}

const close = () => (open.value = false)

function choose(i: number) {
  const o = options.value[i]
  close()
  if (o && o.value !== props.value) emit('pick', o.value)
}

/** au clavier, l'option active se déplace ; la liste s'ouvre si elle ne l'est pas */
function move(i: number) {
  const at = Math.max(0, Math.min(options.value.length - 1, i))
  open.value ? ((active.value = at), reveal()) : show(at)
}

// la frappe des premières lettres : la même répétée passe d'une option à la suivante
let typed = ''
let typedAt = 0
function typeahead(key: string) {
  const now = Date.now()
  typed = now - typedAt > 600 ? key : typed + key
  typedAt = now
  const q = fold(typed)
  const repeated = [...q].every((c) => c === q[0])
  const all = options.value
  const from = open.value ? active.value : Math.max(0, selected.value)
  const find = (prefix: string, start: number) => {
    for (let k = 0; k < all.length; k++) {
      const i = (start + k) % all.length
      if (fold(all[i].label).startsWith(prefix)) return i
    }
    return -1
  }
  let i = find(q, q.length === 1 ? from + 1 : from)
  if (i < 0 && repeated) i = find(q[0], from + 1)
  if (i >= 0) move(i)
}

function onKey(e: KeyboardEvent) {
  const page = 8
  const key = e.key
  if (key === 'Tab') return close()
  if (key === 'Escape') {
    if (!open.value) return
    // sinon l'éditeur désélectionne aussi le bloc
    e.preventDefault()
    e.stopPropagation()
    return close()
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    e.preventDefault()
    if (!open.value) return show()
    if (e.altKey) return key === 'ArrowUp' ? choose(active.value) : undefined
    return move(active.value + (key === 'ArrowDown' ? 1 : -1))
  }
  if (key === 'Home' || key === 'End' || key === 'PageUp' || key === 'PageDown') {
    e.preventDefault()
    const to = { Home: 0, End: options.value.length - 1, PageUp: active.value - page, PageDown: active.value + page }
    return move(to[key])
  }
  if (key === 'Enter' || (key === ' ' && !(typed && Date.now() - typedAt <= 600))) {
    e.preventDefault()
    return open.value ? choose(active.value) : show()
  }
  if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    typeahead(key)
  }
}

/** un clic hors du bouton et de la liste, le panneau qui défile, la fenêtre qui change
 *  de taille : la liste se ferme */
function onDown(e: Event) {
  const path = e.composedPath()
  if (!path.includes(button.value!) && !(list.value && path.includes(list.value))) close()
}
function onScroll(e: Event) {
  if (!(list.value && list.value.contains(e.target as Node))) close()
}

function listen(on: boolean) {
  const listeners = [
    [document, 'mousedown', onDown, true],
    [window, 'scroll', onScroll, true],
    [window, 'resize', close, false],
  ] as const
  for (const [target, type, fn, capture] of listeners)
    on ? target.addEventListener(type, fn, capture) : target.removeEventListener(type, fn, capture)
}
watch(open, listen)
onBeforeUnmount(() => open.value && listen(false))
</script>

<template>
  <button
    ref="button"
    type="button"
    role="combobox"
    :aria-label="label"
    :title="value || t('forecastSettings.noCondition')"
    aria-haspopup="listbox"
    :aria-expanded="open"
    :aria-controls="open ? `${id}-list` : undefined"
    :aria-activedescendant="open ? optionId(active) : undefined"
    class="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded border border-slate-200 bg-white ps-1 pe-1 text-start text-xs text-slate-800 hover:border-slate-400 focus:outline-1 focus:outline-sky-600"
    @click="open ? close() : show()"
    @keydown="onKey"
    @blur="close"
  >
    <img v-if="icon" :src="icon" alt="" class="size-5 shrink-0" />
    <span v-else class="size-5 shrink-0" />
    <span class="min-w-0 flex-1 truncate">{{ value || t('forecastSettings.noCondition') }}</span>
    <ChevronDown :size="14" class="shrink-0 text-slate-500" aria-hidden="true" />
  </button>
  <Teleport to="body">
    <!-- mousedown.prevent : le focus reste au bouton, qui ne se ferme pas en le perdant -->
    <div
      v-if="open"
      :id="`${id}-list`"
      ref="list"
      role="listbox"
      :aria-label="label"
      class="fixed z-[60] overflow-y-auto overscroll-contain rounded-md border border-slate-200 bg-white p-1 shadow-lg"
      :style="{ top: `${pos.top}px`, left: `${pos.left}px`, width: `${pos.width}px`, maxHeight: `${pos.maxHeight}px` }"
      @mousedown.prevent
    >
      <div
        v-for="(o, i) in options"
        :id="optionId(i)"
        :key="i"
        role="option"
        :aria-selected="i === selected"
        class="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs leading-tight"
        :class="[i === active ? 'bg-sky-50 text-slate-900' : 'text-slate-700', i === selected && 'font-medium']"
        @mousemove="active = i"
        @click="choose(i)"
      >
        <img v-if="o.icon" :src="o.icon" alt="" class="size-6 shrink-0" />
        <span v-else class="size-6 shrink-0" />
        <span class="min-w-0 flex-1">{{ o.label }}</span>
        <Check v-if="i === selected" :size="14" class="shrink-0 text-sky-700" aria-hidden="true" />
      </div>
    </div>
  </Teleport>
</template>

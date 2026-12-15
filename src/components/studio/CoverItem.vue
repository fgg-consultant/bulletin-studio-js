<script setup lang="ts">
/** Un modèle à l'accueil : sa couverture, son nom et ce qu'il publie (sa cadence pour un
 *  bulletin, son média pour un flash). Un bouton qui crée son numéro (« Start a new
 *  bulletin »), ou, avec `href`, un lien qui l'ouvre (la carte Modèles). */
import { computed } from 'vue'
import { LoaderCircle, Plus } from 'lucide-vue-next'
import type { BulletinMeta } from '../../api'
import { coverOf } from '../../covers'
import { t } from '../../i18n'
import Cover from './Cover.vue'

const props = defineProps<{
  tpl: Pick<BulletinMeta, 'title' | 'kind' | 'cadence' | 'cover' | 'coverImage'>
  /** le bouton : ce qu'il fait (« Nouveau bulletin : … »), pour qui ne voit pas le « + » */
  label?: string
  /** son numéro se crée */
  busy?: boolean
  /** un numéro se crée, le sien ou un autre : un clic de plus n'en ferait pas deux */
  disabled?: boolean
  href?: string
}>()
defineEmits<{ pick: [] }>()

const cover = computed(() => coverOf(props.tpl))
const meta = computed(() =>
  props.tpl.kind === 'flash' ? t(`cover.medium.${cover.value.medium}`) : t(`cadence.${props.tpl.cadence}`),
)
/** le survol invite au clic, sauf quand un clic ne fait rien. Le focus, l'anneau de la
 *  couverture le marque : pas le contour de wagtail en plus (son :focus-visible est
 *  !important, d'où `outline-none!`) */
const hover = computed(() => !props.disabled)
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    :href="href"
    :type="href ? undefined : 'button'"
    :aria-label="label"
    :title="label"
    :disabled="href ? undefined : disabled"
    :aria-busy="busy || undefined"
    class="group flex w-28 cursor-pointer flex-col gap-2 border-0 bg-transparent p-0 text-start text-inherit no-underline focus-visible:outline-none! disabled:cursor-wait"
    @click="href || $emit('pick')"
  >
    <span
      class="relative block rounded-[9px] transition-shadow group-focus-visible:ring-3 group-focus-visible:ring-sky-600 group-focus-visible:ring-offset-2"
      :class="busy ? 'ring-3 ring-sky-700' : hover && 'group-hover:ring-2 group-hover:ring-sky-300'"
    >
      <Cover :id="cover.id" :image="tpl.coverImage?.url" />
      <!-- le bouton crée : un « + » au survol, puis l'attente -->
      <span
        v-if="!href"
        class="absolute inset-0 flex items-center justify-center rounded-[9px] transition-opacity"
        :class="busy ? 'bg-white/60 opacity-100' : ['opacity-0 group-focus-visible:opacity-100', hover && 'group-hover:opacity-100']"
        aria-hidden="true"
      >
        <span class="flex size-9 items-center justify-center rounded-full bg-sky-700 text-white shadow-md">
          <LoaderCircle v-if="busy" :size="18" class="animate-spin" />
          <Plus v-else :size="18" />
        </span>
      </span>
    </span>
    <span
      class="line-clamp-2 text-[13px] leading-[1.3] font-semibold"
      :class="busy ? 'text-sky-800' : ['text-slate-900', hover && 'group-hover:text-sky-800']"
    >
      {{ tpl.title }}
    </span>
    <span class="-mt-1 text-xs leading-[1.3] text-slate-500">{{ meta }}</span>
  </component>
</template>

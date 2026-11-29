<script setup lang="ts">
/** La pastille ronde qui dit d'un coup d'œil ce qu'est une ligne : un bulletin (bleu),
 *  un flash média (violet), un modèle (ambre).
 *
 *  `image` (l'image du produit, `productImage`) prend la place de l'icône : elle
 *  distingue les modèles de produits différents, ce que leur genre seul ne faisait
 *  pas. Sans image, ou si elle ne se charge plus, l'icône. */
import { computed, ref, watch } from 'vue'
import { FileText, LayoutTemplate, Megaphone } from 'lucide-vue-next'
import type { Kind } from '../../types'

const props = withDefaults(
  defineProps<{ kind: Kind; template?: boolean; size?: 'sm' | 'md' | 'lg'; image?: string | null }>(),
  { template: false, size: 'sm', image: null },
)

const icon = computed(() => (props.template && props.kind === 'bulletin' ? LayoutTemplate : props.kind === 'flash' ? Megaphone : FileText))
const tone = computed(() =>
  props.kind === 'flash' ? 'bg-violet-100 text-violet-700' : props.template ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700',
)
const box = { sm: 'size-8', md: 'size-10', lg: 'size-12' }
const glyph = { sm: 16, md: 18, lg: 22 }

// une image supprimée de la médiathèque : l'icône plutôt qu'une image cassée
const broken = ref(false)
watch(() => props.image, () => (broken.value = false))
const photo = computed(() => (props.image && !broken.value ? props.image : null))
</script>

<template>
  <img
    v-if="photo"
    :src="photo"
    alt=""
    class="block shrink-0 rounded-full bg-slate-100 object-cover ring-1 ring-slate-900/10"
    :class="box[size]"
    @error="broken = true"
  />
  <span v-else class="flex shrink-0 items-center justify-center rounded-full" :class="[box[size], tone]" aria-hidden="true">
    <component :is="icon" :size="glyph[size]" />
  </span>
</template>

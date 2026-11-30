<script setup lang="ts">
/** Le secteur d'une ligne (le service principal de son produit, une « Service area »
 *  de climweb) : ce qu'elle dit de plus général, donc en premier, à gauche de la
 *  pastille du produit ou du genre.
 *
 *  L'icône vient du sprite de l'admin Wagtail, que la page qui héberge le studio a
 *  déjà chargé (les pictogrammes humanitaires OCHA de climweb compris) : son nom
 *  suffit. Sans icône, l'initiale du secteur. Son nom est au survol, dans l'infobulle
 *  de wagtail comme celle de la vignette du produit. */
import { computed } from 'vue'
import type { Service } from '../../api'

const props = withDefaults(defineProps<{ service: Service | null; size?: 'sm' | 'md' | 'lg' }>(), { size: 'sm' })

const box = { sm: 'size-8 text-[13px]', md: 'size-10 text-[15px]', lg: 'size-12 text-lg' }
const glyph = { sm: 'size-[18px]', md: 'size-[22px]', lg: 'size-[26px]' }
const initial = computed(() => props.service?.name.trim().charAt(0).toUpperCase() ?? '')
</script>

<template>
  <span
    v-if="service"
    role="img"
    :aria-label="service.name"
    data-controller="w-tooltip"
    :data-w-tooltip-content-value="service.name"
    class="flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-700"
    :class="box[size]"
  >
    <svg v-if="service.icon" class="fill-current" :class="glyph[size]" aria-hidden="true">
      <use :href="`#icon-${service.icon}`" />
    </svg>
    <span v-else aria-hidden="true">{{ initial }}</span>
  </span>
</template>

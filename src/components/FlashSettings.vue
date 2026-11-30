<script setup lang="ts">
/** Les réglages d'un flash, l'onglet voisin de la palette : l'identité de
 *  l'organisation sur son image — son logo, foncé ou clair, son drapeau, et s'ils se
 *  posent sur une barre blanche ou sur l'image même. Le document les garde ; un numéro
 *  les reçoit de son modèle. */
import { computed } from 'vue'
import { letterhead } from '../api'
import { t } from '../i18n'
import { doc } from '../store'

const identity = computed(() => doc.identity)
/** le site n'a aucun logo : son nom en tient lieu */
const noLogo = computed(() => !letterhead.logo && !letterhead.logoLight)

const TONES = [
  { key: 'dark', src: () => letterhead.logo, ground: 'bg-white' },
  { key: 'light', src: () => letterhead.logoLight, ground: 'bg-slate-800' },
] as const

const PLACEMENTS = ['bar', 'overlay'] as const
</script>

<template>
  <div class="flex flex-col gap-6 p-4">
    <section class="flex flex-col gap-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-800">{{ t('flashSettings.identity') }}</h2>
        <p class="mt-0.5 text-xs leading-relaxed text-slate-500">{{ t('flashSettings.identityHint') }}</p>
      </div>

      <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input v-model="identity.logo" type="checkbox" class="size-4 accent-sky-700" />
        {{ noLogo ? t('flashSettings.name') : t('flashSettings.logo') }}
      </label>
      <p v-if="noLogo" class="-mt-2 ps-6 text-xs text-slate-500">{{ t('flashSettings.noLogo') }}</p>

      <!-- le logo foncé du site, le clair de son pied de page : chacun sur le fond qui
           lui va -->
      <div v-else role="radiogroup" :aria-label="t('flashSettings.logoTone')" class="grid grid-cols-2 gap-2 ps-6">
        <button
          v-for="tone in TONES"
          :key="tone.key"
          type="button"
          role="radio"
          :aria-checked="identity.logoTone === tone.key"
          :disabled="!identity.logo || !tone.src()"
          :title="tone.src() ? t(`flashSettings.${tone.key}Hint`) : t(`flashSettings.no${tone.key === 'dark' ? 'Dark' : 'Light'}`)"
          class="flex flex-col items-stretch gap-1 rounded-lg border p-1.5 text-xs font-medium text-slate-700 enabled:cursor-pointer enabled:hover:border-sky-500 disabled:opacity-45"
          :class="identity.logoTone === tone.key ? 'border-sky-600 ring-1 ring-sky-600' : 'border-slate-200'"
          @click="identity.logoTone = tone.key"
        >
          <span class="flex h-9 items-center justify-center rounded px-2" :class="tone.ground">
            <img v-if="tone.src()" :src="tone.src()" alt="" class="max-h-[18px] max-w-full object-contain" />
            <span v-else class="text-slate-400">—</span>
          </span>
          {{ t(`flashSettings.${tone.key}`) }}
        </button>
      </div>

      <label class="flex items-center gap-2 text-sm font-medium text-slate-700" :class="!letterhead.flag && 'opacity-45'">
        <input v-model="identity.flag" type="checkbox" class="size-4 accent-sky-700" :disabled="!letterhead.flag" />
        {{ t('flashSettings.flag') }}
        <img v-if="letterhead.flag" :src="letterhead.flag" alt="" class="ms-auto h-3.5 w-auto rounded-[2px] shadow-[0_0_0_1px_rgb(15_23_42/0.12)]" />
      </label>
      <p v-if="!letterhead.flag" class="-mt-2 ps-6 text-xs text-slate-500">{{ t('flashSettings.noFlag') }}</p>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-sm font-semibold text-slate-800">{{ t('flashSettings.placement') }}</h2>
      <div role="radiogroup" :aria-label="t('flashSettings.placement')" class="flex flex-col gap-2">
        <button
          v-for="p in PLACEMENTS"
          :key="p"
          type="button"
          role="radio"
          :aria-checked="identity.placement === p"
          class="flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-start hover:border-sky-500"
          :class="identity.placement === p ? 'border-sky-600 ring-1 ring-sky-600' : 'border-slate-200'"
          @click="identity.placement = p"
        >
          <!-- le carré en petit : une barre blanche au-dessus de l'image, ou l'image
               entière sous le logo et le drapeau -->
          <span class="relative flex size-10 shrink-0 flex-col overflow-hidden rounded border border-slate-300 bg-sky-800/70" aria-hidden="true">
            <span v-if="p === 'bar'" class="flex h-2.5 items-center justify-between bg-white px-1">
              <span class="h-1 w-3 rounded-sm bg-slate-500" />
              <span class="h-1 w-1.5 rounded-sm bg-red-500" />
            </span>
            <span v-else class="absolute inset-x-1 top-1 flex items-center justify-between">
              <span class="h-1 w-3 rounded-sm bg-white" />
              <span class="h-1 w-1.5 rounded-sm bg-red-500" />
            </span>
          </span>
          <span class="flex flex-col">
            <span class="text-sm font-medium text-slate-800">{{ t(`flashSettings.${p}`) }}</span>
            <span class="text-xs text-slate-500">{{ t(`flashSettings.${p}Hint`) }}</span>
          </span>
        </button>
      </div>
    </section>
  </div>
</template>

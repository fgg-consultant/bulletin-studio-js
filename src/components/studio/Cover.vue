<script setup lang="ts">
/** La couverture d'un modèle (covers.ts) : une page en miniature, dessinée à 112 × 148
 *  comme dans la maquette, mise à l'échelle de `width`. Rien que du décor : le nom du
 *  modèle est écrit à côté, par qui la montre. Un nom inconnu dessine la page générique ;
 *  `image`, l'image du modèle à la place du dessin, dans le même cadre. */
import { computed } from 'vue'
import { COVERS } from '../../covers'

const props = withDefaults(defineProps<{ id: string; width?: number; image?: string | null }>(), { width: 112, image: null })

const W = 112
const H = 148
const scale = computed(() => props.width / W)

/** la grille d'un mois, ses jours plus ou moins pluvieux */
const HEAT = ['#E6EEF8', '#C6DBF0', '#9CC0E6', '#6FA0D6']
const cells = Array.from({ length: 35 }, (_, i) => HEAT[(i * 7 + (i % 5) + Math.floor(i / 7)) % 4])

/** la semaine : un temps par jour (soleil ou nuage) et sa température */
const week = [
  [true, 32], [true, 38], [false, 26], [false, 22], [true, 34], [true, 40], [false, 28],
] as const

/** la décade : la pluie de chaque jour, la normale en pointillé */
const dekad = [12, 30, 44, 20, 6, 0, 18, 38, 26, 10]

/** la saison : en dessous, autour, au-dessus de la normale, par région */
const terciles = [
  [20, 30, 50],
  [35, 40, 25],
  [15, 25, 60],
]

/** le tableau des villes : un nom, trois valeurs */
const rows = [26, 30, 26, 32, 24, 28]

/** les villes sur la carte de prévision : où, et leur temps */
const pins = [
  [8, 12, true],
  [56, 24, false],
  [20, 56, true],
  [62, 68, false],
] as const

const BLUE = '#2B6CB0'
const known = new Set(COVERS.map((c) => c.id))
const kind = computed(() => (known.has(props.id) ? props.id : 'generic'))
/** ceux qui ouvrent sur le bandeau d'en-tête */
const banded = computed(() => ['daily', 'weekly', 'dekadal', 'monthly', 'seasonal', 'agromet', 'citytable'].includes(kind.value))
</script>

<template>
  <div class="bs-cover shrink-0 overflow-hidden" :style="{ width: `${width}px`, height: `${(width * H) / W}px` }" aria-hidden="true">
    <img
      v-if="image"
      :src="image"
      alt=""
      class="block size-full object-cover"
      :style="{ boxSizing: 'border-box', border: '1px solid #DDE1E9', borderRadius: `${8 * scale}px` }"
    />
    <div
      v-else
      class="flex flex-col"
      :style="{
        width: `${W}px`, height: `${H}px`, transform: `scale(${scale})`, transformOrigin: '0 0',
        boxSizing: 'border-box', background: '#ffffff', border: '1px solid #DDE1E9', borderRadius: '8px',
        padding: '8px', gap: '5px', overflow: 'hidden',
      }"
    >
      <div
        v-if="banded"
        :style="{ height: '20px', flexShrink: 0, borderRadius: '4px', background: BLUE, padding: '0 6px', display: 'flex', alignItems: 'center' }"
      >
        <div style="height: 4px; width: 55%; border-radius: 2px; background: #ffffff" />
      </div>

      <template v-if="kind === 'daily'">
        <div style="display: flex; align-items: center; gap: 6px">
          <div style="width: 26px; height: 26px; flex-shrink: 0; border-radius: 13px; background: #f4b740" />
          <div style="flex-grow: 1; display: flex; flex-direction: column; gap: 4px">
            <div style="height: 6px; width: 80%; border-radius: 2px; background: #9aa3b2" />
            <div style="height: 4px; width: 55%; border-radius: 2px; background: #e3e7ee" />
          </div>
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px">
          <div v-for="i in 3" :key="i" style="height: 30px; border-radius: 3px; background: #e6eef8" />
        </div>
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 90%; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 50%; border-radius: 2px; background: #e3e7ee" />
      </template>

      <template v-else-if="kind === 'weekly'">
        <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px">
          <div
            v-for="([sun, bar], i) in week"
            :key="i"
            style="height: 62px; box-sizing: border-box; border-radius: 3px; background: #eef1f6; display: flex; flex-direction: column; align-items: center; padding-top: 5px; gap: 5px"
          >
            <div :style="{ width: '7px', height: '7px', borderRadius: '4px', background: sun ? '#F4B740' : '#A9B6C8' }" />
            <div :style="{ width: '4px', height: `${bar}px`, borderRadius: '2px', background: BLUE }" />
          </div>
        </div>
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 85%; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 60%; border-radius: 2px; background: #e3e7ee" />
      </template>

      <template v-else-if="kind === 'dekadal'">
        <div style="height: 6px; width: 70%; border-radius: 2px; background: #9aa3b2" />
        <div
          style="position: relative; height: 54px; box-sizing: border-box; border-radius: 3px; background: #eef1f6; padding: 4px 4px 0; display: flex; align-items: flex-end; gap: 3px"
        >
          <div
            v-for="(mm, i) in dekad"
            :key="i"
            :style="{ flex: '1 1 0', height: `${Math.max(mm, 2)}px`, borderRadius: '2px 2px 0 0', background: '#6FA0D6' }"
          />
          <div style="position: absolute; left: 4px; right: 4px; top: 24px; border-top: 1.5px dashed #e08e45" />
        </div>
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 90%; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 65%; border-radius: 2px; background: #e3e7ee" />
      </template>

      <template v-else-if="kind === 'monthly'">
        <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px">
          <div v-for="(bg, i) in cells" :key="i" :style="{ height: '11px', borderRadius: '2px', background: bg }" />
        </div>
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee; margin-top: 3px" />
        <div style="height: 4px; width: 80%; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 50%; border-radius: 2px; background: #e3e7ee" />
      </template>

      <template v-else-if="kind === 'seasonal'">
        <div v-for="(tercile, i) in terciles" :key="i" style="display: flex; flex-direction: column; gap: 4px" :style="i === 0 && { marginTop: '2px' }">
          <div style="height: 3px; width: 30%; border-radius: 2px; background: #9aa3b2" />
          <div style="display: flex; height: 10px; border-radius: 2px; overflow: hidden">
            <div :style="{ width: `${tercile[0]}%`, background: '#E08E45' }" />
            <div :style="{ width: `${tercile[1]}%`, background: '#D9DEE7' }" />
            <div :style="{ width: `${tercile[2]}%`, background: BLUE }" />
          </div>
        </div>
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee; margin-top: 3px" />
        <div style="height: 4px; width: 85%; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 55%; border-radius: 2px; background: #e3e7ee" />
      </template>

      <!-- la page 1 d'un bulletin agrométéorologique : ses quatre cartes, ses conseils -->
      <template v-else-if="kind === 'agromet'">
        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px">
          <div style="position: relative; height: 30px; border-radius: 3px; background: #e6eef8; overflow: hidden">
            <div style="position: absolute; left: 6px; top: 5px; width: 22px; height: 16px; border-radius: 9px; background: #6fa0d6" />
            <div style="position: absolute; left: 22px; top: 12px; width: 18px; height: 12px; border-radius: 7px; background: #2b6cb0" />
          </div>
          <div style="position: relative; height: 30px; border-radius: 3px; background: #f3ede2; overflow: hidden">
            <div style="position: absolute; left: 4px; top: 6px; width: 20px; height: 14px; border-radius: 8px; background: #d9a066" />
            <div style="position: absolute; left: 24px; top: 10px; width: 18px; height: 14px; border-radius: 8px; background: #8fbf7a" />
          </div>
          <div style="position: relative; height: 30px; border-radius: 3px; background: #e8f2e3; overflow: hidden">
            <div style="position: absolute; left: 8px; top: 4px; width: 26px; height: 18px; border-radius: 10px; background: #6aa457" />
            <div style="position: absolute; left: 4px; top: 16px; width: 14px; height: 10px; border-radius: 6px; background: #3e7d3a" />
          </div>
          <div style="position: relative; height: 30px; border-radius: 3px; background: #fbeee2; overflow: hidden">
            <div style="position: absolute; left: 10px; top: 6px; width: 24px; height: 16px; border-radius: 9px; background: #f0a35e" />
            <div style="position: absolute; left: 6px; top: 14px; width: 12px; height: 10px; border-radius: 6px; background: #e05a47" />
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 2px">
          <div style="height: 7px; border-radius: 2px; background: #d5e3f3" />
          <div style="height: 7px; border-radius: 2px; background: #f4f6fa" />
          <div style="height: 7px; border-radius: 2px; background: #f4f6fa" />
        </div>
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 70%; border-radius: 2px; background: #e3e7ee" />
      </template>

      <template v-else-if="kind === 'radar'">
        <div style="height: 96px; flex-shrink: 0; position: relative; border-radius: 5px; background: #17202e; overflow: hidden">
          <div style="position: absolute; left: 12px; top: 6px; width: 80px; height: 80px; box-sizing: border-box; border: 1px solid #35506e; border-radius: 40px" />
          <div style="position: absolute; left: 26px; top: 20px; width: 52px; height: 52px; box-sizing: border-box; border: 1px solid #35506e; border-radius: 26px" />
          <div style="position: absolute; left: 40px; top: 34px; width: 24px; height: 24px; box-sizing: border-box; border: 1px solid #35506e; border-radius: 12px" />
          <div style="position: absolute; left: 24px; top: 20px; width: 24px; height: 14px; border-radius: 8px; background: #3fbf7f" />
          <div style="position: absolute; left: 52px; top: 36px; width: 16px; height: 10px; border-radius: 6px; background: #f4d03f" />
          <div style="position: absolute; left: 58px; top: 40px; width: 8px; height: 6px; border-radius: 4px; background: #e05a47" />
          <div style="position: absolute; left: 34px; top: 58px; width: 20px; height: 12px; border-radius: 7px; background: #3fbf7f" />
          <div style="position: absolute; left: 6px; bottom: 6px; width: 18px; height: 18px; border-radius: 9px; background: #ffffff" />
          <div style="position: absolute; left: 13px; bottom: 11px; width: 0; height: 0; border-style: solid; border-width: 4px 0 4px 7px; border-color: transparent transparent transparent #17202e" />
        </div>
      </template>

      <template v-else-if="kind === 'rgb'">
        <div style="height: 96px; flex-shrink: 0; position: relative; border-radius: 5px; background: #0e1a2b; overflow: hidden">
          <div style="position: absolute; left: 6px; top: 12px; width: 50px; height: 50px; border-radius: 25px; background: #3dd6d0; opacity: 0.85" />
          <div style="position: absolute; left: 32px; top: 26px; width: 50px; height: 50px; border-radius: 25px; background: #e05bb5; opacity: 0.8; mix-blend-mode: screen" />
          <div style="position: absolute; left: 48px; top: 6px; width: 40px; height: 40px; border-radius: 20px; background: #f4c542; opacity: 0.8; mix-blend-mode: screen" />
          <div style="position: absolute; left: 6px; bottom: 6px; width: 18px; height: 18px; border-radius: 9px; background: #ffffff" />
          <div style="position: absolute; left: 13px; bottom: 11px; width: 0; height: 0; border-style: solid; border-width: 4px 0 4px 7px; border-color: transparent transparent transparent #0e1a2b" />
        </div>
      </template>

      <template v-else-if="kind === 'satimg'">
        <div style="height: 96px; flex-shrink: 0; position: relative; border-radius: 5px; background: #1b2a3f; overflow: hidden">
          <div style="position: absolute; right: -14px; bottom: -12px; width: 62px; height: 44px; border-radius: 24px; background: #3e6b52" />
          <div style="position: absolute; left: 8px; top: 12px; width: 48px; height: 22px; border-radius: 12px; background: #ffffff; opacity: 0.85" />
          <div style="position: absolute; left: 44px; top: 36px; width: 40px; height: 18px; border-radius: 10px; background: #ffffff; opacity: 0.7" />
          <div style="position: absolute; left: 14px; top: 58px; width: 32px; height: 14px; border-radius: 8px; background: #ffffff; opacity: 0.6" />
          <div style="position: absolute; right: 6px; top: 6px; width: 22px; height: 4px; border-radius: 2px; background: #9cc0e6" />
        </div>
      </template>

      <!-- une carte du catalogue : la pluie en aplats, sa légende -->
      <template v-else-if="kind === 'map'">
        <div style="height: 96px; flex-shrink: 0; position: relative; border-radius: 5px; background: #e9eef3; overflow: hidden">
          <div style="position: absolute; left: -8px; top: 30px; width: 70px; height: 48px; border-radius: 26px; background: #c6dbf0" />
          <div style="position: absolute; left: 40px; top: 8px; width: 60px; height: 50px; border-radius: 26px; background: #9cc0e6" />
          <div style="position: absolute; left: 52px; top: 18px; width: 34px; height: 26px; border-radius: 14px; background: #6fa0d6" />
          <div style="position: absolute; left: 62px; top: 24px; width: 16px; height: 12px; border-radius: 7px; background: #2b6cb0" />
          <div style="position: absolute; left: 14px; top: 46px; width: 22px; height: 16px; border-radius: 9px; background: #9cc0e6" />
          <div style="position: absolute; left: 6px; right: 6px; bottom: 6px; display: flex; height: 5px; border-radius: 2px; overflow: hidden">
            <div v-for="bg in HEAT" :key="bg" :style="{ flex: '1 1 0', background: bg }" />
            <div style="flex: 1 1 0; background: #2b6cb0" />
          </div>
        </div>
      </template>

      <template v-else-if="kind === 'citymap'">
        <div style="height: 96px; flex-shrink: 0; position: relative; border-radius: 5px; background: #dde9f5; overflow: hidden">
          <div style="position: absolute; left: -10px; top: 44px; width: 130px; height: 5px; background: #ffffff; transform: rotate(-14deg)" />
          <div style="position: absolute; left: 50px; top: -6px; width: 5px; height: 110px; background: #ffffff; transform: rotate(18deg)" />
          <div
            v-for="([left, top, sun], i) in pins"
            :key="i"
            :style="{
              position: 'absolute', left: `${left}px`, top: `${top}px`, width: '28px', height: '13px', boxSizing: 'border-box',
              borderRadius: '4px', background: '#ffffff', border: '1px solid #B5C6DB', display: 'flex', alignItems: 'center', gap: '3px', padding: '0 3px',
            }"
          >
            <div :style="{ width: '5px', height: '5px', borderRadius: '3px', background: sun ? '#F4B740' : '#A9B6C8' }" />
            <div style="height: 3px; flex-grow: 1; border-radius: 2px; background: #9aa3b2" />
          </div>
        </div>
      </template>

      <!-- l'image de l'auteur : une photo, son soleil et ses montagnes -->
      <template v-else-if="kind === 'photo'">
        <div style="height: 96px; flex-shrink: 0; position: relative; border-radius: 5px; background: #dfe7f0; overflow: hidden">
          <div style="position: absolute; right: 14px; top: 12px; width: 18px; height: 18px; border-radius: 9px; background: #f4b740" />
          <div style="position: absolute; left: -6px; bottom: 0; width: 0; height: 0; border-style: solid; border-width: 0 40px 52px 40px; border-color: transparent transparent #9aa3b2 transparent" />
          <div style="position: absolute; left: 40px; bottom: 0; width: 0; height: 0; border-style: solid; border-width: 0 36px 40px 36px; border-color: transparent transparent #b8c2d0 transparent" />
          <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 8px; background: #8aa894" />
        </div>
      </template>

      <template v-else-if="kind === 'citytable'">
        <div
          style="display: flex; align-items: center; gap: 4px; height: 12px; padding: 0 3px; border-radius: 2px; background: #d5e3f3"
        >
          <div style="height: 4px; width: 22px; border-radius: 2px; background: #5f7fa3" />
          <div style="flex-grow: 1" />
          <div v-for="i in 3" :key="i" style="height: 4px; width: 12px; border-radius: 2px; background: #5f7fa3" />
        </div>
        <div
          v-for="(name, i) in rows"
          :key="i"
          :style="{
            display: 'flex', alignItems: 'center', gap: '4px', height: '12px', padding: '0 3px', borderRadius: '2px',
            background: i % 2 ? '#ffffff' : '#F4F6FA',
          }"
        >
          <div :style="{ height: '4px', width: `${name}px`, borderRadius: '2px', background: '#9AA3B2' }" />
          <div style="flex-grow: 1" />
          <div v-for="j in 3" :key="j" style="height: 4px; width: 12px; border-radius: 2px; background: #c9d0dc" />
        </div>
      </template>

      <template v-else>
        <div style="height: 8px; width: 65%; border-radius: 2px; background: #9aa3b2; margin-top: 4px" />
        <div style="height: 4px; width: 40%; border-radius: 2px; background: #c9d0dc" />
        <div style="height: 1px; background: #e3e7ee; margin: 3px 0" />
        <div v-for="(w, i) in [100, 100, 90, 100, 70]" :key="i" :style="{ height: '4px', width: `${w}%`, borderRadius: '2px', background: '#E3E7EE' }" />
        <div v-for="(w, i) in [100, 94, 100, 55]" :key="`b${i}`" :style="{ height: '4px', width: `${w}%`, borderRadius: '2px', background: '#E3E7EE', marginTop: i === 0 ? '4px' : undefined }" />
      </template>

      <!-- sous l'image d'un flash, son titre et deux lignes -->
      <template v-if="['radar', 'rgb', 'satimg', 'map', 'citymap', 'photo'].includes(kind)">
        <div style="height: 6px; width: 80%; border-radius: 2px; background: #9aa3b2" />
        <div style="height: 4px; border-radius: 2px; background: #e3e7ee" />
        <div style="height: 4px; width: 55%; border-radius: 2px; background: #e3e7ee" />
      </template>
    </div>
  </div>
</template>

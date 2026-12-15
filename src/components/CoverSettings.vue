<script setup lang="ts">
/** La couverture d'un modèle, dans l'onglet Réglages de son éditeur : ce que l'accueil
 *  montre pour en faire un numéro, et pour l'ouvrir. Une image à soi, téléversée ou prise
 *  dans la bibliothèque de climweb, ou l'un des dessins du studio (covers.ts), tous
 *  proposés, ceux de son genre d'abord. L'image passe devant le dessin, qui reste choisi
 *  dessous : il revient quand on l'enlève (ou que la bibliothèque la perd). Tant qu'il n'a
 *  rien choisi, le dessin de son genre et de sa cadence est marqué. */
import { computed, ref } from 'vue'
import { Image as ImageIcon, Library, RefreshCw, Upload, X } from 'lucide-vue-next'
import * as api from '../api'
import { coverOf, coversFor } from '../covers'
import { t } from '../i18n'
import { doc } from '../store'
import ImageLibrary from './ImageLibrary.vue'
import Cover from './studio/Cover.vue'

const groups = computed(() => coversFor(doc.kind))
/** le dessin marqué : aucun quand une image passe devant */
const current = computed(() => (doc.coverImage ? null : coverOf(doc).id))

const file = ref<HTMLInputElement | null>(null)
const busy = ref(false)
const picking = ref(false)
const error = ref<string | null>(null)

/** sa vignette, celle de la bibliothèque, en attendant celle que le serveur taille à la
 *  mesure des dessins (au prochain chargement) : le cadre la recadre pareil */
function use(image: api.StoredImage) {
  doc.coverImage = { id: image.id, url: image.url }
  picking.value = false
}

/** elle part dans la bibliothèque, comme celles des blocs image */
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const picked = input.files?.[0]
  if (!picked) return
  busy.value = true
  error.value = null
  try {
    use(await api.uploadImage(picked))
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    busy.value = false
    input.value = '' // re-choisir le même fichier reste possible
  }
}

function browse() {
  error.value = null
  picking.value = true
}

function pickDrawing(id: string) {
  doc.cover = id
  doc.coverImage = null
}

const action =
  'flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-xs font-medium hover:bg-slate-100 disabled:cursor-wait disabled:opacity-50'
</script>

<template>
  <section class="flex flex-col gap-3">
    <div>
      <h2 class="text-sm font-semibold text-slate-800">{{ t('cover.title') }}</h2>
      <p class="mt-0.5 text-xs leading-relaxed text-slate-500">{{ t('cover.hint') }}</p>
    </div>

    <!-- une image à soi : elle passe devant les dessins -->
    <div>
      <h3 class="mb-1.5 text-xs font-medium text-slate-600">{{ t('cover.image') }}</h3>
      <div class="flex items-start gap-3">
        <span v-if="doc.coverImage" class="shrink-0 rounded-[7px] ring-3 ring-sky-700">
          <Cover :id="coverOf(doc).id" :image="doc.coverImage.url" :width="72" />
        </span>
        <span
          v-else
          class="flex h-[95px] w-[72px] shrink-0 items-center justify-center rounded-[7px] border border-dashed border-slate-300 bg-slate-50 text-slate-400"
          aria-hidden="true"
        >
          <ImageIcon :size="20" />
        </span>
        <div class="flex min-w-0 flex-col items-start gap-0.5">
          <p v-if="!doc.coverImage" class="m-0 mb-1 text-[11px] leading-snug text-slate-500">{{ t('cover.imageHint') }}</p>
          <button type="button" :class="[action, 'text-slate-700']" :disabled="busy" @click="file?.click()">
            <component :is="doc.coverImage ? RefreshCw : Upload" :size="13" aria-hidden="true" />
            {{ busy ? t('image.uploading') : doc.coverImage ? t('image.replace') : t('cover.upload') }}
          </button>
          <button type="button" :class="[action, 'text-slate-700']" :aria-expanded="picking" @click="browse">
            <Library :size="13" aria-hidden="true" /> {{ t('image.library') }}
          </button>
          <button v-if="doc.coverImage" type="button" :class="[action, 'text-red-600 hover:bg-red-50']" @click="doc.coverImage = null">
            <X :size="13" aria-hidden="true" /> {{ t('image.remove') }}
          </button>
        </div>
      </div>
      <ImageLibrary
        v-if="picking"
        :columns="3"
        class="mt-2 max-h-80 rounded-lg border border-slate-200 bg-white p-2 shadow-sm"
        @pick="use"
        @cancel="picking = false"
      />
      <p v-if="error" role="alert" class="mt-1.5 text-xs text-red-600">{{ error }}</p>
      <input ref="file" type="file" accept="image/*" class="hidden" @change="onFile" />
    </div>

    <div v-for="g in groups" :key="g.kind" role="radiogroup" :aria-label="t(`cover.group.${g.kind}`)">
      <h3 class="mb-1.5 text-xs font-medium text-slate-600">{{ t(`cover.group.${g.kind}`) }}</h3>
      <div class="grid grid-cols-3 gap-x-2 gap-y-3">
        <button
          v-for="c in g.covers"
          :key="c.id"
          type="button"
          role="radio"
          :aria-checked="current === c.id"
          :title="t(`cover.name.${c.id}`)"
          class="bs-focus flex cursor-pointer flex-col items-center gap-1 rounded-lg p-0 text-center"
          @click="pickDrawing(c.id)"
        >
          <span class="rounded-[7px]" :class="current === c.id ? 'ring-3 ring-sky-700' : 'hover:ring-2 hover:ring-sky-300'">
            <Cover :id="c.id" :width="72" />
          </span>
          <span class="line-clamp-2 text-[11px] leading-tight" :class="current === c.id ? 'font-semibold text-sky-800' : 'text-slate-600'">
            {{ t(`cover.name.${c.id}`) }}
          </span>
        </button>
      </div>
    </div>
  </section>
</template>

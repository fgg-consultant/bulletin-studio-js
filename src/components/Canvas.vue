<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import draggable from 'vuedraggable'
import { LayoutTemplate } from 'lucide-vue-next'
import { letterhead } from '../api'
import { footerColor, footerInk } from '../colors'
import { t } from '../i18n'
import { shortUrl } from '../links'
import { finishPrint, placePdfFooter, resetPdfFooter } from '../print'
import { doc, ui } from '../store'
import BlockRenderer from './BlockRenderer.vue'

const widths = { desktop: 'max-w-[980px]', pdf: 'max-w-[770px]', mobile: 'max-w-[420px]' }
/** le site météo : celui de l'admin qui imprime, comme au pied d'un flash */
const site = { url: `${location.origin}/`, label: shortUrl(location.origin) }
/** le pied du PDF prend la couleur de l'en-tête du bulletin, et sa règle d'écriture */
const headerBg = computed(() => doc.blocks.find((b) => b.type === 'header')?.bg)
const footerBg = computed(() => footerColor(headerBg.value))

// au bas de la dernière page, le temps d'une impression (print.ts)
const afterPrint = () => {
  resetPdfFooter()
  finishPrint()
}
onMounted(() => {
  window.addEventListener('beforeprint', placePdfFooter)
  window.addEventListener('afterprint', afterPrint)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeprint', placePdfFooter)
  window.removeEventListener('afterprint', afterPrint)
})
</script>

<template>
  <main class="bs-canvas bs-dots min-h-0 flex-1 overflow-y-auto" :class="`bs-mode-${ui.device}`" @click="ui.selectedId = null">
    <div class="mx-auto my-10 px-6 transition-all duration-300" :class="widths[ui.device]">
      <div class="bs-page relative rounded-lg border border-slate-200 bg-white shadow-[0_8px_30px_rgba(2,8,23,0.08)]">
        <!-- en aperçu PDF et à l'impression seulement : la page publique a la barre de climweb -->
        <div v-if="letterhead.logo || letterhead.flag || letterhead.text" class="bs-letterhead">
          <img v-if="letterhead.logo" :src="letterhead.logo" alt="" class="bs-letterhead-logo" />
          <p v-if="letterhead.text" class="bs-letterhead-text">{{ letterhead.text }}</p>
          <img v-if="letterhead.flag" :src="letterhead.flag" alt="" class="bs-letterhead-flag" />
        </div>
        <draggable
          v-model="doc.blocks"
          group="blocks"
          item-key="id"
          handle=".drag-handle"
          ghost-class="drag-ghost"
          :animation="150"
          class="bs-body min-h-[70vh] space-y-1"
        >
          <template #item="{ element }">
            <BlockRenderer :block="element" />
          </template>
        </draggable>
        <!-- de même, au bas de la dernière page : l'organisation et ses contacts, le site et
             les comptes que le pied de page de climweb donne à la page publique -->
        <div class="bs-pdf-footer-spacer" aria-hidden="true" />
        <footer
          class="bs-pdf-footer"
          :style="{ backgroundColor: footerBg, color: footerInk(headerBg), '--footer-bg': footerBg }"
        >
          <p v-if="letterhead.text" class="bs-pdf-footer-org">{{ letterhead.text }}</p>
          <div class="bs-pdf-footer-contact">
            <p class="bs-pdf-footer-title">{{ t('canvas.contact') }}</p>
            <ul class="bs-pdf-footer-links">
              <li>
                <a :href="site.url" class="bs-pdf-footer-link">
                  <svg class="bs-pdf-footer-icon" aria-hidden="true"><use href="#icon-site" /></svg>
                  <span>{{ site.label }}</span>
                </a>
              </li>
              <li v-for="account in letterhead.social" :key="account.url">
                <a :href="account.url" :title="account.name" class="bs-pdf-footer-link">
                  <svg v-if="account.icon" class="bs-pdf-footer-icon" aria-hidden="true">
                    <use :href="`#icon-${account.icon}`" />
                  </svg>
                  <span v-else class="bs-pdf-footer-icon" aria-hidden="true" />
                  <span>{{ shortUrl(account.url) }}</span>
                </a>
              </li>
            </ul>
          </div>
        </footer>

        <div
          v-if="doc.blocks.length === 0"
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400"
        >
          <div class="rounded-full border-2 border-dashed border-slate-300 p-4">
            <LayoutTemplate :size="28" />
          </div>
          <p class="mt-1 font-medium text-slate-500">{{ t('canvas.empty') }}</p>
          <p class="text-sm">{{ t('canvas.emptyHint') }}</p>
        </div>
      </div>
    </div>
  </main>
</template>

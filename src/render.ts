/** Le HTML publié, produit à partir du document.
 *
 * Ce n'est pas une capture du DOM de l'éditeur (contenteditable, poignées,
 * attributs Lexical) mais un rendu de sortie autonome : uniquement des classes
 * `bs-*` et des styles inline, stylé par `content.css` — la même feuille que
 * l'éditeur charge, donc ce que l'auteur compose est ce que le site affiche. */
import { $generateHtmlFromNodes } from '@lexical/html'
import { $getRoot, createEditor } from 'lexical'
import { citiesHtml } from './cities'
import { headerDark, headerInk, TRANSPARENT } from './colors'
import { fillFields, type IssueDates } from './fields'
import { forecastLabel } from './forecast'
import { formatDay, t } from './i18n'
import { esc } from './esc'
import { nodes, theme } from './lexical'
import { legendHtml, MAP_HEIGHTS } from './map'
import type { Block, DocForecast, FlashShare, ForecastBlock, ForecastDay } from './types'
import { toHtml as whatsappHtml } from './whatsapp'

/** Ce que le html doit au numéro et pas au document : un modèle n'en a pas. */
export interface RenderContext {
  /** la période du numéro : la « date du bulletin » et les dates insérées */
  dates?: IssueDates | null
  /** la prévision du numéro, que montrent ses grilles de villes */
  forecast?: DocForecast
}

/** un texte de l'en-tête ou une légende d'image, ses dates insérées remplies */
const fill = (text: string, ctx: RenderContext) => (ctx.dates ? fillFields(text, ctx.dates) : text)

/** le texte alternatif d'une carte de prévision quand l'auteur n'en a pas écrit */
export const forecastAlt = (b: ForecastBlock, day: ForecastDay | null, label: string) =>
  b.alt.trim() || t('forecast.alt', { period: label, date: formatDay(day?.date ?? null) })

/** état Lexical sérialisé → HTML. L'éditeur jetable partage le thème et les nœuds
 *  des blocs texte : mêmes classes en sortie qu'à la saisie. */
function richText(state: string | null): string {
  if (!state) return ''
  const editor = createEditor({ nodes, theme, onError: (e) => console.error(e) })
  try {
    editor.setEditorState(editor.parseEditorState(state))
  } catch {
    return '' // état illisible : on n'invente rien
  }
  let html = ''
  editor.getEditorState().read(() => {
    // un bloc laissé vide ne doit pas creuser un blanc dans la page publiée
    if ($getRoot().getTextContent().trim()) html = $generateHtmlFromNodes(editor, null)
  })
  return html
}

const SPACER = { sm: '16px', md: '32px', lg: '64px' }

function block(b: Block, ctx: RenderContext): string {
  switch (b.type) {
    case 'header': {
      const badges = b.badges
        .filter((x) => x.text.trim())
        .map((x) => `<span class="bs-badge">${esc(fill(x.text, ctx))}</span>`)
        .join('')
      // son texte suit son fond, comme dans HeaderBlock.vue (colors.ts) ; bs-header-ink
      // dit à content.css que ses couleurs sont écrites, pas celles des pages d'avant
      const ink = headerInk(b.bg, !!b.image)
      return [
        `<div class="bs-header bs-header-ink ${headerDark(b.bg, !!b.image) ? 'bs-header-dark' : 'bs-header-light'}${b.image ? ' bs-header-photo' : ''}${b.bg === TRANSPARENT ? ' bs-header-bare' : ''}" style="background-color:${esc(b.bg)};color:${ink.title};--bs-sub:${ink.sub}">`,
        // décorative : le titre dit ce qu'il y a à dire
        b.image ? `<img class="bs-header-image" src="${esc(b.image.src)}" alt="">` : '',
        !b.hideEyebrow && b.eyebrow.trim() ? `<span class="bs-eyebrow">${esc(fill(b.eyebrow, ctx))}</span>` : '',
        b.title.trim() ? `<h1 class="bs-header-title">${esc(fill(b.title, ctx))}</h1>` : '',
        b.subtitle.trim() ? `<p class="bs-header-sub">${esc(fill(b.subtitle, ctx))}</p>` : '',
        badges ? `<div class="bs-badges">${badges}</div>` : '',
        `</div>`,
      ].join('')
    }
    case 'text': {
      const html = richText(b.state)
      return html ? `<div class="bs-text">${html}</div>` : ''
    }
    case 'image': {
      if (!b.src) return ''
      const caption = b.caption?.trim() ? `<figcaption class="bs-caption">${esc(fill(b.caption, ctx))}</figcaption>` : ''
      return `<figure class="bs-figure"><img src="${esc(b.src)}" alt="${esc(b.alt)}">${caption}</figure>`
    }
    case 'button': {
      const label = b.label.trim()
      if (!label) return ''
      const inner = b.href.trim()
        ? `<a class="bs-btn" href="${esc(b.href)}">${esc(label)}</a>`
        : `<span class="bs-btn">${esc(label)}</span>`
      return `<div class="bs-btn-wrap" style="text-align:${esc(b.align)}">${inner}</div>`
    }
    case 'table': {
      const rows = b.rows
        .map((row, i) => {
          const tag = i === 0 && b.header ? 'th' : 'td'
          const cells = row.map((c) => `<${tag}>${esc(c)}</${tag}>`).join('')
          return `<tr>${cells}</tr>`
        })
        .join('')
      return `<table class="bs-table"><tbody>${rows}</tbody></table>`
    }
    case 'date': {
      const day = formatDay(b.issueDate && ctx.dates ? ctx.dates.start : b.date)
      if (!day) return ''
      return `<div class="bs-date" style="text-align:${esc(b.align)}">${esc(day)}</div>`
    }
    case 'forecast': {
      // une image comme les autres : rien à hydrater sur la page publiée
      if (!b.src) return ''
      const day = ctx.forecast?.days[String(b.dayOffset)] ?? null
      const alt = forecastAlt(b, day, ctx.forecast ? forecastLabel(ctx.forecast, day) : '')
      const caption = b.caption?.trim() ? `<figcaption class="bs-caption">${esc(b.caption)}</figcaption>` : ''
      return `<figure class="bs-figure bs-forecast"><img src="${esc(b.src)}" alt="${esc(alt)}">${caption}</figure>`
    }
    case 'cities': {
      // un numéro sans prévision encore publiée : rien, comme une carte manquante
      const day = ctx.forecast?.days[String(b.dayOffset)]
      return day && ctx.forecast ? citiesHtml(b, day, forecastLabel(ctx.forecast, day)) : ''
    }
    case 'map': {
      if (!b.tiles) return ''
      // un marqueur déclaratif, jamais de script : le bundle d'hydratation lit ces
      // attributs sur la page publiée. La légende, elle, est déjà du HTML — elle
      // s'imprime et ne dépend de rien.
      const attrs = [
        `data-tiles="${esc(b.tiles)}"`,
        b.time ? `data-time="${esc(b.time)}"` : '',
        b.bounds?.length === 4 ? `data-bounds="${esc(b.bounds.join(','))}"` : '',
        b.basemap ? `data-basemap="${esc(b.basemap)}"` : '',
      ]
        .filter(Boolean)
        .join(' ')
      return `<div class="bs-map-block"><div class="bs-map" ${attrs} style="height:${MAP_HEIGHTS[b.height]}"></div>${legendHtml(b.legend)}</div>`
    }
    case 'divider':
      return '<hr class="bs-divider">'
    case 'spacer':
      return `<div class="bs-spacer" style="height:${SPACER[b.size]}"></div>`
    case 'columns': {
      const cols = b.columns
        .map((col, i) => `<div class="bs-col" style="flex-grow:${b.ratios[i] ?? 1}">${col.map((c) => block(c, ctx)).join('')}</div>`)
        .join('')
      return `<div class="bs-cols${b.columns.length > 2 ? ' bs-cols-many' : ''}">${cols}</div>`
    }
    case 'animation':
      // un flash seulement, dont la page publie l'image capturée (renderFlashHtml) :
      // son GIF, pas ses blocs
      return ''
  }
}

export function renderHtml(blocks: Block[], ctx: RenderContext = {}): string {
  return blocks.map((b) => block(b, ctx)).join('')
}

/** Le html d'un flash : l'image publiée, telle qu'elle a été partagée, puis le texte du
 *  post, sa mise en forme WhatsApp rendue (whatsapp.ts). Rien tant que le flash n'a pas
 *  d'image : elle est capturée à la publication, et une page sans elle ne doit pas
 *  partir en ligne. */
export function renderFlashHtml(share: FlashShare | null, caption: string): string {
  if (!share) return ''
  const text = whatsappHtml(caption)
  return [
    `<figure class="bs-flash-image"><img src="${esc(share.src)}" alt="${esc(share.alt)}"></figure>`,
    text ? `<div class="bs-text bs-flash-caption">${text}</div>` : '',
  ].join('')
}

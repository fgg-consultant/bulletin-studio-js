/** Imprimer le bulletin (le PDF est l'impression du navigateur) : ses cartes à leur taille
 *  sur papier, et son pied au bas de sa dernière page (Canvas.vue).
 *
 *  La mise en page d'impression peut se poser à l'écran : la classe `bs-printing` porte
 *  les mêmes règles que @media print (`@variant print`, style.css), `bs-measuring` y coupe
 *  les transitions (le canevas en a sur ses marges, qui sinon garderaient un temps leur
 *  valeur d'écran).
 *
 *  Les cartes : un canvas WebGL garde la taille de son dernier rendu, et le cadre d'une
 *  carte n'a pas la même largeur à l'écran et sur papier (une bande vide à côté, ou la
 *  carte rognée). Le bouton PDF pose donc la mise en page d'impression, attend que les
 *  cartes s'y redessinent, puis imprime (`preparePrint`, `finishPrint`). Ctrl+P n'attend
 *  pas : les cartes y sont étirées à leur cadre (style.css).
 *
 *  Le pied : l'impression ne sait pas mettre un élément au bas de la dernière page
 *  seulement (un élément fixe se répète sur chacune). Juste avant d'imprimer
 *  (`beforeprint`, que le bouton PDF comme Ctrl+P déclenchent), on coule le bulletin
 *  dans des colonnes de la taille d'une page : le navigateur l'y découpe comme à
 *  l'impression, mêmes règles de coupure (un tableau, une carte ne se coupent pas), mêmes
 *  marges en haut et en bas de chaque page (le padding répété de `.bs-page`), et la
 *  position de la cale dans la dernière colonne dit ce qui reste de la page. Posé, lu et
 *  défait dans la même tâche : rien ne s'affiche, les cartes ne changent pas de taille. */

const PX_PER_MM = 96 / 25.4
const PAGE_HEIGHT = 297 * PX_PER_MM // A4, sans marges (@page de style.css)
/** le pied finit un peu au-dessus du bas de la page : un écart de mise en page entre la
 *  mesure et l'impression (un zoom, un autre navigateur) ne le renvoie pas seul sur une
 *  page de plus. Son fond est prolongé jusqu'au bord (style.css). */
const SAFETY = 6 * PX_PER_MM
/** une tuile perdue ne retient pas l'impression : on imprime ce qui est là */
const MAP_WAIT = 8_000

/** La hauteur de la cale : ce qui sépare la fin du bulletin (`end`, depuis le haut de sa
 *  dernière page) du pied posé au bas de cette page, sur sa marge du bas (`margin`) ;
 *  s'il n'y tient plus, la fin de cette page plus de quoi le mettre au bas de la
 *  suivante, qui commence sous sa marge du haut (la même). */
export function footerSpace(end: number, footer: number, margin: number, page = PAGE_HEIGHT): number {
  const bottom = page - margin // où finit le contenu d'une page
  const left = bottom - end - footer
  return left >= 0 ? left : bottom - end + (bottom - margin - footer)
}

const root = document.documentElement
let scrolled: { canvas: number; x: number; y: number } | null = null

function parts() {
  const page = document.querySelector<HTMLElement>('.bs-page')
  return {
    page,
    canvas: page?.closest<HTMLElement>('.bs-canvas') ?? null,
    spacer: page?.querySelector<HTMLElement>(':scope > .bs-pdf-footer-spacer') ?? null,
    footer: page?.querySelector<HTMLElement>(':scope > .bs-pdf-footer') ?? null,
  }
}

function enterPrintLayout() {
  const { canvas } = parts()
  scrolled = { canvas: canvas?.scrollTop ?? 0, x: window.scrollX, y: window.scrollY }
  root.classList.add('bs-measuring', 'bs-printing')
}

function leavePrintLayout() {
  root.classList.remove('bs-printing')
  void root.offsetHeight // le style d'écran rétabli tant que les transitions sont coupées
  root.classList.remove('bs-measuring')
  // le canevas a cessé de défiler le temps de l'impression : sa position est à remettre
  const { canvas } = parts()
  if (scrolled && canvas) canvas.scrollTop = scrolled.canvas
  if (scrolled) window.scrollTo(scrolled.x, scrolled.y)
  scrolled = null
}

/** Le bouton PDF, avant d'ouvrir l'impression : la mise en page d'impression à l'écran,
 *  et ses cartes redessinées à leur taille sur papier. */
export async function preparePrint(): Promise<void> {
  enterPrintLayout()
  // à la demande : map.ts est dans un morceau du bundle à part, que l'entrée n'importe
  // jamais d'emblée (vite.config.ts, noChunkImportsAnEntry)
  const { mountedMaps } = await import('./map')
  const wait = (p: Promise<void>) => Promise.race([p, new Promise<void>((done) => setTimeout(done, MAP_WAIT))])
  await Promise.all([...mountedMaps.values()].map((map) => wait(map.redraw())))
}

/** Après l'impression du bouton PDF : l'écran retrouve sa mise en page (les cartes s'y
 *  redessinent d'elles-mêmes, elles suivent la taille de leur cadre). */
export function finishPrint(): void {
  if (root.classList.contains('bs-printing')) leavePrintLayout()
}

export function placePdfFooter(): void {
  const { page, spacer, footer } = parts()
  // les colonnes se posent autour de la page, pas sur elle : son padding se répète alors
  // en haut et en bas de chaque colonne, comme de chaque page imprimée
  const sheet = page?.parentElement
  if (!page || !sheet || !spacer || !footer) return
  const prepared = root.classList.contains('bs-printing') // le bouton PDF l'a posée
  const style = sheet.style.cssText

  spacer.style.height = '0px'
  if (!prepared) enterPrintLayout()
  sheet.style.cssText += `;column-width:${sheet.offsetWidth}px;column-gap:0;column-fill:auto;height:${PAGE_HEIGHT}px`
  const end = spacer.getBoundingClientRect().top - sheet.getBoundingClientRect().top
  const height = footer.getBoundingClientRect().height
  const margin = parseFloat(getComputedStyle(page).paddingBottom) || 0
  sheet.style.cssText = style
  if (!prepared) leavePrintLayout()

  spacer.style.height = `${footerSpace(end, height + SAFETY, margin)}px`
}

/** après l'impression : l'aperçu PDF montre le pied juste après le bulletin */
export function resetPdfFooter(): void {
  const { spacer } = parts()
  if (spacer) spacer.style.height = '0px'
}

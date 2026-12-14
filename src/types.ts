import type { Legend } from './map'

/** la période que couvre chaque numéro d'un modèle : un jour, une décade (1–10,
 *  11–20, 21–fin du mois) ou un mois — celle qui commence le jour où il est préparé */
export type Cadence = 'daily' | 'dekadal' | 'monthly'

/** ce que compose le studio : un bulletin (un document, imprimé en PDF) ou un flash
 *  média (une image carrée pour les réseaux sociaux, et le texte de son post). Fixé à
 *  la création du modèle ; ses numéros le reprennent. */
export type Kind = 'bulletin' | 'flash'

/** l'image d'un flash publié, telle que le studio l'a capturée et versée dans la
 *  bibliothèque : celle que montre sa page et l'aperçu de son lien */
export interface FlashShare {
  imageId: number
  src: string
  /** le texte du visuel, pour qui ne voit pas l'image */
  alt: string
}

export type BlockType =
  | 'header'
  | 'map'
  | 'forecast'
  | 'cities'
  | 'text'
  | 'image'
  | 'button'
  | 'table'
  | 'date'
  | 'divider'
  | 'spacer'
  | 'columns'
  | 'animation'

export interface TableBlock {
  id: string
  type: 'table'
  /** la première ligne est une ligne d'en-tête */
  header: boolean
  rows: string[][]
}

export interface DateBlock {
  id: string
  type: 'date'
  /** format ISO YYYY-MM-DD */
  date: string
  /** « date du numéro » : affiche la date de la parution plutôt que `date` —
   *  un modèle la pose une fois, chaque numéro montre la sienne */
  issueDate?: boolean
  align: 'left' | 'center' | 'right'
}

export interface HeaderBadge {
  id: string
  text: string
}

export interface HeaderBlock {
  id: string
  type: 'header'
  eyebrow: string
  /** la première ligne masquée, son texte gardé pour le jour où on la remet ; absent :
   *  affichée, comme dans les documents d'avant */
  hideEyebrow?: boolean
  title: string
  subtitle: string
  badges: HeaderBadge[]
  /** sa couleur ; sous une photo, le voile qui garde le texte lisible */
  bg: string
  /** une photo en fond, celle du service ou du produit (le rendu wagtail : son url
   *  reste valable dans le html publié) ; null : la couleur seule */
  image: HeaderImage | null
}

export interface HeaderImage {
  id: number
  src: string
}

export interface TextBlock {
  id: string
  type: 'text'
  /** préréglage à la création : titre ou paragraphe */
  preset: 'heading' | 'text'
  /** état Lexical sérialisé (JSON) */
  state: string | null
}

export interface ImageBlock {
  id: string
  type: 'image'
  src: string | null
  /** image de la bibliothèque climweb ; absent pour une URL externe ou un vieux doc */
  imageId?: number | null
  alt: string
  caption: string
}

export interface ButtonBlock {
  id: string
  type: 'button'
  label: string
  href: string
  align: 'left' | 'center' | 'right'
}

export interface DividerBlock {
  id: string
  type: 'divider'
}

export interface SpacerBlock {
  id: string
  type: 'spacer'
  size: 'sm' | 'md' | 'lg'
}

export interface ColumnsBlock {
  id: string
  type: 'columns'
  ratios: number[]
  columns: Block[][]
}

export interface MapBlock {
  id: string
  type: 'map'
  /** couche raster geomanager */
  layerId: string | null
  layerTitle: string
  /** chemin des tuiles, avec {z}/{x}/{y} */
  tiles: string | null
  /** date figée à la composition — un numéro archivé garde ses données */
  time: string | null
  /** figée elle aussi : le style de la couche peut changer après publication */
  legend: Legend | null
  bounds: number[] | null
  height: 'sm' | 'md' | 'lg'
  /** l'id de son fond (basemaps.ts) : le document ne garde que lui */
  basemap: string
  /** un départ de flash « Image satellite » : le sélecteur s'ouvre sur la catégorie
   *  satellite du catalogue, tant qu'aucune couche n'est choisie */
  suggest?: 'satellite'
}

/** Une animation : une couche du catalogue, ses dates l'une après l'autre. Réservée aux
 *  flashs : leur image devient un GIF du carré entier, une image par date
 *  (animation/record.ts). Le bloc ne garde que la recette — la couche, ses dates, la
 *  vitesse ; jamais le GIF, qui est l'image du flash. */
export interface AnimationBlock {
  id: string
  type: 'animation'
  layerId: string | null
  layerTitle: string
  /** comme MapBlock : chemin des tuiles, ou gabarit GetMap d'un WMS avec {time} */
  tiles: string | null
  /** le nombre d'images voulu ; `times` en a moins quand le service n'offre pas assez
   *  de dates */
  frames: number
  /** vrai : les dates les plus récentes du service, relues à l'ouverture d'un brouillon
   *  — un numéro fait d'un modèle anime les siennes, pas celles du modèle. Faux :
   *  l'auteur a choisi la dernière image, `times` ne bouge plus */
  latest: boolean
  /** les dates des images, de la plus ancienne à la plus récente, figées à la dernière
   *  lecture du service : un flash rouvert rejoue les siennes */
  times: string[]
  /** le temps de chaque image, en ms ; la dernière dure plus (animation/steps.ts) */
  delay: number
  bounds: number[] | null
  /** l'id de son fond (basemaps.ts) */
  basemap: string
  /** le départ « Animation satellite » : le sélecteur s'ouvre sur la catégorie
   *  satellite du catalogue */
  suggest?: 'satellite'
}

/** La carte de prévision : les villes du pays, leur condition et leurs températures,
 *  dessinées par le serveur à partir de la prévision du document (`doc.forecast`),
 *  corrections comprises. Un modèle en montre l'aperçu, un numéro fige la sienne dans
 *  la bibliothèque climweb. */
export interface ForecastBlock {
  id: string
  type: 'forecast'
  preset: string
  /** jours après la date du numéro : 0 la carte du jour, 1 celle du lendemain… */
  dayOffset: number
  /** un numéro : l'image de la bibliothèque, figée */
  src: string | null
  imageId: number | null
  /** ce d'après quoi elle a été dessinée (forecast.ts `signature`) : une correction
   *  depuis, et le studio propose de la redessiner */
  drawn: string | null
  /** vide : un texte alternatif construit à partir du créneau et de la date */
  alt: string
  caption: string
}

/** Une ville de la grille, ses valeurs telles que forecastmanager les garde : null
 *  pour ce que l'office ne publie pas. Seule sa condition se corrige. */
export interface CityForecastRow {
  slug: string
  name: string
  /** la condition de forecastmanager (clearsky_day…) : ce que la carte dessine */
  symbol: string | null
  /** l'icône de la condition, svg de forecastmanager (chemin du site) */
  icon: string | null
  /** le libellé de la condition : texte alternatif de l'icône */
  condition: string
  tmax: number | null
  tmin: number | null
  /** la seule température d'un office qui ne publie ni min ni max */
  temp: number | null
  wind: number | null
  /** d'où vient le vent, en degrés */
  windDir: number | null
  /** corrigée par le prévisionniste : la condition de l'office, qu'on peut rétablir */
  office?: { symbol: string | null; icon: string | null; condition: string }
}

/** La prévision d'un jour, telle qu'un numéro la fige : celle de l'heure publiée la
 *  plus proche de celle du modèle */
export interface ForecastDay {
  date: string
  /** l'heure lue (HH:MM) : à J+2, un fournisseur n'en donne qu'une toutes les 3 h */
  period: string
  /** son libellé dans forecastmanager */
  periodLabel: string
  units: { temperature: string | null; wind: string | null } | null
  rows: CityForecastRow[]
  /** empreinte des valeurs de l'office : une autre côté serveur propose « Actualiser » */
  version: string
}

/** La prévision d'un document : l'heure que le modèle choisit parmi celles de
 *  forecastmanager, le nom qu'il lui donne (« Après-midi » : 14:00 n'est qu'une
 *  source), et dans un numéro, ce qu'il en a figé, jour par jour. La carte et la
 *  grille des villes la montrent toutes deux : une correction vaut pour les deux. */
export interface DocForecast {
  /** HH:MM ; null tant que le modèle n'en a pas choisi */
  period: string | null
  /** vide : le libellé de forecastmanager */
  label: string
  /** un numéro : par décalage de jour ("0", "1"…), celle de `date + dayOffset` */
  days: Record<string, ForecastDay>
}

/** Les prévisions par ville, en grille : le pendant HTML de la carte de prévision. Les
 *  lignes sont celles du document ; le choix des villes s'applique au rendu. */
export interface CitiesBlock {
  id: string
  type: 'cities'
  dayOffset: number
  /** les villes montrées, par slug et dans l'ordre ; null = toutes, par nom */
  cities: string[] | null
  /** colonnes de villes, remplies l'une après l'autre */
  columns: number
}

export type Block =
  | HeaderBlock
  | TextBlock
  | ImageBlock
  | ButtonBlock
  | TableBlock
  | DateBlock
  | DividerBlock
  | SpacerBlock
  | ColumnsBlock
  | MapBlock
  | ForecastBlock
  | CitiesBlock
  | AnimationBlock

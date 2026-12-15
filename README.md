# Bulletin Studio

Éditeur WYSIWYG de bulletins par blocs (style Mailchimp), intégré à climweb par le paquet
[climweb-bulletin-studio](https://github.com/wmo-raf/climweb-bulletin-studio).

- **Vue 3 + TypeScript + Vite + Tailwind 4**
- **Lexical** : moteur rich-text de chaque bloc texte/titre (gras, italique, listes, liens, titres, alignement, historique Ctrl+Z)
- **vuedraggable (SortableJS)** : drag & drop palette → page, réordonnancement, colonnes imbriquées

```bash
npm install
npm run dev      # http://localhost:5180 (port fixe : la page django pointe dessus)
npm run build
npm test         # vitest : les modules purs (périodes, routeur, listes, libellés, dates)
```

Les tests couvrent ce qui se calcule sans serveur ni navigateur : `periods.ts`,
`router.ts`, `catalog.ts`, `newPublication.ts`, les dates d'`i18n.ts` et `clock.ts`. Ils
tournent sous happy-dom (api.ts et i18n.ts lisent le point de montage au chargement), en
anglais et en UTC. vitest 4 et non 5, qui exige Node 22 : Node 20 doit suffire.

L'app n'est pas autonome : elle est montée par la page d'admin django, qui lui passe les
urls de l'API, le jeton CSRF et la base des assets par attributs `data-*` sur
`#bulletin-studio-app`. Lancer `npm run dev` seul affiche l'app, mais sans store.

## Navigation

Un **modèle** est un bulletin marqué comme tel, rattaché à un produit climweb ; il sert de
point de départ qu'on copie. Un **numéro** est une parution publiable de ce produit, pour
une période de la cadence du modèle. Une **publication sans modèle** est un bulletin ou un
flash ponctuel, parti d'une mise en page : son jour est à lui, l'auteur le choisit.

Routing par hash (`router.ts`) :

| adresse | page |
|---|---|
| `#/` | accueil : les brouillons préparés automatiquement à relire (la cloche de l'en-tête les compte), puis deux cartes — Bulletins (les chiffres, et les couvertures des modèles pour en commencer un) et Modèles (ce qu'ils sont, leurs couvertures, qui les ouvrent) —, ce qui reste à publier, les dernières publications |
| `#/templates` | les modèles, leur rythme, leurs brouillons automatiques, leurs numéros |
| `#/templates/<id>` | un modèle : ses réglages, son prochain brouillon, ses numéros année par année |
| `#/templates/new` | nouveau modèle : produit climweb + point de départ (`#/new` y mène aussi) |
| `#/bulletins?…` | toutes les publications, filtrées par titre, type, statut, modèle ; les filtres vivent dans l'adresse |
| `#/settings` | les réglages du studio, ceux de tout le site |
| `#/b/<id>` | l'éditeur |

« Nouvelle publication » (en-tête du studio) ouvre une fenêtre : un bulletin ou un
flash, d'un modèle pour la période en cours, la suivante ou celle d'un autre jour, ou sans
modèle à partir d'une mise en page de `templates.ts`. Elle prévient quand un numéro de la
période existe déjà. « Nouveau numéro » et « Nouveau flash » d'un modèle (sa ligne, sa
page, son éditeur) créent celui de la période en cours sans rien demander ; la fenêtre ne
paraît que s'il existe déjà, ou pour dire une erreur.

L'accueil suit la maquette « Bulletin module: template thumbnails » (déc. 2026) : on y
commence un bulletin ou un flash d'un clic sur la **couverture** d'un modèle, qui crée son
numéro de la période en cours : le même chemin que « Nouveau numéro ». La couverture est un
dessin de page en miniature (`covers.ts`, `Cover.vue`) que le modèle choisit dans l'onglet
Réglages de son éditeur (`CoverSettings.vue`) ; le serveur garde son nom (`cover`) sans le
lire. Les départs de `templates.ts` donnent la leur au modèle qu'ils créent, les mises en
page la page générique ; un modèle sans couverture, ou dont le dessin a été retiré, prend
celle de sa cadence (un bulletin) ou la photo (un flash). À la place du dessin, le modèle
peut prendre une image à lui, téléversée dans le même onglet ou choisie dans la
bibliothèque (`ImageLibrary.vue`, le choix du bloc image aussi) : le serveur la garde
(`coverImage`, l'image et sa vignette à la taille des dessins) ; supprimée de la
bibliothèque, le dessin revient, resté choisi dessous.

Dans l'éditeur, la première ligne dit où l'on est (Accueil › Modèles › le modèle › N° 32 ·
11–20 nov. 2026) et la seconde ce qu'on modifie, dans la couleur de sa nature : un numéro
(bleu), un flash (violet), un modèle (ambre, avec sa périodicité et ses brouillons
automatiques), une publication sans modèle (son jour).

La liste des bulletins est lue une fois par page (`library.ts`) ; tout ce que les pages en
tirent est calculé dans `catalog.ts`, pur.

Les **réglages** (`settings.ts`, `SettingsPage.vue`) valent pour tous les bulletins et
flashs du site, là où l'identité d'un flash est celle de son modèle : d'abord les valeurs
par défaut, que prend un bloc qu'on ajoute (le fond des cartes et des animations ; la
couleur principale, le fond de l'en-tête dans les mises en page de départ d'un bulletin et
dans un en-tête qu'on ajoute ; les blocs déjà posés gardent le leur), puis une section par
sorte de bloc (les couleurs des
températures maximales et minimales des prévisions par ville), que le rendu suit. Ces
couleurs sont écrites dans le html (`--bs-tmax`, `--bs-tmin` sur `.bs-cities`) : une page
publiée garde celles de sa publication jusqu'à la suivante. Le serveur les garde telles
que le studio les envoie (`api/settings/`) ; `settingsOf` complète et vérifie ce qu'il lit,
un réglage ajouté plus tard ne demande rien au serveur. On les modifie sur une copie,
qu'« Enregistrer » envoie ; sans le droit de les changer (superutilisateur, ou un groupe
qui l'a reçu dans Wagtail), on les lit seulement.

La couleur principale se choisit en pastilles, comme dans l'en-tête : la palette proposée
après l'étude des 30 sites ClimWeb joignables (décembre 2026, `PALETTE` dans `colors.ts`),
treize couleurs en trois familles (bleus, sarcelles et verts, chauds et neutres ; chacune
une foncée puis une claire), sans fond, et une couleur personnalisée. Chacune vient avec
son texte, comme la proposition les associe (`ink` et `sub`, `headerInk`) : du blanc et un
pâle de sa teinte sur une foncée, une encre foncée de sa teinte sur une claire, le bleu
océan sur la page sans fond ; le bleu des Seychelles garde le blanc demandé (2,4:1). Le
titre, la première ligne et les badges prennent l'une, le résumé l'autre ; une couleur
hors de la palette suit la règle (blanc et un pâle d'elle sur une foncée, ardoise sur une
claire). L'éditeur, les pastilles (« Aa ») et l'aperçu des réglages, la page publiée
(`color` et `--bs-sub` en ligne, sous `bs-header-ink`) et le pied du PDF la suivent ; un
avertissement quand le résumé s'y lit mal (`headerContrast`, sous 4,5:1). Par défaut, l'ancien vert de l'en-tête (`HEADER_BG`) : un site qui n'a rien
choisi ne voit rien changer. L'en-tête d'un flash ne prend jamais « sans fond »
(`headerBg`), et ses mises en page de départ gardent leurs couleurs. Les pastilles de
l'en-tête lui-même n'ont pas changé.

## Langues

L'interface est traduite en anglais (langue source), français, espagnol, portugais et
arabe : un catalogue par langue dans `src/locales/`, un `t()` maison dans `src/i18n.ts`
(`Intl.PluralRules` pour les pluriels, `Intl.DateTimeFormat` pour les dates — pas de
dépendance). La langue vient de climweb par `data-locale` sur le point de montage, donc
l'app suit celle de l'admin wagtail ; le sens RTL est hérité du `dir` de l'admin. Les
autres langues de climweb (am, sw) retombent sur l'anglais tant qu'aucun catalogue
n'existe.

Une clé absente d'un catalogue retombe sur l'anglais, et le type `Catalog` interdit
d'inventer une clé. Les valeurs par défaut insérées dans le document (« Bulletin »,
« Colonne 1 »…) sont traduites elles aussi : elles suivent la langue de l'auteur au
moment où le bloc est créé.

## Modèle de données

Le document est un arbre de blocs (`src/types.ts`) :

```
{ title, blocks: Block[] }
Block = header { eyebrow, title, subtitle, badges[], bg, image: { id, src } | null }
      | text (état Lexical sérialisé) | image | button | divider | spacer
      | table { header, rows: string[][] } | date { date ISO, align }
      | columns { ratios, columns: Block[][] }   // pas de colonnes imbriquées
```

- L'en-tête d'un bulletin peut se poser sur une photo, sous sa couleur devenue un voile
  (épais du côté du texte) : la bannière de la page de son service dans climweb, ou
  l'image de son produit, que le serveur propose à l'ouverture (`backgrounds`) quand
  elles sont assez grandes. Pas dans un flash, dont le fond est déjà une carte ou une
  image. Sa couleur peut aussi être « transparent » (un bulletin seulement) : le texte
  en bleu océan sur la page, ou en blanc ourlé d'ombre sur la photo, sans voile ; le pied du PDF passe
  alors au gris clair.
- Enregistrement dans climweb (`src/store.ts` → `src/api.ts`), en brouillon Wagtail ;
  publier est une action explicite.
- Chaque enregistrement envoie **le document et son rendu HTML** (`src/render.ts`) :
  c'est ce HTML que sert la page publique du bulletin, il n'y a pas de moteur de rendu
  côté python à tenir synchronisé. Ce n'est pas une capture du DOM de l'éditeur mais un
  rendu de sortie : uniquement des classes `bs-*` et des styles inline, stylés par
  `src/content.css` — la même feuille des deux côtés.
- « Exporter PDF » passe par l'impression native du navigateur (la feuille `@media print`
  force le rendu « pdf » et masque le chrome d'édition). `@page { margin: 0 }` supprime les
  en-têtes/pieds injectés par le navigateur ; la respiration vient d'un padding en mm,
  répété en haut et en bas de chaque page (`box-decoration-break: clone`).
- 3 modes d'aperçu : desktop (980 px, colonnes libres), pdf (770 px, 2 colonnes max — les
  rangées de 3+ se replient), mobile (420 px, tout empilé).
- Les images passent par la bibliothèque climweb (`api/images/`) : le bloc image
  téléverse le fichier, reçoit l'url d'une rendition et ne garde que cette url et l'id.
  Le bouton « Bibliothèque » repioche une image déjà présente sur le site. Coller une URL
  externe reste possible — le bulletin dépendra alors de ce domaine.

## Cartes

Le bloc carte choisit une couche dans le catalogue geomanager (`api/datasets/`), par une
recherche (un site du Data Helper en compte des centaines) : pas de `DashboardMap` à
configurer au préalable. Choisir une couche fige dans le document ses tuiles, **sa date**
et sa légende — un numéro archivé doit continuer d'afficher les données de sa décade.
« Cadrer ici » fige le cadrage courant.

- Le fond de carte se choisit par carte, parmi ceux du sélecteur de la carte d'accueil de
  climweb, mêmes ids et mêmes sources (`src/basemaps.ts`, une copie : climweb ne les
  expose que dans son bundle) : OpenFreeMap clair (le défaut, sauf autre choix des
  réglages), coloré ou sombre, gris
  clair d'Esri, OpenTopoMap. Pas son « OSM Standard », dont les tuiles ne s'affichaient
  pas. Le document ne garde que l'id. La couche et les frontières passent sous les noms
  de lieux d'un fond vectoriel ; un fond qui ne se charge pas cède la place à un fond
  uni.

- Couche raster de geomanager : son TileJSON donne le chemin des tuiles et les dates.
- Couche WMS (toutes celles du Data Helper) : le document garde le gabarit GetMap de
  geomanager tel quel, url absolue du service, `{bbox-epsg-3857}` rempli par maplibre et
  `{time}` par `map.ts`. Dates et légende viennent des capabilities du service, lues dans
  le navigateur (`wms.ts`) comme le fait la carte de geomanager ; la légende est l'image
  que publie le service, posée sur la carte.
- Le style d'une couche WMS se choisit dans une liste, chaque style avec sa légende (le
  LegendURL des capabilities, sinon un GetLegendGraphic ; `wmsStyles.ts`,
  `StylePicker.vue`), sur une carte comme sur une animation ; la liste ne paraît que
  pour une couche qui en a plusieurs (souvent chez ECMWF, jamais chez eStation). Le
  style choisi est le paramètre `STYLES` du gabarit gardé dans le document : vide, le
  style par défaut du service, celui des documents d'avant. La légende de la carte le
  suit : celle en couleurs de geomanager ne vaut que pour le style par défaut.
- Une couche transparente ressemble à une carte en panne. L'éditeur dit sur la carte si
  elle se charge, si le service l'a refusée, ou si elle n'a rien à montrer sur la vue à
  cette date (une image GetMap de la vue entièrement transparente) : c'est le cas de
  bien des couches au-dessus d'un pays donné (la pluie en saison sèche, celles qui ne
  couvrent que l'Europe).

Sur la page publiée, chaque carte n'est qu'un `<div class="bs-map" data-tiles data-time
data-bounds data-basemap>` : `src/embed.ts` (une seconde entrée de build, quelques centaines d'octets)
l'anime avec `src/map.ts`, le **même** code que l'éditeur. maplibre n'est pas empaqueté —
climweb en sert un en global, chargé aussi bien par la page d'admin que par la page
publique, donc jamais deux versions. La légende, elle, est du HTML statique : elle
s'imprime et ne dépend d'aucun script.

## Flash réseaux sociaux

Le second genre de modèle (`kind: 'flash'`, « Social media flash » dans l'interface) :
une image carrée pour les réseaux sociaux et le texte de son post. Ses départs, un par
média (`templates.ts`) : image satellite (le sélecteur de couches s'ouvre sur la
catégorie satellite du catalogue), animation satellite, carte, tableau, image de l'auteur, et la carte de
prévision là où forecastmanager est installé. Le document garde, à côté des blocs, `caption` (le texte du
post) et `share` (l'image de la dernière publication).

- `FlashCanvas.vue` montre le document en carré de 540 px : l'identité de l'organisation,
  petite, en haut, sur une barre ou posée sur l'image, son logo foncé ou clair, avec ou
  sans drapeau (les réglages du flash, `FlashSettings.vue`, gardés dans `doc.identity`), le site et le crédit du fond de carte au pied — une
  image transférée de groupe en groupe doit dire d'où elle vient. La première carte ou
  image remplie (carte de prévision comprise) fait le fond de tout le carré sous la
  barre, sans légende ; le reste se pose dessus, le pied sur fond transparent, les blocs
  d'avant le fond en haut, ceux d'après en bas, sur des cartons. Pas de texte sur
  l'image hors tableau (la palette d'un flash n'a ni texte, ni date, ni bouton) : le
  bandeau dit quoi et quand, ce qui se passe et que faire vont dans le post, la légende
  de l'image sur WhatsApp. Les réglages du fond (couche, date,
  image) passent sous le carré. Sans fond, les blocs s'empilent sur blanc. Ce qui déborde
  est signalé, et la publication le fait confirmer.
- `share.ts` capture ce DOM à 1080 px avec modern-screenshot : pas de second moteur de
  mise en page. La classe `.bs-capturing` masque le chrome d'édition le temps de la
  capture, et les cartes sont redessinées à leur nouvelle taille avant (un canvas WebGL
  redimensionné est vide jusqu'à la frame suivante). Elles sont montées en double
  définition, et leur cadrage suit l'auteur : on exporte ce qu'on voit.
- `FlashPanel.vue` : le texte du post, et le partage — feuille de partage du système,
  « Copier l'image » puis « Copier le texte » (les deux temps de WhatsApp Web),
  téléchargement. Aucun compte de réseau n'est relié. Le panneau prend la largeur que
  le carré laisse, jusqu'à 32rem.
- `CaptionEditor.vue` : le texte du post mis en forme comme dans WhatsApp (gras,
  italique, barré, code, emojis), avec Lexical. Le document garde le texte au format
  de WhatsApp (`*gras*`, `_italique_`, `~barré~`, ```` ```code``` ````), celui qui part
  tel quel : `whatsapp.ts` le lit, l'écrit et le rend pour la page publiée. Taper
  `*gras*` met en gras ; un texte collé est lu comme un message WhatsApp.
- `emoji.ts` : le sélecteur d'emojis, tout le catalogue Unicode (emoji-picker-element),
  cherché dans la langue de l'admin. Les données CLDR de en, fr, es et pt sont dans le
  bundle (`assets/data-*.json`), pas sur un CDN : celles de la langue se chargent à la
  première ouverture, puis restent dans IndexedDB. L'arabe n'en a pas : interface
  traduite, recherche en anglais. La rangée des favoris commence par la météo.
- Publier capture l'image, la verse dans la bibliothèque (collection « Media flashes ») ;
  le html du flash est cette image puis le texte du post.
- Un bloc **animation** (palette d'un flash seulement) fait de l'image un GIF animé :
  une couche du catalogue, ses dates l'une après l'autre (2 à 24 images, la dernière
  tenue plus longtemps), les plus récentes — relues à l'ouverture d'un brouillon — ou
  jusqu'à une date choisie. Le document ne garde que la recette (`AnimationBlock` dans
  `types.ts`). `src/animation/` : `steps.ts` les dates et leur cadence (pur),
  `player.ts` la lecture et l'enregistrement image par image, `record.ts` la capture
  du carré à chaque date, `gif.ts` l'encodage (gifenc, chargé à la demande). La carte
  monte une couche par date (`map.ts`, `frames` et `showFrame`) : toutes chargées
  d'emblée, passer de l'une à l'autre n'attend rien. Le GIF fait 720 px (sans
  compression d'une image à l'autre, 24 images à 1080 px passeraient le plafond de
  wagtail) ; le presse-papier ne prend que du PNG, « Copier l'image » disparaît.

Un bulletin, lui, donne à l'aperçu de son lien (l'og:image de climweb) sa première image
ou carte de prévision (`firstImageId`, envoyé en `shareImage` à chaque enregistrement).

## Structure

```
src/
  api.ts                    client du store climweb (product-pages, CRUD, publish)
  router.ts                 routes par hash, et leurs adresses
  settings.ts               les réglages du studio : valeurs par défaut des blocs, allure de chaque sorte
  library.ts                la liste des bulletins, partagée par les pages
  catalog.ts                ce que les pages en tirent : à publier, filtres, libellés (pur)
  covers.ts                 les couvertures des modèles, celle d'un modèle qui n'en a pas (pur)
  periods.ts                période d'un numéro selon la cadence, son rang (pur, = periods.py)
  newPublication.ts         la fenêtre « Nouvelle publication » : état, périodes proposées
  clock.ts                  l'heure du site et celle de l'auteur
  store.ts                  état réactif du doc ouvert + sélection + helpers (remove/duplicate/export)
  render.ts                 document → HTML publié
  map.ts                    rendu d'une carte, partagé éditeur / page publiée
  wms.ts                    dates et styles d'une couche WMS, lus dans les capabilities
  wmsStyles.ts              les styles d'une couche WMS, leur légende, le style que demande un gabarit
  layers.ts                 couches du catalogue geomanager : tuiles, dates, légende (cartes et animations)
  animation/                l'animation d'un flash : dates (steps), lecture (player), capture (record), GIF (gif)
  embed.ts                  hydratation des cartes sur la page publiée
  share.ts                  capture d'un flash, image d'aperçu d'un lien, presse-papier et partage
  whatsapp.ts               le texte du post d'un flash, au format WhatsApp : lecture, écriture, html
  emoji.ts                  le sélecteur d'emojis du texte d'un flash (catalogue complet)
  lexical.ts                thème et nœuds Lexical partagés éditeur / rendu
  content.css               styles du contenu (éditeur + page publiée)
  pages/
    HomePage.vue            accueil
    TemplatesPage.vue       les modèles
    TemplatePage.vue        un modèle et ses numéros
    BulletinsPage.vue       les publications, filtrées
    NewTemplatePage.vue     nouveau modèle : produit climweb + point de départ
    SettingsPage.vue        les réglages du studio
  components/
    studio/                 le cadre des pages (en-tête, sections), fil d'Ariane, pastilles
    NewPublicationDialog.vue  la fenêtre « Nouvelle publication »
    Editor.vue              coquille de l'éditeur (en-têtes + sidebar + canvas)
    EditorHeader.vue        où l'on est, enregistrement, aperçus, publier
    EditorContext.vue       ce qu'on modifie : période et état d'un numéro, réglages d'un modèle
    Sidebar.vue             palette de blocs (clic = ajout à la fin, drag = dépôt ciblé) ;
                            pour un modèle, un flash, une prévision, un onglet Réglages à côté
    CoverSettings.vue       la couverture d'un modèle, dans cet onglet : un dessin, ou une image
    ImageLibrary.vue        la bibliothèque d'images où l'on en choisit une (bloc image, couverture)
    FlashSettings.vue       les réglages d'un flash : son logo, son drapeau, où ils se posent
    Canvas.vue              la page en construction
    FlashCanvas.vue         le carré d'un flash réseaux sociaux
    FlashPanel.vue          le texte du post et le partage d'un flash
    LayerPicker.vue         le choix d'une couche du catalogue (carte, animation)
    StylePicker.vue         le choix du style d'une couche WMS, chacun avec sa légende
    AnimationSettings.vue   les réglages d'une animation : dates, nombre d'images, vitesse
    CaptionEditor.vue       l'éditeur du texte du post, au format WhatsApp
    BlockRenderer.vue       cadre commun d'un bloc (sélection, déplacer/dupliquer/supprimer)
    TextToolbar.vue         barre de formatage Lexical du bloc sélectionné
    blocks/                 un composant par type de bloc
```

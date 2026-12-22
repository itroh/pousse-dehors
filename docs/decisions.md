# Journal des décisions

Les plus récentes d'abord. Chaque entrée porte un numéro DEC-xx, une date et un titre, puis quatre lignes : ce qui est décidé, la raison, les fichiers et écrans touchés, et d'où vient la décision.

Une entrée publiée ne change plus. Pour revenir sur un choix, on écrit une nouvelle entrée qui le dit, et l'ancienne reçoit la mention « remplacée par DEC-xx ». Quand plus rien d'une entrée ne tient, elle descend dans « Archivées », en bas du fichier.

---

### DEC-48 · 2026-12-22 · Le nettoyage de la nuit garde les masquées et les sources muettes ; seuls les liens web passent

- **Décision :** le script de la nuit ne supprime plus une sortie masquée que sa source ne donne plus : elle reste invisible et garde son masquage si elle revient. Une source qui ne donne aucune sortie un soir garde celles de la veille. Une sortie dont l'âge a été corrigé, retirée par sa source, disparaît quand même (elle peut avoir été annulée). Un lien venu d'une source n'est gardé que s'il commence par `http://` ou `https://` (« www.… » reçoit `https://`).
- **Pourquoi :** revue de code du 2026-12-22. Une source en panne effaçait toutes ses sorties à venir, avec les masquages et les corrections. Un lien `javascript:` glissé dans une fiche aurait pu voler la session de la gérante.
- **Conséquences :** `scripts/sorties.ts` (`rangerDansLaBase`, `lienWeb`), `scripts/lieux.ts`, `scripts/captures.ts` (`nomDeFichier`), `supabase/2026-12-22-droits.sql`, `public/_headers`, `index.html` (GoatCounter figé), `.github/workflows/site.yml` (actions et wrangler figés). Si une source change l'heure ou le titre d'une sortie, son identifiant change : elle revient comme neuve, et l'ancienne, masquée, reste jusqu'à sa date.
- **Source :** Hortense, le 2026-12-22 (« garder ma correction », puis « la retirer » pour une sortie à l'âge corrigé).

### DEC-47 · 2026-12-16 · Après le relevé Instagram : on garde l'ajout par capture

- **Décision :** les sorties vues sur Instagram et absentes des sources continuent d'entrer par les captures envoyées depuis l'appli (DEC-28). On ne demande pas, pour l'instant, de flux ou d'agenda aux comptes.
- **Pourquoi :** le relevé du 5 au 11 décembre dépasse le seuil de DEC-22 : plus d'une sortie sur trois vue en story manquait (12 sorties, surtout des fêtes et marchés de Noël de communes). L'ajout par capture est déjà en place et a publié ces sorties ; demander aux comptes serait plus lent et incertain. Limite acceptée : la couverture dépend des captures de la gérante.
- **Conséquences :** `docs/now.md` (la tâche « choisir la suite » sort de la liste), `docs/spike-donnees.md`. Le bilan à 3 semaines de l'ajout par capture (`docs/now.md`) dira s'il faut revenir sur ce choix.
- **Source :** Hortense, le 2026-12-16 (« pour l'instant on garde les captures »).

### DEC-46 · 2026-12-13 · Les lieux autour de Vannes et d'Auray : quatre sources nationales

- **Décision :** le mode Lieux couvre aussi la zone Vannes et Auray. Le script de la nuit croise DATAtourisme Bretagne (musées, parcs et jardins, avec leur site), Basilic du ministère de la Culture (médiathèques, musées de France), Data ES du ministère des Sports (piscines et patinoire publiques, ouvertes à l'année) et OpenStreetMap (parcs qui portent un nom, et toutes les aires de jeux : « Aire de jeux » quand elles n'ont pas de nom). Les parcs animaliers et de loisirs de DATAtourisme (Branféré, Tropical Parc) sont rangés dans « Musées et châteaux ». Un même lieu vu par deux sources n'apparaît qu'une fois. Ces sources ne donnent pas d'horaires : les lieux s'affichent sous « Horaires non précisés », et la gérante peut les saisir (DEC-40). Si une source ne répond pas une nuit, ses lieux restent dans la base jusqu'à la nuit suivante. Les serveurs publics d'Overpass refusent ou saturent depuis GitHub Actions : OpenStreetMap est lu dans un instantané du dépôt (`donnees/osm-vannes.json`), rafraîchi à la main avec `npm run osm`. Dans « Gérer », l'onglet « Horaires » montre une zone à la fois (celle de la liste au départ), avec des puces pour passer à l'autre.
- **Pourquoi :** la source des lieux de Nantes (Nantes Métropole) s'arrête à la métropole, et ni Vannes ni son agglomération ne publient leurs équipements. Les quatre sources sont ouvertes, sans clé et mises à jour.
- **Conséquences :** `scripts/lieux-vannes.ts` (tests dans `scripts/lieux-vannes.test.ts`), `scripts/lieux.ts`, `scripts/sorties.ts` (`lireCsv` lit aussi les points-virgules), `src/textes.ts` (sources, dont la mention OpenStreetMap exigée par l'ODbL), `docs/spike-donnees.md`. `src/HorairesLieux.svelte`, `package.json` (`npm run osm`). Avec 1 234 lieux, la table dépasse les 1 000 lignes que Supabase renvoie par requête : le site lit désormais les lieux et les sorties page par page (`toutLire`, `src/lib/base.ts`).
- **Source :** Hortense, le 2026-12-13 (« il faut ajouter des données de lieux à Vannes » ; parcs animaliers et de loisirs « en musées et châteaux » ; aires de jeux sans nom et tri par zone : « ok »).

### DEC-45 · 2026-12-13 · « Filtres » ne recopie plus les choix : une pastille les compte

- **Décision :** le bouton reste « Filtres », quels que soient les choix. Quand un âge ou un type est choisi, il prend le contour vert et une pastille vert plein, posée sur son coin, donne le nombre de choix (« 3 » pour 4 ans, 6 ans et Histoires). Le détail (« Filtres : 4, 6 ans · 1 type ») reste lu par les lecteurs d'écran. Pour que la ligne tienne, les trois boutons et leurs écarts se resserrent, et sous 375 px « Filtres » perd son icône de curseurs. Remplace le résumé visible de DEC-44.
- **Pourquoi :** la ligne reste sur une seule rangée (à 390, 375 et 360 px, filtres choisis ou non) et l'en-tête reste léger. Le nombre est écrit : l'information ne passe pas par la seule couleur.
- **Conséquences :** `src/App.svelte`, `DESIGN.md`, `docs/parcours.md`. Le parent ne voit plus quels âges sont gardés sans ouvrir « Filtres » : on le suivra avec `ouvrir-filtres`.
- **Source :** Hortense, le 2026-12-13 (« ne pas afficher le rappel des filtres sélectionnés, seulement un état du bouton ou une vignette »).

### DEC-44 · 2026-12-13 · Zone et jour visibles, âge et type sous « Filtres » ; âges et zone gardés sur l'appareil

- **Décision :** la rangée de filtres a trois boutons : la zone (« Nantes » ou « Vannes », solution B des maquettes du 2026-12-12), le jour, et « Filtres », qui regroupe les âges et les types et affiche ce qui est choisi (« 4, 6 ans · 1 type »). Seules les sorties et les lieux de la zone s'affichent. La zone suit la position du parent ; sans position, c'est la dernière choisie sur l'appareil, sinon Nantes ; un choix à la main l'emporte sur la position le temps de la visite. Les âges sont gardés sur l'appareil, comme les favoris. Le jour perd son petit calendrier pour que les trois boutons tiennent sur une ligne d'un téléphone de 390 px. GoatCounter compte la zone de chaque visite (`zone-nantes`, `zone-vannes`), les changements de zone et l'ouverture de « Filtres ». Remplace la portée de 70 km de DEC-43 et complète DEC-31 et DEC-39.
- **Pourquoi :** la zone et le jour changent toute la liste ; l'âge et le type l'affinent. Regrouper ces derniers libère la place de la zone sans deuxième ligne. Rangé sous « Filtres », l'âge, cœur de la promesse, demande un tap de plus : on le garde d'une visite à l'autre, le bouton dit quand il est actif, et `ouvrir-filtres` et `filtre-age-*` diront si les parents le trouvent encore.
- **Conséquences :** `src/App.svelte`, `src/lib/geo.ts` (`dansZone`, `zoneDe`, `centreDe`), `src/lib/affichage.ts` (`resumeFiltres`, zone dans `sortiesDuJour` et `lieuxDuJour`), `src/lib/preferences.ts`, `src/textes.ts`, `index.html`, `DESIGN.md`, `docs/parcours.md`, `docs/discovery.md` §7. Sur un téléphone de moins de 375 px, « Filtres » passe à la ligne ; avec des filtres choisis aussi, car le résumé est plus long. En mode Lieux, la zone Vannes n'a pas encore de lieux : la liste le dit.
- **Source :** Hortense, le 2026-12-13 (« B, mais je laisserais accessibles la localisation et le jour, et je regrouperais âge et type sous un bouton Filtres »).

### DEC-43 · 2026-12-12 · Deuxième zone : Vannes et Auray, par DATAtourisme et la veille

- **Décision :** le site couvre une deuxième zone, à 45 min de voiture de Vannes et d'Auray (50 km à vol d'oiseau autour de l'une ou l'autre ; DEC-16 reste pour Nantes). Les sorties de Bretagne viennent de l'export quotidien de DATAtourisme sur data.gouv.fr (sans clé, Licence Ouverte), troisième source du script de la nuit ; même tri que la base régionale (DEC-14, DEC-17) : la marque « enfants » de l'office, sinon un titre qui parle d'enfants, sans concert, conférence, sport ni vente. Vannes, absente de DATAtourisme, passe par la veille (office de tourisme du Golfe du Morbihan), comme Auray pour les sorties que DATAtourisme n'a pas. La liste n'affiche que les sorties à moins de 70 km du parent (ou de Nantes) : celles de Vannes ne se mêlent pas à celles de Nantes. Le Morbihan entier n'est pas retenu : le cercle de 50 km en couvre déjà presque tout (Lorient, Pontivy, Ploërmel) ; le reste (Le Faouët, Gourin, La Gacilly) est à plus d'1 h de Vannes et n'a donné que 9 sorties pour enfants en deux mois.
- **Pourquoi :** demande de la gérante ; aucune des sources déjà branchées ne couvre le Morbihan (mesures du 2026-12-10 et du 2026-12-12, `docs/spike-donnees.md`).
- **Conséquences :** `scripts/sorties.ts` (`depuisDatatourisme`, `lireCsv`, `erreurAjout`), `src/lib/geo.ts` (`ZONES`, `dansUneZone`), `src/lib/affichage.ts` (portée de 70 km), `src/textes.ts` (sources), `docs/veille.md`, `AGENTS.md`. L'export ne donne ni heure, ni âge, ni prix : ces sorties s'affichent « Horaires non précisés » et « Âge non précisé ». Le choix de la zone sans géolocalisation reste à trancher (maquettes du 2026-12-12) : en attendant, sans position, on voit Nantes.
- **Source :** Hortense, le 2026-12-12.

### DEC-42 · 2026-12-08 · Toute la fiche mène au site ; plus de bouton « Voir »

- **Décision :** sur une sortie ou un lieu qui a un site, toucher n'importe où sur la fiche ouvre ce site (le titre est un lien étendu à toute la fiche). Les pictogrammes (itinéraire, partage, crayon, cœur) et l'étiquette « À revoir » restent au-dessus et gardent leur action. Le bouton « Voir » des sorties et le pictogramme mappemonde des lieux disparaissent. Sur ordinateur, au survol, une barre verticale vert jardin de 3 px apparaît à gauche de la fiche, et les pictogrammes se posent sur un rond blanc. Le titre n'est pas souligné.
- **Pourquoi :** le gros bouton vert déséquilibrait les fiches et faisait doublon une fois la fiche entière cliquable. Un fond vert pâle au survol passait mal sur la fiche qui flotte sur la carte (un fond dans un cadre) ; une barre suffit.
- **Conséquences :** `src/SortieResume.svelte`, `src/LieuResume.svelte`, `src/textes.ts`, `DESIGN.md`, `docs/parcours.md`. L'activation (DEC-20) compte désormais le toucher de la fiche : cible plus grande, donc le taux d'avant le 2026-12-08 ne se compare pas tel quel (`docs/discovery.md` §7). On ne peut plus sélectionner le texte d'une fiche à la souris.
- **Source :** Hortense, le 2026-12-08.

### DEC-41 · 2026-12-08 · Un filet fin entre les fiches

- **Décision :** dans les listes, un filet fin (#D5E2DC, 1 px) sépare deux fiches, avec 16 px d'air de chaque côté.
- **Pourquoi :** sans cadre (DEC-39), les sorties flottaient : on ne voyait pas où l'une finit.
- **Conséquences :** `src/App.svelte`, `DESIGN.md`.
- **Source :** Hortense, le 2026-12-08.

### DEC-40 · 2026-12-08 · Les lieux dans la base, horaires saisis à la main, repères regroupés

- **Décision :** les lieux sont rangés chaque nuit dans une table `lieux` de la base, comme les sorties. Pour ceux dont la source ne donne aucun horaire, la gérante saisit les horaires habituels, jour par jour (deux plages au plus, un jour vide = fermé), dans un onglet « Horaires » de « Gérer » ; le script de la nuit ne touche jamais à cette saisie, et un lieu renseigné n'est pas retiré s'il manque un soir à la source. Les horaires de la source passent avant ceux saisis. Dans la liste, les lieux aux horaires inconnus viennent après ceux qu'on sait ouverts, sous « Horaires non précisés : vérifie avant d'y aller ». Sur la carte dépliée, les repères proches se regroupent en une bulle qui dit leur nombre (module Leaflet.markercluster).
- **Pourquoi :** le soir, il ne restait presque que des lieux aux horaires inconnus (11 musées sur 13) ; Hortense veut les repérer et les renseigner elle-même. 226 lieux s'empilaient sur Nantes. Les horaires de saison et les fermetures exceptionnelles attendront : ils compliquent trop le formulaire.
- **Conséquences :** `supabase/2026-12-08-lieux.sql` (à lancer une fois), `scripts/lieux.ts` (envoi vers la base avec `SUPABASE_SECRET_KEY`), `.github/workflows/site.yml`, `src/HorairesLieux.svelte`, `src/lib/horaires.ts`, `src/lib/affichage.ts`, `src/App.svelte` (le site lit les lieux dans la base, plus dans `lieux.json`), `src/Carte.svelte`, `package.json` (leaflet.markercluster).
- **Source :** Hortense, le 2026-12-08.

---

### DEC-39 · 2026-12-07 · Style « Douceur », le jour dans les filtres, les lieux de la métropole

- **Décision :** l'interface passe au style « Douceur » : en-tête vert pâle (le vert jardin à 8 %) arrondi en bas avec le soleil du logo, titres plus fins (Bricolage 500 et 600), une vignette par sortie (la photo de la source, sinon le pictogramme du type), plus de cadre autour des sorties, barre du bas blanche. Le choix Activités / Lieux est en tête de la liste et de la carte ; le jour devient le premier filtre (« Aujourd'hui ▾ »), devant Âge et Type. En mode Lieux : pas de filtre d'âge ; quatre types pour l'instant (Parcs et aires de jeux, Musées et châteaux, Bibliothèques et ludothèques, Piscines et patinoires ; Fermes et animaux et Autres viendront avec d'autres sources) ; un lieu fermé ce jour-là disparaît, un lieu sans horaires connus reste avec « Horaires non précisés ». Premier pas : la métropole seule, depuis ses équipements publics et leurs horaires.
- **Pourquoi :** les pistes A à E (maquettes du 2026-12-07) étaient jugées ternes ou lourdes ; Hortense voulait plus de légèreté et de douceur, et un en-tête qui accroche quand même l'œil. 78 activités de la métropole sur 79 ont une photo : la vignette donne envie sans alourdir. L'âge ne se prête pas aux lieux.
- **Conséquences :** `DESIGN.md` (section « Refonte DEC-39 »), `docs/parcours.md` (étapes ① et ②), `scripts/lieux.ts` et `public/lieux.json`, `src/App.svelte`, `src/SortieResume.svelte`, `src/LieuResume.svelte`, `src/Carte.svelte`, `src/Onglets.svelte`, `src/lib/pictos.ts`. Remplace DEC-31 sur l'en-tête vert plein et le choix du jour en rangée segmentée.
- **Source :** Hortense, le 2026-12-07 (maquettes A à F, en-tête vert pâle retenu).

---

### DEC-38 · 2026-12-07 · Deux modes : « Lieux » et « Activités »

- **Décision :** la recherche propose un choix entre deux modes. « Activités » montre les sorties datées d'une programmation, comme aujourd'hui ; « Lieux » montre les lieux ouverts sans programmation (parcs, aires de jeux, musées, ludothèques, médiathèques, cafés pour enfants, piscines, châteaux, fermes). Les filtres restent jour (aujourd'hui par défaut), âge et type ; les types changent selon le mode. Le calendrier attend : on garde les 3 jours (DEC-08).
- **Pourquoi :** un parent qui ne trouve pas d'activité veut quand même une idée de sortie ; l'interface doit rester claire sur ce qui est programmé et ce qui est ouvert tous les jours.
- **Conséquences :** sources des lieux dans `docs/spike-donnees.md` (« Les lieux ouverts sans programmation ») ; `docs/parcours.md`, `scripts/sorties.ts`, `src/App.svelte`, la base Supabase et `DESIGN.md` à reprendre quand on construira.
- **Source :** Hortense, le 2026-12-07.

---

### DEC-37 · 2026-12-06 · Le 3e jour s'appelle par son nom

- **Décision :** la troisième pilule de jour affiche le nom du jour (« Mardi ») au lieu de « Après-demain » (liste) et « Ap.-dem. » (carte). Remplace DEC-08 sur ce libellé.
- **Pourquoi :** « Ap.-dem. » n'était pas clair ; le nom du jour se lit d'un coup d'œil.
- **Conséquences :** `src/App.svelte` (les deux bandeaux de jours), `src/textes.ts`, `docs/parcours.md`. Un lecteur d'écran annonce la date complète (« Mardi 8 décembre »).
- **Source :** Hortense, le 2026-12-06.

---

### DEC-36 · 2026-12-06 · Le dépôt GitHub s'appelle `itroh/pousse-dehors`

- **Décision :** Hortense a renommé le dépôt `itroh/kids-planner` en `itroh/pousse-dehors`. Remplace DEC-35 sur le point « le dépôt garde son nom ».
- **Pourquoi :** ne plus voir « kids-planner » nulle part.
- **Conséquences :** GitHub redirige l'ancien nom. Le déploiement (GitHub Actions et ses secrets) suit le dépôt. Hors dépôt : le projet Claude pointe sur le nouveau nom ; aucun fichier du dépôt ne citait son adresse.
- **Source :** Hortense, le 2026-12-06.

---

### DEC-35 · 2026-12-06 · « Pousse dehors » partout, nouvelle adresse, site ouvert · *remplacée en partie par DEC-36 (nom du dépôt)*

- **Décision :** le nom technique devient aussi « pousse-dehors » : `package.json`, projet Cloudflare Pages, clé des favoris, tâches planifiées. Un projet Pages ne se renomme pas : un nouveau projet `pousse-dehors` donne une nouvelle adresse. L'ancien projet `kids-planner` reçoit à chaque passage une page qui redirige tout vers la nouvelle adresse (301), en gardant les liens `#/sortie/<id>`. Cloudflare Access est retiré : le site est ouvert à qui a l'adresse, toujours en noindex. Le dépôt GitHub garde son nom `kids-planner`. Remplace DEC-32 sur le point « nom technique », et DEC-29 sur l'accès réservé.
- **Pourquoi :** Hortense veut ne plus voir « kids-planner » (2026-12-06). Les favoris vivent dans le navigateur, par adresse de site : ceux de l'ancienne adresse sont perdus. Perte acceptée, car un favori tombe de toute façon après sa date et le site ne montre que 3 jours. Le dépôt garde son nom pour ne pas casser les tâches planifiées et l'environnement cloud.
- **Conséquences :** `.github/workflows/site.yml`, `redirection/_redirects`, `src/lib/favoris.ts`, `package.json`, `package-lock.json`, `vite.config.ts`, `README.md`, `AGENTS.md`, `docs/veille.md`, `docs/now.md`. Hors dépôt : tâches planifiées renommées ; l'ancien projet Pages à supprimer plus tard (`docs/now.md`).
- **Source :** demande d'Hortense en session le 2026-12-06.

---

### DEC-34 · 2026-12-06 · Une même séance n'apparaît qu'une fois, même venue de deux sources

- **Décision :** deux sorties sont un doublon si elles ont le même jour et la même heure de début, sont à moins de 200 m l'une de l'autre, et si tous les mots d'un titre se retrouvent dans l'autre (sans les petits mots ni le nom du lieu). On garde la fiche des sources ouvertes, puis la première lue. Deux séances d'une même sortie, la même animation dans deux bibliothèques, ou deux sorties différentes au même lieu et à la même heure restent séparées.
- **Pourquoi :** la règle d'avant (mêmes coordonnées exactes, titre qui commence comme l'autre) laissait passer 3 doublons sur 227 le 2026-12-06 : « Journée (de) Noël au Domaine Delaunay » dans la base régionale, et deux « Contes de Noël » ajoutés par capture alors que la métropole les avait déjà. On préfère laisser passer un doublon rare plutôt que fusionner deux vraies sorties.
- **Conséquences :** `sansDoublons` dans `scripts/sorties.ts`, testé dans `scripts/sorties.test.ts`.
- **Source :** session du 2026-12-06, mesure sur les sorties du 6 au 9 décembre.

---

### DEC-33 · 2026-12-06 · Le logo : « la pousse dehors »

- **Décision :** le symbole de l'appli est une pousse blanche à deux feuilles, qui sort d'un sol en arc, avec un soleil rose à rayons, sur une tuile vert jardin aux coins arrondis. Vert jardin #0F4C3A, rose bonbon #FF8FB8, blanc : aucune couleur ajoutée. En petit (favicon), les rayons et les nervures des feuilles disparaissent. Il devient le favicon et l'icône d'écran d'accueil du téléphone.
- **Pourquoi :** il met en image le nom choisi, « Pousse dehors » (DEC-32) : les enfants qui grandissent, et le « dehors ! » des parents ;, et reste lisible de l'icône à l'onglet. Pistes écartées : épingle, chemin, arche, pouce dessiné, empreinte digitale.
- **Conséquences :** `public/` (favicon.svg, apple-touch-icon.png, logo.svg, logo-symbole.svg), `index.html`, `DESIGN.md` (Logo).
- **Source :** séance logo avec Hortense, planches de pistes v1 à v7.

---

### DEC-32 · 2026-12-06 · Le produit s'appelle « Pousse dehors » · *remplacée en partie par DEC-35 (nom technique)*

- **Décision :** « kids-planner » reste le nom technique ; le nom visible devient « Pousse dehors » : titre de l'onglet, README, en-têtes des docs. Le nom technique ne bouge pas : `package.json`, projet Cloudflare et son URL `kids-planner-3xa.pages.dev`, clé `kids-planner:favoris` (la changer effacerait les favoris), tâches planifiées. L'en-tête de l'appli garde « On fait quoi aujourd'hui ? ».
- **Pourquoi :** le nom va avec le logo « la pousse » : une pousse sort de terre, comme l'enfant qui grandit et qui sort. À l'oral, il fait aussi entendre « pouce ! » (la pause dans le jeu) et le « dehors ! » des parents. Les noms plus imagés ou plus descriptifs proposés avant n'ont pas plu. Projet personnel et non commercial : pas de domaine ni de dépôt de marque pour l'instant.
- **Conséquences :** `index.html` (`<title>`), `README.md`, `AGENTS.md`, `DESIGN.md`, `docs/discovery.md`, `docs/parcours.md`, `docs/now.md`.
- **Source :** choix d'Hortense en session le 2026-12-06.

---

### DEC-31 · 2026-12-06 · Moins de hauteur : en-tête compact, filtres sur une ligne

- **Décision :** l'en-tête vert ne garde que le titre, sur une seule ligne, le picto de connexion et le choix du jour. « Autour de toi / de Nantes » est masqué : le lieu reviendra dans les filtres. Les filtres tiennent sur une ligne : deux boutons « Âge » et « Type », qui résument le choix (« Âge · 3, 6 ans », « Type · 2 ») et déplient chacun leurs pastilles dessous, un seul à la fois ; âges et types ne sont jamais mélangés. Le compteur de sorties devient une ligne discrète. Sur chaque sortie, plus de tuile ni de picto devant le titre (le sens du picto n'était pas clair), et l'horaire et la distance tiennent sur une ligne. Sur la carte dépliée, l'aperçu de la sortie n'a pas de description. La carte repliée passe à 80 px.
- **Pourquoi :** trop de hauteur pour du contenu peu utile (retour du 2026-12-06 sur téléphone).
- **Conséquences :** `src/App.svelte`, `src/SortieResume.svelte`, `src/textes.ts`, `DESIGN.md`, `docs/parcours.md`. Les teintes et pictos des pilules disparaissent aussi de la carte : points vert jardin, la sortie touchée en rose et plus grosse (`src/lib/pilules.ts` supprimé). Complète DEC-30.
- **Source :** retour en session le 2026-12-06.

---

### DEC-30 · 2026-12-05 · Refonte de l'interface : onglets en bas, carte dépliée, feuille blanche

- **Décision :** même charte (vert jardin, rose bonbon, Bricolage et Atkinson), rendue plus vivante. En-tête vert avec « On fait quoi aujourd'hui ? » et un choix du jour segmenté ; une feuille blanche aux coins arrondis remonte dessus. Barre d'onglets flottante en bas : Sorties, Carte, Favoris, et Gérer pour la gérante connectée. La carte est repliée en bandeau dans la liste ; dépliée (`#/carte`), elle prend l'écran et une sortie touchée s'y affiche avec le même résumé et les mêmes actions que dans la liste. Le bouton principal devient « Voir » avec une mappemonde (le nom complet reste lu par les lecteurs d'écran). Chaque pilule a une teinte pâle et un pictogramme, sur la tuile de la sortie et sur son point de carte ; le type reste écrit en étiquette. Le crayon de la gérante ouvre un panneau qui remonte du bas (âges en pastilles, « Masquer », « Fermer »), le même partout. La gestion (envois et sorties masquées) devient un onglet ; la connexion passe par un picto (silhouette) en haut à droite de l'en-tête, visible seulement déconnectée.
- **Pourquoi :** l'interface laissait à désirer (retour du 2026-12-05). La carte dépliée est plus utile que la carte coincée au-dessus de la liste, et la barre du bas se manie d'une main. Pas d'écran fiche (DEC-19 tient toujours).
- **Conséquences :** `src/App.svelte`, `src/Onglets.svelte`, `src/Correction.svelte`, `src/Carte.svelte`, `src/SortieResume.svelte`, `src/lib/pilules.ts`, `src/textes.ts`, `DESIGN.md`, `docs/parcours.md`. Maquette : canevas « Kids Planner — refonte UI » sur claude.ai. Le titre de l'en-tête ne change pas avec le jour choisi.
- **Source :** maquette validée en session le 2026-12-05.

---

### DEC-29 · 2026-12-05 · Le site passe sur Cloudflare Pages, réservé aux personnes invitées · *remplacée en partie par DEC-35 (accès ouvert)*

- **Décision :** le site est publié sur Cloudflare Pages (`kids-planner-3xa.pages.dev`) et protégé par Cloudflare Access : avant toute page, il faut saisir un code reçu par e-mail, et seules les adresses de la liste sont acceptées. GitHub Pages est arrêté.
- **Pourquoi :** GitHub Pages est public pour quiconque a le lien ; la balise `noindex` empêche seulement le référencement. Access protège toutes les pages et tous les fichiers (dont `sorties.json`) sans changer le code de l'appli, et reste gratuit jusqu'à 50 personnes. Netlify demande un abonnement pour un mot de passe ; une connexion Supabase aurait laissé la page et `sorties.json` publics.
- **Conséquences :** `.github/workflows/site.yml` (`wrangler pages deploy`, secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`), `AGENTS.md`, `README.md`. Le workflow crée le projet Pages à son premier passage. Réglages hors dépôt : le jeton, l'application Access et sa liste d'e-mails (ajouter un parent = ajouter son adresse). Limites acceptées : le dépôt reste public, et la base Supabase répond toujours en lecture aux sorties actives avec la clé publique, qui est dans le dépôt. Ce sont des sorties publiques, sans données personnelles. Remplace DEC-21.
- **Source :** demande du 2026-12-05.

---

### DEC-28 · 2026-12-05 · Ajouter des sorties en envoyant des captures, publiées sans validation

- **Décision :** connectée, la gérante envoie une ou plusieurs captures depuis « Ajouter des sorties ». Elles vont dans un stockage Supabase privé ; chaque envoi ajoute une ligne à la table `envois`, dont un webhook lance la tâche planifiée « kids-planner · captures ». La tâche lit les images avec un compte robot (lecture et suppression des captures, rien sur les sorties), vérifie chez l'organisateur, ajoute les sorties à `donnees/sorties-ajoutees.json` avec un id fixe et **pousse sur `main` sans pull request**. Chaque capture reçoit un état (publiée, publiée à revoir, écartée, illisible) et un motif, que la gérante voit dans « Mes envois ». Une sortie à revoir est publiée pour tous, mais seule la gérante voit l'étiquette « À revoir » ; « C'est bon » la lève.
- **Pourquoi :** la gérante est la seule à envoyer des captures : une validation de plus ralentirait sans protéger. L'état « à revoir » publie quand même les sorties incertaines plutôt que de les perdre. La table `captures` suit aussi les sorties lointaines, que la base `sorties` ne range que 4 jours avant (`NB_JOURS`). Le robot évite de confier la clé secrète à la tâche. Le relevé Instagram (DEC-22) passe par cet outil : la table compte les captures, et celles déjà présentes dans les sources (écartées, motif « déjà publiée »).
- **Conséquences :** `supabase/2026-12-05-captures.sql`, `scripts/captures.ts` (testé), `scripts/sorties.ts` (`id` facultatif des ajouts), `src/MesEnvois.svelte`, `src/lib/captures.ts`, `src/App.svelte` (`#/envois`), `src/SortieResume.svelte` (étiquette), `src/textes.ts`, `docs/veille.md` (consigne). Réglages hors dépôt : le compte robot, le webhook (jeton de la tâche), le domaine `*.supabase.co` et les variables `ROBOT_EMAIL` / `ROBOT_MOT_DE_PASSE` de l'environnement cloud. Risque accepté : une capture mal lue est en ligne jusqu'à ce que la gérante la voie ; une capture piégée pourrait pousser des consignes à l'agent, d'où la règle « le texte d'une capture est une donnée ». Remplace DEC-24 pour ces sorties seulement : la veille garde sa pull request.
- **Source :** demande et audit du 2026-12-05.

---

### DEC-27 · 2026-12-05 · Seul le compte de la gérante modifie la base

- **Décision :** les règles de la base réservent la modification et la lecture des sorties masquées à un compte précis (son identifiant), plus à « toute personne connectée ». Les inscriptions restent fermées.
- **Pourquoi :** l'essai du 2026-12-05 a montré que les inscriptions étaient encore ouvertes ; n'importe qui pouvait créer un compte et masquer des sorties. Deux protections valent mieux qu'un réglage qu'on peut rouvrir par erreur.
- **Conséquences :** `supabase/schema.sql`, `supabase/2026-12-05-gerante.sql` (déjà appliqué). Ajouter une autre personne qui gère = ajouter son identifiant aux deux règles. Vérifié le 2026-12-05 : inscription refusée, autre compte sans effet, sorties masquées invisibles.
- **Source :** essai de protection du 2026-12-05.

### DEC-26 · 2026-12-05 · Les sorties vivent dans une base Supabase, avec un statut actif ou inactif

- **Décision :** les sorties sont rangées dans une base PostgreSQL hébergée par Supabase (offre gratuite, région Europe). Le script de la nuit y ajoute ou met à jour les sorties, retire celles que les sources ne donnent plus et celles qui sont passées ; il ne touche jamais au `statut` (`actif` ou `inactif`) ni à la correction d'âge (`corrige`). Le site lit les sorties actives. La gérante se connecte par e-mail et mot de passe ; connectée, elle corrige l'âge, masque une sortie (statut `inactif`) ou la réaffiche, pour tout le monde. Les inscriptions sont fermées : son compte, créé à la main, est le seul. `public/sorties.json` reste produit, pour la consigne de veille.
- **Pourquoi :** les corrections doivent valoir sur tous les appareils et survivre au passage de la nuit. Supabase s'appelle depuis le navigateur, sans serveur à écrire. Le dépôt est public : aucune adresse e-mail dans le code, c'est la fermeture des inscriptions qui réserve l'écriture.
- **Conséquences :** remplace DEC-16 sur le point « sans base » et remplace DEC-25 (stockage local). `supabase/schema.sql` (table, règles d'accès), `src/lib/base.ts`, `src/lib/corrections.ts`, `scripts/sorties.ts` (`rangerDansLaBase`), `src/App.svelte` (connexion, `#/masquees`), `.github/workflows/site.yml` (secret `SUPABASE_SECRET_KEY`). Si Supabase est indisponible, la liste ne se charge pas.
- **Source :** demande du 2026-12-05.

### DEC-24 · 2026-12-04 · Veille des lieux par un agent chaque semaine, validée par une personne

- **Décision :** les lieux qu'aucune source ouverte ne couvre (Théâtre 100 Noms, Stereolux, Muséum, musée Jules Verne, Machines de l'île, ciné-goûters) sont lus chaque lundi par un agent planifié. Il ajoute leurs sorties pour enfants dans `donnees/sorties-ajoutees.json` et ouvre une pull request ; une personne valide. Le script de la nuit fusionne ce fichier avec les deux sources (source « ajout »).
- **Pourquoi :** la mesure du 2026-12-04 (`docs/spike-donnees.md`, section « Veille ») montre que ces lieux ne disent pas l'âge dans les agendas ouverts, ou n'y sont pas. Écrire un lecteur automatique par site serait fragile ; un agent qui lit comme un humain, avec une validation, reste simple et sans serveur (DEC-16). Les fusions passent par une personne pour garder la confiance dans la liste.
- **Conséquences :** `docs/veille.md` (la liste des lieux et la consigne), `donnees/sorties-ajoutees.json`, `scripts/sorties.ts` (`erreurAjout`, `depuisAjout`), `src/textes.ts` (mention des sources). Le même fichier servira à l'ajout à la main.
- **Source :** choix produit.

### DEC-23 · 2026-12-04 · Dans l'agenda métropole, les fêtes pour les familles passent même marquées « enfants : non »

- **Décision :** une sortie de l'agenda métropole marquée « enfants : non » est gardée si son titre annonce une fête pour les familles (enfant, famille, kids, Noël, parade, manège), sauf concert, conférence, concours ou portes ouvertes. Les règles d'âge et de 20 h s'appliquent toujours. Complète la règle « Jeune public » de la Source 1.
- **Pourquoi :** le premier relevé Instagram (DEC-22) a montré 5 sorties sur 18 présentes dans l'agenda mais écartées par ce marquage (Kids Etc, Parade des oiseaux, marchés de Noël). La liste de mots de DEC-17 était trop large ici : « histoire », « parent », « jeu » faisaient entrer des conférences et des groupes de parole.
- **Conséquences :** `scripts/sorties.ts` (`titreAnnonceUneFete`), testé dans `scripts/sorties.test.ts`. Le 2026-12-04, 42 sorties de plus (249 → 291), surtout des marchés de Noël. Quelques cas limites (« Le Noël des commerçants ») : à revoir si la liste paraît moins fiable.
- **Source :** relevé Instagram du 2026-12-04, voir `docs/spike-donnees.md`.

### DEC-22 · 2026-12-04 · Instagram : mesurer le trou avant de le combler

- **Décision :** on ne lit pas Instagram automatiquement. On relève pendant une semaine les sorties vues en story, puis on mesure combien manquent dans nos sources avant de choisir comment les ajouter.
- **Pourquoi :** les sorties y passent surtout en story (24 h), qu'aucune API de Meta ne donne, et le scraping est interdit. Brancher l'agrégat OpenAgenda n'ajoutait que 5 sorties sur 4 jours (voir `docs/spike-donnees.md`) : on ne sait pas encore ce qui manque vraiment.
- **Conséquences :** `docs/now.md`. Les captures vont dans `releve-stories/`, ignoré par git : elles appartiennent à leurs auteurs et le dépôt est public (DEC-21).
- **Source :** choix produit, sur la mesure du 2026-12-04.

### DEC-20 · 2026-12-04 · L'activation, c'est toucher le bouton principal

- **Décision :** le parent est activé quand il touche le bouton principal d'une sortie (« Site de l'organisateur » ou « Voir sur l'agenda »). Remplace « ouvre la fiche », devenu caduc avec DEC-19.
- **Pourquoi :** c'est le geste qui montre qu'il passe à l'action (réserver, vérifier). Un favori ou un partage n'est pas encore une décision.
- **Conséquences :** `docs/discovery.md` (§5 H3, §7), `PRODUCT.md`. La mesure (GoatCounter, DEC-16) devra compter ce clic.
- **Source :** choix produit.

### DEC-19 · 2026-12-04 · Pas d'écran fiche : les actions sont sur la liste

- **Décision :** l'écran fiche disparaît. Sur chaque sortie de la liste : le bouton vers l'organisateur, et trois pictogrammes discrets (Y aller, Partager, Favori). « Ajouter à mon agenda » est retiré pour l'instant. Modifie DEC-11.
- **Pourquoi :** en testant, la fiche apportait peu par rapport à la liste ; un écran de moins, c'est un tap de moins.
- **Conséquences :** `docs/parcours.md` (étapes ③ et ④ fusionnées, Mes favoris), `DESIGN.md`. Un lien partagé ou un favori ouvre la liste sur le bon jour, la sortie encadrée. La métrique d'activation (« ouvre la fiche ») est à redéfinir dans `docs/discovery.md` et `PRODUCT.md`.
- **Source :** test du premier écran.

### DEC-18 · 2026-12-04 · Pas de changement de lieu en V1

- **Décision :** le champ « Ville ou code postal » sort de la V1. Avec la géolocalisation, la liste est triée autour du parent ; sans, autour de Nantes. Modifie DEC-06 ; le géocodage par l'API Adresse sort de DEC-16.
- **Pourquoi :** choix produit, pour alléger la V1.
- **Conséquences :** `docs/parcours.md` (étapes ① et ②, « Ce qui n'est pas dans le parcours »), `AGENTS.md`, « Plus tard » dans `docs/now.md`.
- **Source :** retour sur le premier écran.

### DEC-17 · 2026-12-04 · Hors métropole, le titre doit parler d'enfants

- **Décision :** dans la base régionale, Animations de Noël, Contes et lectures et Spectacle restent gardées entières. Les autres catégories de DEC-14 ne passent que si le titre parle d'enfants (une liste de mots dans `scripts/sorties.ts`). Complète DEC-14.
- **Pourquoi :** le tri par catégorie laissait passer des marchés alimentaires, des domaines viticoles et des ateliers pour adultes, ce qui ruine la confiance dans la liste. Le tri par IA (option B, environ 1 $ puis quelques centimes par nuit) a été écarté pour l'instant : la règle est simple et prévisible.
- **Conséquences :** samedi 5 décembre, 79 sorties régionales au lieu de 138. On rate les sorties dont le titre est neutre. À revoir si la couverture régionale paraît trop maigre.
- **Source :** inspection des données générées par le script.

### DEC-16 · 2026-12-04 · Un site statique, rafraîchi une fois par nuit

- **Décision :** un script TypeScript, lancé par GitHub Actions chaque nuit vers 3 h (heure de Paris), lit les deux sources et produit `sorties.json`. Le site est en Vite + Svelte (TypeScript), avec la carte Leaflet et les fonds OpenStreetMap, et il est hébergé gratuitement (Cloudflare Pages ou Netlify). Le géocodage passe par l'API Adresse de l'État, les favoris sont stockés dans le navigateur, et GoatCounter mesure l'activation. Le rayon « 1 h de voiture » est calculé comme 70 km à vol d'oiseau.
- **Pourquoi :** quelques centaines de sorties, ni compte ni saisie en V1 : il n'y a pas besoin de serveur ni de base. Une mise à jour par nuit suffit.
- **Conséquences :** le statut « complet » peut avoir jusqu'à un jour de retard ; la fiche renvoie toujours vers la source pour vérifier. Le formulaire d'ajout à la main demandera un stockage, qu'on tranchera le moment venu. L'alternative Next.js + base de données est écartée pour la V1. `AGENTS.md`, section Stack.
- **Source :** proposition de l'agent, validée en session.

### DEC-15 · 2026-12-04 · Le filtre de type tient en 5 pilules

- **Décision :** Spectacles · Ateliers et jeux · Histoires · Expos et visites · Fêtes et marchés. Les types rares n'ont pas de pilule.
- **Pourquoi :** les sources ont une vingtaine de types, trop pour un téléphone tenu d'une main.
- **Conséquences :** correspondance dans `docs/spike-donnees.md`, filtre dans `docs/parcours.md` étape ②.
- **Source :** spike données H2.

### DEC-14 · 2026-12-04 · Hors métropole, on trie par catégorie

- **Décision :** de la base régionale, on garde seulement les catégories Animations de Noël, Stages-Atelier-Jeux, Contes et lectures, Marché, Visites et sorties à thèmes, Fêtes populaires et Spectacle.
- **Pourquoi :** la source ne dit ni l'âge ni le public ; la catégorie est le seul indice fiable pour ne pas montrer des sorties pour adultes.
- **Conséquences :** `docs/spike-donnees.md`. Spectacle (garde) et Exposition (écarte) sont à revoir au vu des résultats.
- **Source :** spike données H2.

### DEC-13 · 2026-12-04 · Deux sources pour la V1, et rien après 20 h

- **Décision :** la V1 lit l'agenda de Nantes Métropole et la base régionale des Pays de la Loire (pour le reste du rayon d'1 h). Une sortie qui commence à 20 h ou plus n'est jamais montrée.
- **Pourquoi :** la promesse couvre Nantes et jusqu'à 1 h autour ; la source métropolitaine seule ne la tient pas. Les sorties du soir ne concernent pas des enfants de 3 à 9 ans.
- **Conséquences :** les sorties régionales n'ont ni âge ni description : elles s'affichent « Âge non précisé », et il faut choisir quelles catégories garder. `docs/spike-donnees.md`, `docs/discovery.md` §8, `docs/parcours.md` étape ①.
- **Source :** spike données H2.

### DEC-12 · 2026-12-04 · Pousser sur main seulement pour les sujets non structurants

- **Décision :** l'agent peut pousser sur `main` pour la doc, le texte ou une petite correction. Pour un sujet structurant (stack, modèle de données, parcours, design), il demande avant. Chaque itération est testée par une personne avant d'être considérée comme finie.
- **Pourquoi :** garder la main sur ce qui engage le produit, sans freiner le reste.
- **Conséquences :** `AGENTS.md`, section « Comment tu travailles avec moi ».
- **Source :** entretien de cadrage, `AGENTS.md`.

### DEC-11 · 2026-12-04 · Sur la fiche, l'organisateur est l'action principale

- **Décision :** « Voir sur le site de l'organisateur » est le seul bouton principal de la fiche. Itinéraire, agenda, partage et favori sont des pictogrammes.
- **Pourquoi :** au moment de décider, la vraie question est « reste-t-il de la place ? », et seule la source y répond.
- **Conséquences :** `docs/parcours.md`, étape ④ ; chaque pictogramme a un nom pour les lecteurs d'écran.
- **Source :** challenge du parcours (parent pressé, sur téléphone).

### DEC-10 · 2026-12-04 · Des favoris sans compte, enregistrés sur l'appareil

- **Décision :** on peut garder une sortie en favori et la retirer, sans compte. Un écran « Mes favoris » les regroupe. Modifie DEC-02, qui excluait les favoris.
- **Pourquoi :** le besoin « je garde ça pour plus tard » existe, et le stockage local ne demande pas de compte.
- **Conséquences :** `docs/parcours.md` (étape ④ et écran « Mes favoris »), périmètre dans `docs/discovery.md`. Les favoris ne passent pas d'un appareil à l'autre.
- **Source :** entretien de cadrage, `docs/parcours.md`.

### DEC-09 · 2026-12-04 · La liste montre ce qui est encore possible, et repart à zéro à chaque visite

- **Décision :** les sorties terminées disparaissent ; celles en cours restent, avec leur heure de fin. Les filtres ne sont pas gardés d'une visite à l'autre.
- **Pourquoi :** une sortie finie fait perdre du temps et fait douter de la liste. Mémoriser les filtres n'est pas nécessaire en V1.
- **Conséquences :** `docs/parcours.md`, étape ① et « Ce qui n'est pas dans le parcours ».
- **Source :** interview et challenge du parcours.

### DEC-08 · 2026-12-04 · La V1 couvre les 3 prochains jours · *remplacée en partie par DEC-37 (libellé du 3e jour)*

- **Décision :** des pilules « Aujourd'hui · Demain · Après-demain », sans sélecteur de date. Remplace la formule « le jour et le week-end » de DEC-02.
- **Pourquoi :** la V1 vise la dernière minute ; le besoin porte surtout sur le mercredi et le week-end. Planifier à l'avance, quel que soit le jour, reste la direction à terme.
- **Conséquences :** `docs/parcours.md` étape ②, périmètre dans `docs/discovery.md`, « Plus tard » dans `docs/now.md`.
- **Source :** entretien de cadrage, `docs/parcours.md`.

### DEC-07 · 2026-12-04 · Avec plusieurs enfants, on montre ce qui convient à au moins un

- **Décision :** on coche les âges des enfants. Une sortie apparaît si elle convient à au moins un enfant, avec une courte liste par âge (« 6 ans ✓ · 3 ans ✗ », en icônes, l'âge toujours écrit). Une sortie sans âge connu reste dans la liste avec l'étiquette « Âge non précisé ».
- **Pourquoi :** une fratrie d'âges éloignés ne trouverait presque rien si on exigeait « pour tous ». Cacher l'âge inconnu ferait rater des sorties tout public, comme un marché de Noël.
- **Conséquences :** `docs/parcours.md`, étape ②.
- **Source :** entretien de cadrage, `docs/parcours.md`, et challenge du parcours.

### DEC-06 · 2026-12-04 · Zéro question avant la liste

- **Décision :** on arrive directement sur les sorties du jour autour de soi. Sans géolocalisation, on centre sur Nantes, avec un champ « Ville ou code postal » pour changer.
- **Pourquoi :** le parent est pressé, sur son téléphone ; la promesse est de choisir en 2 minutes.
- **Conséquences :** `docs/parcours.md`, étape ①.
- **Source :** entretien de cadrage, `docs/parcours.md`.

### DEC-05 · 2026-11-30 · Le programme de saison, en vert jardin

- **Décision :** vert jardin (#0F4C3A) et rose bonbon (#FF8FB8) sur blanc ; Bricolage Grotesque pour les titres, Atkinson Hyperlegible pour le texte ; plat et aéré ; la carte en haut, la liste dessous.
- **Pourquoi :** sobre, et l'envie vient du contenu. La palette encre + vermillon a été rejetée, jugée trop proche des couleurs de Claude.
- **Conséquences :** `DESIGN.md`.
- **Source :** entretien de cadrage, `DESIGN.md`, et une maquette.

### DEC-04 · 2026-11-30 · Tutoiement, sobre, les faits d'abord

- **Décision :** tutoiement partout ; phrases courtes ; quand, où, pour quel âge et combien avant tout le reste.
- **Pourquoi :** le parent veut décider vite ; l'envie vient de la sortie, pas du ton.
- **Conséquences :** `PRODUCT.md`, lexique de `docs/parcours.md`.
- **Source :** entretien de cadrage, `PRODUCT.md`.

### DEC-03 · 2026-11-30 · Aucune sortie sponsorisée

- **Décision :** aucune mise en avant payée. L'ordre suit la date, la distance et l'âge.
- **Pourquoi :** le site pub ou sponsorisé fait partie des anti-références ; la confiance dans la liste est le produit.
- **Conséquences :** `PRODUCT.md` (Positioning, Principles), `DESIGN.md` (Don'ts).
- **Source :** entretien de cadrage, `PRODUCT.md`.

### DEC-02 · 2026-11-30 · La V1 vise la dernière minute

- **Décision :** dedans, les sorties à venir avec date, horaires, adresse, distance, carte, filtres par âge et type, prix et réservation. Dehors : l'anticipation et les alertes, les comptes et les favoris, la réservation intégrée, les avis. *Modifiée par DEC-08 (les 3 prochains jours) et DEC-10 (favoris sans compte).*
- **Pourquoi :** le moment fort est « on fait quoi aujourd'hui ? ». Ça laisse de côté, pour l'instant, la douleur « c'est déjà complet ».
- **Conséquences :** `docs/discovery.md` §8.
- **Source :** entretien de cadrage, `docs/discovery.md`.

### DEC-01 · 2026-11-30 · Cible : les parents d'enfants de 3 à 9 ans, à Nantes et jusqu'à 1 h autour

- **Décision :** tout arbitrage se tranche en faveur de ces parents. Hors cible : les parents d'ados de 12 ans et plus, et les organisateurs (pas d'espace pour publier en V1).
- **Pourquoi :** c'est l'âge où ateliers, lectures et visites deviennent possibles, et c'est le vécu à l'origine du projet.
- **Conséquences :** `docs/discovery.md` §2, `PRODUCT.md`.
- **Source :** entretien de cadrage, `docs/discovery.md`.

---

## Archivées (entièrement remplacées)

### DEC-25 · 2026-12-05 · Corriger l'âge ou masquer une sortie, sur l'appareil · *remplacée par DEC-26*

- **Décision :** sur chaque sortie, un pictogramme « Modifier ou signaler » ouvre l'âge minimum et l'âge maximum (modifiables, « non précisé » possible) et un bouton « Ne convient pas : masquer ». Les corrections vivent dans le stockage local, comme les favoris, et s'appliquent aussitôt à la liste, aux filtres et à la carte.
- **Pourquoi :** une seule utilisatrice pour l'instant, qui veut corriger à la volée. Pas de serveur (DEC-16), donc pas d'envoi.
- **Conséquences :** `src/lib/corrections.ts` (testé), `src/SortieResume.svelte`, `src/App.svelte`, `src/textes.ts`. Les corrections ne passent pas d'un appareil à l'autre ; aucun moyen encore de réafficher une sortie masquée. Quand d'autres parents viendront, remonter les corrections dans `donnees/` (piste « Signaler » de `docs/now.md`).
- **Source :** demande du 2026-12-05.

### DEC-21 · 2026-12-04 · Hébergé sur GitHub Pages, pour un usage personnel d'abord · *remplacée par DEC-29*

- **Décision :** le dépôt devient public et le site est publié par GitHub Pages, via une action GitHub qui tourne à chaque push et chaque nuit vers 3 h. Remplace « Cloudflare Pages ou Netlify » de DEC-16.
- **Pourquoi :** dans un premier temps, l'usage est personnel. GitHub Pages est gratuit pour un dépôt public et évite un compte de plus. Pour la même raison, la mesure GoatCounter et un fournisseur de fonds de carte passent à plus tard.
- **Conséquences :** `.github/workflows/site.yml`, `AGENTS.md`, `docs/now.md`. GitHub suspend les actions programmées d'un dépôt public après 60 jours sans activité : un push ou un lancement à la main les relance.
- **Source :** choix produit.

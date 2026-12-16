# Spike données (H2) : les sorties pour enfants autour de Nantes

Ce fichier garde la trace du test H2 de [`docs/discovery.md`](discovery.md) : quelles sources existent, ce qu'elles contiennent, combien de sorties elles donnent. Les conclusions sont dans discovery, le détail ici.

Mesuré le 2026-12-04 (un vendredi), sur le samedi 5, le dimanche 6 et le mercredi 9 décembre 2026.

## Les sources

| Source | Accès | Couverture | Licence | Mise à jour |
|---|---|---|---|---|
| **Agenda des événements de Nantes Métropole** (`244400404_agenda-evenements-nantes-metropole_v3`) | API ouverte, sans clé, sur [data.nantesmetropole.fr](https://data.nantesmetropole.fr) | Nantes et les communes de la métropole | Licence Ouverte | toutes les heures |
| **Fêtes et manifestations en Pays de la Loire** (`234400034_070-002_offre-touristique-fetes_et_manifestations-rpdl`, réseau e-SPRIT) | API ouverte, sans clé, sur [data.paysdelaloire.fr](https://data.paysdelaloire.fr) | toute la région, dont la Loire-Atlantique hors métropole | ODbL (citer la source, partager à l'identique) | quotidienne |
| Agenda des bibliothèques de Nantes | API, même portail que la métropole | 61 entrées | Licence Ouverte | ses animations semblent déjà dans l'agenda métropole `[à vérifier : doublons]` |
| Fêtes et manifestations en Loire-Atlantique (département) | même portail | dernière mise à jour en janvier 2024 | | **abandonnée** : plus à jour |
| Agrégat public OpenAgenda (`evenements-publics-openagenda`) | API ouverte, sans clé, sur [public.opendatasoft.com](https://public.opendatasoft.com) | toute la France, tous les agendas OpenAgenda (communes, quartiers, musées, associations) ; champs `age_min`, `age_max` | Licence Ouverte | quotidienne ; **peu de gain** : 5 sorties nouvelles sur 4 jours (mesure du 2026-12-04, voir plus bas) |
| Comptes Instagram de parents (@plein_centre, @momesnantais) | aucune API ; les sorties y passent surtout en story (24 h) | | | **pas exploitable** automatiquement ; reste une source d'inspiration |
| Agenda de Plein Centre, l'association des commerçants du centre-ville ([pleincentre.net/evenements](https://pleincentre.net/evenements/)) | site WordPress, sans API ni flux ; bloque les scripts | centre-ville de Nantes ; surtout des animations de Noël, une partie pour enfants (contes en librairie, déambulations) | | suivi par la veille du lundi (`docs/veille.md`), ajouté le 2026-12-08 |
| **DATAtourisme, export Bretagne** (`datatourisme-reg-bre.csv`, [data.gouv.fr](https://www.data.gouv.fr/datasets/datatourisme-la-plateforme-nationale-des-donnees-touristiques)) | fichier CSV, sans clé | la Bretagne, par les offices de tourisme ; branché pour la zone Vannes et Auray (DEC-43) | Licence Ouverte | quotidienne |
| Kidiklik Loire-Atlantique ([44.kidiklik.fr](https://44.kidiklik.fr/)), agrégateur privé de sorties pour enfants (Société Kidiklik, Cholet) | site sans API ; une page par sortie ; des mises en avant payées | tout le département, dont Saint-Nazaire et les zoos, fermes et parcs | reproduction interdite sans autorisation (mentions légales) | **repérage seulement** : suivi par la veille du lundi, chaque sortie vérifiée chez son organisateur ; ajouté le 2026-12-08 |

## Source 1 : l'agenda de Nantes Métropole

**Le volume.** Sur les 5 jours mesurés, 464 entrées, dont 104 marquées « Pour enfants -12 ans ». En gardant ce qui convient à au moins un enfant de 3 à 9 ans et qui commence avant 20 h (DEC-13), sorties distinctes :

| Jour | Sorties pour enfants (3-9 ans, avant 20 h) |
|---|---|
| Samedi 5 | 31 |
| Dimanche 6 | 16 |
| Mercredi 9 | 22 |
| Lundi 7, mardi 8 (pour mémoire) | 5 chacun |

Exemples du samedi : animation 4-6 ans au Château des ducs, lecture en musique 5-9 ans à la médiathèque Luce Courville, spectacle « Antoine et les étoiles » 2-8 ans au Théâtre La Cachette, marché de Noël de Mauves, atelier parent-enfant bilingue.

**Les champs, remplis sur les 104 sorties pour enfants :**

| Ce dont le parcours a besoin | Champ | Rempli |
|---|---|---|
| Date, heure de début et de fin | `date`, `heure_debut`, `heure_fin` | 100 % |
| Adresse et position (carte, distance) | `adresse`, `latitude`, `longitude` | 100 % |
| Pour enfants ou non | `accueil_enfant` | 100 % |
| Âge conseillé | `precisions_public` (« Age minimum : 4 et Age maximum : 6 ») | 56 % donnent un âge exploitable ; le reste dit « Jeune public » ou « Tout public » |
| Type d'activité | `types_libelles` | 100 %, 16 types (voir plus bas) |
| Gratuit | `gratuit` | 100 % (49 gratuites, 55 payantes) |
| Précisions sur le prix | `precisions_tarifs_evt` | 74 % |
| Image | `media_url` | 99 % |
| Lien vers la fiche source | `lien_agenda` | 100 % ; `url_site` (site de l'organisateur) 52 % |
| **Complet** | `complet` | 100 % (4 sorties complètes ce samedi) |
| Annulé, reporté | `annule`, `reporte` | 100 % |
| Accès fauteuil, autres handicaps | `h_moteur`, `h_visuel`… | 100 % |
| Réservation nécessaire | aucun champ | à déduire du texte : 44 sur 104 en parlent |

**Les limites :**
- **Le marquage « enfants » n'est pas parfait.** 10 sorties marquées « non » visent pourtant « En famille » ou « Jeune public » (deux marchés de Noël, par exemple). À l'inverse, des concerts à 21 h sont marqués « oui ». Il faudra croiser le champ avec l'âge, l'heure et le public.
- **Il couvre seulement la métropole**, pas la promesse « jusqu'à 1 h de voiture ».

## Source 2 : les manifestations des Pays de la Loire

**Le volume.** 1 723 manifestations à moins de 70 km de Nantes (à vol d'oiseau). Sur les jours mesurés, hors métropole et avant 20 h, toutes manifestations confondues (pour enfants ou non) : 263 le samedi 5, 195 le dimanche 6, 171 le mercredi 9. Les catégories les plus présentes : animations de Noël, ateliers, expositions, marchés, concerts, contes et lectures.

**Les limites, fortes :**
- **Aucune information d'âge ni de public** (le champ « public concerné » est vide partout). Impossible de savoir, sans lire, si c'est pour des enfants.
- **Pas de description** : le nom, la catégorie, l'adresse, les horaires, le tarif, un lien. Rien pour donner envie sur la fiche.
- Les dates sont dans un champ texte à découper (`19/12/2026||19/12/2026||14:00||16:00`).
- Pas de champ « complet ».

Exemples du samedi : atelier sensoriel à Villeneuve-en-Retz, rencontre avec le Père Noël à Guérande, animations de Noël à Ancenis, mais aussi Téléthon, concerts et conférences pour adultes.

**Comment l'utiliser (DEC-13) :** il faut écarter ce qui n'est pas pour des enfants sans information d'âge. On garde les catégories Animations de Noël, Stages-Atelier-Jeux, Contes et lectures, Marché, Visites et sorties à thèmes, Fêtes populaires, Spectacle ; on écarte les autres, dont Concert, Conférence, Théâtre, Exposition et les manifestations sans catégorie (DEC-14). Spectacle et Exposition sont les cas limites, à revoir au vu des résultats. Ce tri ne suffisait pas : il laissait passer des marchés alimentaires, des portes ouvertes de domaines viticoles et des ateliers pour adultes. Depuis DEC-17, seules les catégories Animations de Noël, Contes et lectures et Spectacle sont gardées entières ; pour les autres, le titre doit parler d'enfants (« enfant », « famille », « 3-10 ans », « Père Noël », « conte », « manège »…). Résultat le samedi 5 décembre : 79 sorties régionales au lieu de 138. Un tri par IA reste possible plus tard : environ 1 $ pour un premier tri complet, quelques centimes par nuit ensuite (estimation du 2026-12-04). Toutes ces sorties s'affichent « Âge non précisé ».

## Les réseaux sociaux (Instagram, Facebook)

- **Lecture automatique :** Meta ne donne pas d'accès libre aux publications et événements des comptes des autres. Le scraping est interdit par leurs conditions d'utilisation. L'API Instagram « Business Discovery » permet de lire les publications de comptes professionnels précis, depuis son propre compte professionnel `[à vérifier : conditions et limites actuelles]` ; il faudrait ensuite extraire date, lieu et âge d'un texte libre, ce qui est peu fiable.
- **Piste réaliste :** l'ajout à la main. Quand une sortie repérée sur les réseaux n'est dans aucune source, on la saisit dans un petit formulaire réservé à l'équipe, avec le lien du post comme source.

## Source candidate : l'agrégat OpenAgenda

Mesuré le 2026-12-04 sur les jours du 5 au 8 décembre, à moins de 70 km de Nantes : 355 sorties, dont 116 avec un âge renseigné. En gardant celles dont l'âge vise des enfants de 3 à 9 ans, avec une séance avant 20 h : 26. **Seules 5 ne sont pas déjà dans nos sorties** (6 séances) : un conte musical au Conservatoire, une animation 4-6 ans au Château des ducs, un atelier peinture, deux spectacles tout-petits à Sallertaine et Sion-les-Mines.

**Pourquoi si peu :** l'agenda de la métropole est lui-même un agenda OpenAgenda, et les agendas de quartier, de musées et d'associations y sont déjà repris. Sans âge renseigné, le reste est trop mélangé pour être trié par mots-clés (randonnées entre célibataires, concerts).

**Conclusion :** les sources ouvertes autour de Nantes semblent proches de la saturation. Les sorties vues en story sur Instagram viennent sans doute de lieux et d'associations qui ne publient dans aucun agenda ouvert `[à vérifier : relevé d'une semaine de stories]`.

## Relevé Instagram (DEC-22)

**Post @momesnantais du 2026-12-04, « Que le week-end commence ! » (18 sorties, 4 au 6 décembre).** Chaque sortie cherchée dans nos sorties publiées et dans les données brutes des deux sources :

| Résultat | Nombre | Sorties |
|---|---|---|
| Publiées chez nous | 5 | Noël marsien (Saint-Mars-du-Désert), marché de Noël de la Toupie Magique, braderie Moulin Roty, marché de Noël de Mauves, animations de Noël à Pont-Château |
| **Dans l'agenda métropole, mais écartées par notre filtre** (marquées « enfants : non ») | 5 | Kids Etc (« festival des familles »), Parade des oiseaux, Noël à Nantes Nord, marché de Noël de Carquefou, Magie de Noël à Saint-Aignan |
| Absentes des deux sources | 8 | Noël enchanté (Orvault), Village de Noël (Basse-Goulaine), marchés de Noël de Saint-Julien-de-Concelles, de l'Espace de la Treille et de Châteaubriant, Festivités de Noël (commune non précisée), et deux sorties commerciales : magicien à la galerie Pôle Sud, Matin des héros chez UGC |

**Ce que ça dit :**
- Le premier trou est **notre filtre**, pas les sources : le marquage « enfants » de la métropole rate les fêtes de Noël et les parades (déjà noté plus haut, Source 1).
- Le second trou, ce sont **les fêtes organisées par les communes** (Orvault et Basse-Goulaine sont pourtant dans la métropole) : elles vivent sur les sites des mairies et leurs applis `[à vérifier : Intramuros, PanneauPocket]`.
- Le relevé continue jusqu'au 11 décembre ; un seul post, très orienté Noël, ne suffit pas à conclure.

**Bilan de la semaine du 5 au 11 décembre (captures envoyées depuis l'appli, DEC-28).** 11 captures publiées, soit 12 sorties absentes de nos sources (comptées dans `donnees/sorties-ajoutees.json`, ids `c-…`) : spectacle « Légendaires », déambulation de l'ours polaire, contes de Noël, circuit de Noël aux Olivettes, marché de l'Atelier Dulcie, petit déjeuner de Noël, « Un petit R de Noël », marchés de Noël de Thouaré, de La Chapelle-sur-Erdre et de Clisson, « Sill'on faisait la fête », kermesse de Noël. Moins de 24 captures écartées comme « déjà publiée » (compté par la gérante dans « Mes envois », le 2026-12-16).

**Verdict : le seuil est dépassé.** Plus d'une sortie sur trois vue en story manquait dans nos sources. Le trou est le même qu'au premier relevé : les fêtes et marchés de Noël des communes, et des sorties de commerces et d'associations. Limites : une semaine, en pleine période de Noël, et `[à vérifier : toutes les stories de sorties vues ont-elles été capturées ?]`. La suite (demander aux comptes, ou garder l'ajout par capture) est à trancher : voir [`docs/now.md`](now.md).

## Veille : lieux culturels du centre-ville et de l'île de Nantes

Mesuré le 2026-12-04 sur deux mois (4 décembre au 4 février), dans l'agenda métropole (champ `lieu_quartier`) : 118 lieux, dont 34 avec au moins une sortie marquée pour enfants. Bien couverts : Théâtre La Cachette, Théâtre de Poche Graslin, Château des ducs, le lieu unique, musée Dobrée, Musée d'arts, Jardin des plantes, Angers Nantes Opéra.

**Les trous :**

| Lieu | Dans l'agenda métropole | Dans OpenAgenda | Pourquoi on le rate |
|---|---|---|---|
| Théâtre 100 Noms | 85 entrées, 0 marquée enfants | 10, sans âge | ses spectacles familiaux (« Merlin ») ne disent l'âge ni dans le marquage ni dans la description |
| Stereolux | 12 entrées, 0 marquée enfants | 18, sans âge | même chose pour ses séances jeune public |
| Muséum | absent | 2, sans âge | publie peu en agenda ouvert |
| Musée Jules Verne | absent | 1, sans âge | idem |
| Machines de l'île | un spectacle seulement | | lieu ouvert toute l'année, peu d'« événements » |
| Cinématographe, Katorza (ciné-goûters) | 1 et 6 entrées, 0 enfants | absents | programme sur leur site seulement |

**Lire l'âge dans la description** (« à partir de 6 ans ») : environ 5 sorties de plus sur deux mois à Nantes (ciné-concert au lieu unique, Noël aux Nefs). « Jeune public » et « en famille » dans une description sont trompeurs (« déconseillé au jeune public »).

**Conclusion :** aucune source ouverte ne couvre ces lieux. La veille passe par leur site, à la main ou par un agent, avec un fichier de sorties ajoutées que le script de la nuit fusionne.

## Les lieux ouverts sans programmation (DEC-38)

Mesuré le 2026-12-07 : parcs, aires de jeux, musées, châteaux, bibliothèques, ludothèques, piscines, fermes. Les comptes portent sur la Loire-Atlantique ; le rayon d'1 h touche aussi la Vendée et le Maine-et-Loire, pas encore comptés.

| Source | Ce qu'elle apporte | Volume utile | Limites |
|---|---|---|---|
| Équipements publics de Nantes Métropole (`244400404_equipements-publics-nantes-metropole`), mise à jour chaque jour | nom, adresse, point GPS, site web, fiche nantes.fr, présentation, accès PMR ; les 24 communes | 215 parcs, 20 pataugeoires, 13 musées, 17 châteaux, 33 monuments, 59 bibliothèques et médiathèques, 9 ludothèques, 15 piscines, 2 patinoires, 16 centres équestres, 22 lieux parents-enfants ; 208 « sites de loisirs » à trier | métropole seulement ; pas d'âge |
| Horaires des équipements publics (`244400404_horaires-equipements-publics-nantes-metropole`), mise à jour chaque jour | jour par jour : heure d'ouverture, de fermeture, fermetures exceptionnelles ; se relie au jeu précédent par l'identifiant | 8 068 lignes | à vérifier : tous les lieux ont-ils des horaires ? |
| Parcs et jardins de Nantes (`244400404_parcs-jardins-nantes`) | champs jeux pour enfants, pataugeoire, sanitaires, jardin clos, pique-nique | 135 parcs, ville de Nantes seulement | le champ « jeux pour enfants » est vide pour les 135 ; les autres champs `[à vérifier]` |
| Piscines de Nantes Métropole (`244400404_piscines-nantes-metropole`) | pataugeoire, toboggan, bassin d'apprentissage, bassin de loisir | 15 | |
| Base touristique régionale, même éditeur que la source 2 : Activités (`070-011`), Patrimoine culturel (`070-012`), Patrimoine naturel (`070-013`) | nom, adresse, point GPS, site web, tarifs, gratuit, ouverture à l'année ; tout le rayon d'1 h | Loire-Atlantique : environ 160 aires de jeux, 12 parcs à thèmes, 7 zoos et parcs animaliers, 4 manèges, 55 « ferme » dans le nom (fermes pédagogiques mêlées aux fermes équestres), 102 musées, 91 parcs et jardins, 536 sites et monuments, 86 médiathèques, 29 piscines, 304 sites naturels | pas d'âge ; les aires de jeux n'ont souvent ni site web ni horaires (« Aire de jeux », Bouvron) |
| Châteaux, monuments, musées de Loire-Atlantique (`793866443_…@loireatlantique`) | | 99 | dernière mise à jour le 2018-05-29 : à écarter ; même éditeur que la base régionale (Loire-Atlantique Développement) `[à vérifier : repris dans la base régionale]` |
| OpenStreetMap (`leisure=playground`) | point GPS | 1 443 aires de jeux à moins de 60 km | souvent sans nom ni lien |

**Aucune source pour :** les cafés pour enfants (deux résultats sans rapport dans les restaurants de la base régionale) et les lieux de jeux couverts privés. Ils passeraient par la veille ou l'ajout à la main.

**Pas encore regardé :** la Base permanente des équipements de l'Insee, la liste des Musées de France, DATAtourisme.

**Aucune source ne donne l'âge d'un lieu.** Le mode Lieux n'a donc pas de filtre d'âge (DEC-39).

**Ce que le site en garde (DEC-39, `scripts/lieux.ts`) :** 314 lieux de la métropole le 2026-12-07 : 216 parcs, 68 bibliothèques, médiathèques et ludothèques, 17 piscines et patinoires, 13 musées. Écartés : les 17 « châteaux » (des demeures privées pour la plupart ; le Château des ducs est rangé dans les musées) et les 20 pataugeoires (l'été seulement). Horaires connus : 124 parcs sur 216, 38 bibliothèques sur 68, 14 piscines sur 17, mais 2 musées sur 13 seulement. 83 parcs n'ont aucun lien (ni site, ni fiche nantes.fr) : leur fiche ne s'ouvre pas.

## Vannes et Auray (mesures du 2026-12-10 et du 2026-12-12)

Demande : élargir aux sorties à 45 min de voiture de Vannes et d'Auray (environ 50 km à vol d'oiseau, sur la règle de DEC-16). Vannes est à 103 km de Nantes, Auray à 118 km : hors du rayon actuel. Les deux villes sont à 17 km l'une de l'autre.

| Source | Ce qu'elle donne autour de Vannes et Auray |
|---|---|
| Agenda de Nantes Métropole | rien : métropole seulement |
| Fêtes et manifestations en Pays de la Loire | rien dans le Morbihan (la base ne couvre que la région Pays de la Loire). Seuls 108 entrées de la presqu'île guérandaise (Le Croisic, Mesquer, La Turballe, Piriac, Batz) tombent à moins de 50 km de Vannes ou d'Auray et à plus de 70 km de Nantes, toutes catégories confondues ; par la route, elles sont plutôt à 1 h de Vannes |
| Agrégat public OpenAgenda | 45 entrées du 10 au 14 décembre à moins de 55 km d'Auray, aucune pour enfants (randonnées entre célibataires, France Travail, transitions, office de tourisme de La Baule) ; 3 avec un âge, toutes 10 ans et plus |
| Bretagne – Fêtes et manifestations (Région Bretagne, [data.bretagne.bzh](https://data.bretagne.bzh/explore/dataset/bretagne-fetes-et-manifestations/), Licence Ouverte) | l'équivalent breton de la source 2, mais **figé depuis le 2021-11-22** (3 050 entrées, dernières dates en 2022) : inutilisable |
| DATAtourisme (base nationale des offices de tourisme, [export quotidien sur data.gouv.fr](https://www.data.gouv.fr/datasets/datatourisme-la-plateforme-nationale-des-donnees-touristiques), Licence Ouverte, **sans clé**) | voir ci-dessous : la meilleure source pour Auray et la côte, presque rien pour Vannes |

**DATAtourisme, mesuré le 2026-12-12** sur l'export CSV « fêtes et manifestations » (`datatourisme-fma.csv`, toute la France, 110 000 entrées) et l'export Bretagne (`datatourisme-reg-bre.csv`, lieux et sorties), à moins de 50 km de Vannes ou d'Auray, hors Loire-Atlantique (déjà couverte par la source 2) :
- **Sorties :** 161 du 12 au 15 décembre, dont 21 pour enfants (catégorie « ChildrensEvent » ou titre) ; 431 sur deux mois, dont 85 pour enfants. Exemples : calèche du Père Noël et maison du Père Noël à Auray, contes de Noël à Sainte-Anne-d'Auray et Plouharnel, « Jouons avec les livres » à Crach, trains du Père Noël à Camors. Les données viennent de Morbihan Tourisme (ADT 56) et des offices de la Baie de Quiberon (Auray, Carnac), de Quimperlé, de Pontivy et de Brocéliande.
- **Le trou : Vannes.** 3 sorties seulement à Vannes, 0 à Saint-Avé ou Theix : l'office de tourisme du Golfe du Morbihan ne publie pas dans DATAtourisme.
- **Les limites de l'export CSV :** des dates sans heures, ni âge, ni description pour le Morbihan ; 54 sorties pour enfants sur 85 ont un lien. L'API DATAtourisme (clé gratuite) donne des fiches plus riches `[à vérifier : heures, public]`.
- **Lieux (export Bretagne) :** 1 315 lieux dans la zone, dont parcs animaliers (Branféré, Tropical Parc), parcs de loisirs (Ludana Parc, Parc du P'tit Délire), fermes pédagogiques (Marianimaux), musées (Préhistoire de Carnac, écomusée de Saint-Dégan), 12 piscines, médiathèques. Pas d'horaires d'ouverture dans le CSV.

**Office de tourisme Golfe du Morbihan Vannes Tourisme** ([golfedumorbihan.bzh](https://www.golfedumorbihan.bzh/explorer-vannes/activites-vannes/agenda/)) : 158 sorties à venir le 2026-12-12, listées dans un plan du site (`kg-agenda-smart-cpt-sitemap.xml`) ; chaque page porte une fiche structurée schema.org « Event » (nom, dates, adresse, image). Une dizaine visent les enfants (atelier 7-10 ans à Ostréapolis, Père Noël à Arzon, balades contées). Pas de licence affichée `[à vérifier : conditions de réutilisation, ou demander un flux à l'office]`.

**Agenda de la mairie de Vannes** ([mairie-vannes.fr/agenda](https://www.mairie-vannes.fr/agenda)) : environ 90 entrées, sans API ; son filtre « Enfants » ne renvoie rien le 2026-12-12. Peu utile.

**Repérage seulement :** Kidiklik [Finistère-Morbihan](https://finistere-morbihan.kidiklik.fr/) (mêmes règles que Kidiklik 44), le festival jeune public Prom'nons-nous des Scènes du Golfe (fin janvier à février).

**Lieux autour de Vannes et d'Auray (mesure du 2026-12-13, DEC-46).** Vannes et son agglomération ne publient aucun jeu d'équipements (une seule donnée sur data.gouv.fr : les stationnements vélo). Quatre sources nationales, sans clé, croisées par `scripts/lieux-vannes.ts` :

| Source | Ce qu'elle donne dans la zone | Limites |
|---|---|---|
| DATAtourisme Bretagne (déjà lu pour les sorties) | 29 musées et 5 centres d'interprétation (Préhistoire de Carnac, Insectarium de Lizio, Village de l'An Mil), 7 parcs et jardins, 1 médiathèque ; presque tous avec un site | rien pour Vannes même ; pas d'horaires ; les piscines y sont mêlées aux spas d'hôtels (écartées) |
| Basilic, base des lieux et équipements culturels du ministère de la Culture ([data.gouv.fr](https://www.data.gouv.fr/datasets/base-des-lieux-et-equipements-culturels-basilic), Licence Ouverte, mise à jour annuelle, CSV de 49 Mo séparé par des points-virgules) | 212 bibliothèques et médiathèques (dont Beaupré, Ménimur, Kercado, Palais des Arts à Vannes), 11 musées de France (dont les deux de Vannes) | ni site, ni horaires ; quelques entrées sont des sièges de réseau (« 56 - Vannes »), écartées si le nom ne dit pas bibliothèque ou médiathèque ; noms parfois bruts (« Mediatheque Municipale Service Culturel ») |
| Data ES, équipements sportifs du ministère des Sports ([equipements.sports.gouv.fr](https://equipements.sports.gouv.fr/explore/dataset/data-es/), Licence Ouverte, mis à jour en continu) | 26 piscines publiques ouvertes à l'année (Vanocéa et Kercado à Vannes, Alré'O à Auray, Aquagolfe) et la patinoire de Vannes | 34 bassins privés (campings, thalassos) écartés : on ne garde que ceux des communes et des intercommunalités ; les piscines d'été aussi ; peu de liens |
| OpenStreetMap (Overpass, ODbL) | 135 parcs et 83 aires de jeux qui portent un nom (Kérizac, Jardin des remparts, Limur, Parc Treulen à Auray), et 586 aires de jeux sans nom (affichées « Aire de jeux ») | presque jamais de commune (retrouvée par les contours des communes, [geo.api.gouv.fr](https://geo.api.gouv.fr)), de site ou d'horaires. Les serveurs publics d'Overpass refusent ou saturent depuis GitHub Actions (overpass-api.de : connexion coupée ; private.coffee : HTTP 429 ; mail.ru : HTTP 504 sur une grosse requête) : on garde un instantané dans `donnees/osm-vannes.json`, rafraîchi à la main (`npm run osm`, quatre petites requêtes) |

Un même lieu vu par deux sources (même type, à moins de 300 m, un mot du nom en commun) n'est gardé qu'une fois. Premier passage sur les fichiers du jour : **526 lieux** (252 parcs et aires de jeux, 210 bibliothèques, 38 musées, 26 piscines et patinoires), dont 46 avec un lien, **aucun avec des horaires**.

**Parcs animaliers et parcs de loisirs** de DATAtourisme (Branféré, Tropical Parc, Les Terres de Nataé, Cité des Moussaillons, Base de loisirs de Coëtdan) : rangés dans « Musées et châteaux » (choix de la gérante, 2026-12-13).

**Conclusion :** DATAtourisme, déjà publié chaque jour sans clé, couvre Auray, la baie de Quiberon et l'arrière-pays ; Vannes passe par l'agenda de son office de tourisme (lecture des fiches ou flux demandé) et par la veille.

**Le Morbihan entier ?** (mesure du 2026-12-12) Le cercle de 50 km autour de Vannes et d'Auray couvre déjà presque tout le département : Lorient à 46 km de Vannes, Pontivy à 48, Ploërmel à 41, Belle-Île à 46. Sur deux mois, DATAtourisme donne 79 sorties pour enfants dans le Morbihan ; seules 9 sont hors du cercle (Le Faouët, La Gacilly, Mauron, Cléguérec), à plus d'1 h de Vannes. À l'inverse, le cercle prend Quimperlé et Clohars-Carnoët (Finistère) et le pays de Redon. Le Morbihan n'ouvre pas de nouvelle source ouverte : OpenAgenda n'y a que 74 entrées sur deux mois, aucune pour enfants ; Lorient Agglomération publie 122 jeux de données sur data.gouv.fr, aucun agenda. **Le vrai trou, c'est Lorient** : 1 seule sortie en deux mois dans DATAtourisme, l'office Lorient Bretagne Sud n'y publie pas. Piste : son agenda ([lorientbretagnesudtourisme.fr](https://www.lorientbretagnesudtourisme.fr/fr/agenda/date-a-date)) en veille. Écartée par la gérante le 2026-12-13.

**Premier passage du script (export du 2026-12-12) :** 64 sorties pour enfants du 12 au 15 décembre, dont 23 le samedi : marchés de Noël (Belz, Caro, Pluneret), la calèche et la maison du Père Noël à Auray, Branféré, les trains du Père Noël à Camors et Pontivy, contes à Plouharnel.

## Les types d'activité (pour le filtre de l'étape ②)

Ceux de l'agenda métropole, tels qu'ils sortent sur les sorties pour enfants, du plus au moins fréquent : Exposition · Stage, atelier, activité à partager · Contes, lecture, poésie · Concert, musique · Théâtre, humour · Fête, festival · Visite, balade · Projection · Rencontre, forum · Marché, vide-grenier, brocante · Danse, performance, bal · Événement sportif · Défilé, parade · Conférence, débat · Jeux, jeux vidéo · Cirque, magie, marionnettes.

Regroupés en 5 pilules (DEC-15). Les types sans pilule (rencontres, sport, conférences) ne s'affichent que si aucun type n'est choisi.

| Pilule | Types de l'agenda métropole | Catégories de la base régionale |
|---|---|---|
| Spectacles | Théâtre, humour · Cirque, magie, marionnettes · Danse, performance, bal · Concert, musique · Projection | Spectacle |
| Ateliers et jeux | Stage, atelier, activité à partager · Jeux, jeux vidéo | Stages-Atelier-Jeux |
| Histoires | Contes, lecture, poésie | Contes et lectures |
| Expos et visites | Exposition · Visite, balade | Visites et sorties à thèmes |
| Fêtes et marchés | Fête, festival · Défilé, parade · Marchés, vide-grenier, brocante | Animations de Noël · Marché · Fêtes populaires |

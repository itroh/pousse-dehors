# Pousse dehors : les sorties pour enfants autour de Nantes, Vannes et Auray

**Le site : [pousse-dehors.pages.dev](https://pousse-dehors.pages.dev/)**, ouvert sans connexion et non référencé.

Un mercredi, un samedi ou un jour de vacances, un parent se demande « on fait quoi aujourd'hui ? ». Pousse dehors montre sur une liste et une carte les sorties pour les enfants de 3 à 9 ans, aujourd'hui, demain et après-demain, à Nantes et jusqu'à une heure de route, et autour de Vannes et d'Auray : lectures en médiathèque, ateliers au musée, spectacles, marchés de Noël. Il montre aussi les lieux où aller sans programme : parcs, aires de jeux, musées, piscines.

C'est un projet personnel. Je l'ai mené de bout en bout comme un produit : discovery, test des données, décisions, mise en ligne. Le code est écrit par Claude Code.

## Le problème

Les sorties pour enfants existent, mais elles sont éparpillées entre les sites des lieux, l'agenda de la métropole, Instagram et les groupes de parents. On les découvre souvent après coup, ou quand c'est déjà complet. C'est mon vécu de parent, et c'est l'hypothèse que je dois maintenant vérifier auprès d'autres parents.

Le job à accomplir : *« Quand un mercredi ou un week-end arrive sans programme, je veux voir d'un coup d'œil les sorties adaptées à l'âge de mes enfants près de chez moi, pour en choisir une en 2 minutes. »*

## Ce que fait la V1

- deux zones, Nantes et Vannes-Auray, choisies selon la position du parent ;
- deux modes : « Activités », les sorties des 3 prochains jours, et « Lieux », les lieux ouverts sans programmation, avec leurs horaires quand ils sont connus ;
- une liste et une carte, triées par distance ;
- des filtres par jour, âge (3 à 9 ans) et type, regroupés en 5 catégories pour les sorties : Spectacles, Ateliers et jeux, Histoires, Expos et visites, Fêtes et marchés ;
- gratuit ou payant, complet ou non, lien vers l'organisateur ;
- des favoris et des âges gardés sur le téléphone, sans compte ;
- un espace de gestion pour moi : corriger un âge, masquer une sortie, renseigner les horaires d'un lieu, ajouter des sorties en envoyant une capture.

Volontairement hors de la V1 : planifier plus loin que 3 jours, les alertes, les comptes, la réservation intégrée.

## La démarche produit

**Tester la donnée avant de coder.** Trois hypothèses structurent le projet ([discovery](docs/discovery.md)) :

| | Hypothèse | Où j'en suis |
|---|---|---|
| H1 | Les parents nantais vivent ce problème assez fort pour changer d'habitude | à tester : 5 entretiens avec des parents |
| H2 | Les sorties pour enfants existent dans des sources exploitables | **validée** par un spike d'une journée |
| H3 | Avec les filtres, on choisit une sortie en 2 minutes | à tester avec 3 parents |

**Le spike données** ([détail](docs/spike-donnees.md)) a comparé cinq sources. L'agenda ouvert de Nantes Métropole donne 16 à 31 sorties pour enfants par mercredi ou jour de week-end, avec horaires, adresse, prix et même « complet ». Mais l'âge n'est précisé qu'une fois sur deux. Hors métropole, la base régionale a du volume, mais ni âge ni public. Instagram n'est pas exploitable automatiquement.

**Quelques décisions** (47 au total, [journal](docs/decisions.md)) :

- **Hors métropole, le titre doit parler d'enfants** (DEC-17). Le tri par catégorie laissait passer des marchés alimentaires et des domaines viticoles, ce qui ruine la confiance dans la liste. J'ai préféré une règle simple à un tri par IA. La couverture régionale baisse (79 sorties au lieu de 138 un samedi), mais la liste reste fiable.
- **Pas d'écran fiche** (DEC-19). En testant, la fiche n'apportait presque rien par rapport à la liste. Les actions (y aller, partager, favori) sont sur la liste : un écran et un tap de moins.
- **Un site statique, rafraîchi chaque nuit** (DEC-16). Quelques centaines de sorties, ni compte ni saisie : pas besoin de serveur. Les sorties ont ensuite rejoint une base Supabase pour que je puisse les corriger depuis l'appli (DEC-26).
- **La métrique d'activation** (DEC-20) : le parent ouvre le site de l'organisateur. C'est le geste qui montre qu'il passe à l'action. Elle est mesurée avec GoatCounter, sans cookie.
- **Une deuxième zone par des sources nationales** (DEC-43, DEC-46) : pour Vannes et Auray, l'export breton de DATAtourisme et quatre bases nationales de lieux, plus une veille de l'office de tourisme pour Vannes, absente de DATAtourisme.

## Comment je travaille avec l'agent

Je tiens le produit : le problème, la cible, les priorités, les arbitrages, et je teste chaque itération. Claude Code écrit le code et met à jour la documentation à chaque session. La règle (DEC-12) : l'agent peut pousser seul une correction ou du texte, mais il me demande avant tout sujet structurant (stack, modèle de données, parcours, design).

Deux agents planifiés complètent les sources : l'un lit chaque lundi les programmes des lieux qu'aucune source ouverte ne couvre et propose les sorties en pull request (DEC-24), l'autre lit les captures que j'envoie depuis l'appli, vérifie chaque sortie chez l'organisateur et la publie (DEC-28).

## Prochaines étapes

- les 5 entretiens avec des parents (H1) ;
- le test du prototype avec 3 parents (H3) ;
- juger après 3 semaines la veille des lieux et l'ajout par capture.

Le backlog complet est dans [`docs/now.md`](docs/now.md).

## Données et technique

Sources des sorties : [agenda des événements de Nantes Métropole](https://data.nantesmetropole.fr) (Licence Ouverte), [fêtes et manifestations en Pays de la Loire](https://data.paysdelaloire.fr) (ODbL) et [DATAtourisme, export Bretagne](https://www.data.gouv.fr/datasets/datatourisme-la-plateforme-nationale-des-donnees-touristiques) (Licence Ouverte).

Sources des lieux : équipements publics de Nantes Métropole et leurs horaires (Licence Ouverte) ; autour de Vannes et d'Auray, DATAtourisme, [Basilic](https://www.data.gouv.fr/datasets/base-des-lieux-et-equipements-culturels-basilic) du ministère de la Culture et [Data ES](https://equipements.sports.gouv.fr/explore/dataset/data-es/) du ministère des Sports (Licence Ouverte), et [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL). Fonds de carte © contributeurs OpenStreetMap.

Vite, Svelte et TypeScript, carte Leaflet. Deux scripts lancés chaque nuit par GitHub Actions lisent les sources, l'un pour les sorties, l'autre pour les lieux, et les rangent dans une base Supabase, puis le site est publié sur Cloudflare Pages.

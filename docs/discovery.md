# Discovery : Pousse dehors

## 1. Le problème

### Le déclencheur

Un parent de jeunes enfants vit à Nantes. Un mercredi, un week-end ou un jour de vacances, il cherche une sortie près de chez lui : une lecture d'histoires à la médiathèque, un marché de Noël, une visite de ferme, une exposition, un atelier au musée. Souvent, il découvre l'événement quand toutes les places sont déjà réservées. Sinon, il l'apprend après coup, sur les réseaux sociaux ou en discutant avec d'autres parents.

### Les douleurs

- « Je ne sais pas ce qui est organisé près de chez moi. »
- « Je l'apprends après coup, sur les réseaux ou par d'autres parents. »
- « Quand je le vois, c'est déjà complet. »

### Pourquoi maintenant

- **Le besoin :** dès 3 ans, les enfants profitent enfin des ateliers, des lectures et des visites. Les occasions de sortie se multiplient.
- **La faisabilité :** l'IA permet à une seule personne d'agréger et de structurer des agendas dispersés.

## 2. Pour qui

- **Cœur de cible :** les parents d'enfants de 3 à 9 ans à Nantes et alentours (jusqu'à 1 h de voiture), et autour de Vannes et Auray (45 min, DEC-43), qui, le jour même, se demandent « on fait quoi aujourd'hui ? ». Tout arbitrage se tranche en leur faveur.
- **Hors cible :** les parents d'ados de 12 ans et plus, qui ont d'autres envies et plus d'autonomie ; les organisateurs, qui n'auront pas d'espace pour publier en V1.
- **Le job à accomplir :** « Quand un mercredi, un week-end ou un jour de vacances arrive sans programme, je veux voir d'un coup d'œil les sorties adaptées à l'âge de mes enfants près de chez moi, pour en choisir une en 2 minutes. »

## 3. Ce qu'ils font aujourd'hui

| Alternative | Ce qu'elle fait bien | Où elle lâche l'utilisateur |
|---|---|---|
| Sites des lieux (médiathèques, musées, mairie) https://metropole.nantes.fr/que-faire-a-nantes/agenda | une info fiable, à la source | il faut en ouvrir dix |
| Réseaux sociaux, groupes de parents, sur instagram @plein_centre, @momesnantais | on découvre des choses | souvent après coup, au hasard du fil |
| Agendas et magazines de sorties `[à vérifier : lesquels]` | plusieurs lieux réunis | `[à vérifier : filtre d'âge, distance]` |
| Rien de systématique | zéro effort | on rate tout |

**Le vrai concurrent :** l'éparpillement des sources, plus le hasard.

## 4. Ce qu'on sait déjà

| Date | Source | Ce qu'on a appris |
|---|---|---|
| 2026-12-04 | spike données H2 ([détail](spike-donnees.md)) | l'agenda ouvert de Nantes Métropole donne 16 à 31 sorties pour enfants par mercredi ou jour de week-end, avec horaires, adresse, gratuit, image et même « complet » ; l'âge précis manque une fois sur deux. Hors métropole, la source régionale a du volume mais ni âge ni description |
| 2026-11-30 | vécu personnel | des sorties ratées, parce que c'était déjà complet ou appris après coup |
| `[à vérifier]` | posts en ligne de parents qui demandent « quoi faire ce week-end ? » | `[à vérifier : plateforme, fréquence]` |

## 5. Les hypothèses à tester

| # | Hypothèse | Risque | Test le plus rapide | Réussi si… |
|---|---|---|---|---|
| H1 | Les parents nantais d'enfants de 3 à 9 ans vivent ce problème assez fort pour changer d'habitude | valeur | 5 entretiens avec des parents de l'école ou de la crèche | 4 sur 5 décrivent une sortie ratée sans qu'on le leur souffle |
| H2 | Les événements pour enfants autour de Nantes existent dans des sources exploitables (open data, agendas publics, flux) avec date, horaires, adresse et, au moins en partie, l'âge | faisabilité | spike d'une journée : recenser les sources, mesurer leur couverture et leurs champs | **Validée le 2026-12-04 pour l'existence** ([spike](spike-donnees.md)). Il n'y a pas de seuil de volume : le but est l'exhaustivité. On la mesure par la couverture, la part des sorties pour enfants repérées ailleurs (réseaux, groupes de parents) qu'on a déjà `[à compléter : méthode et fréquence]` |
| H3 | Avec les filtres par âge, type et distance, on choisit une sortie en 2 minutes | usage | prototype testé par 3 parents | ils ouvrent le site d'une sortie en moins de 2 minutes |

**Teste ta donnée avant de coder :** H2 en premier.

## 6. La promesse

Faire passer un parent de « on fait quoi ? » à « je vois toutes les possibilités et j'en choisis une », en 2 minutes.

## 7. La métrique d'activation

- **Activation :** le parent ouvre le site d'une sortie (« Site de l'organisateur » ou « Voir sur l'agenda »), DEC-20. Jusqu'au 2026-12-08, c'était le bouton « Voir » ; depuis, toute la fiche (DEC-42) : la cible est plus grande, le taux d'avant ne se compare pas tel quel.
- **Comment on la mesure :** GoatCounter (`pousse-dehors.goatcounter.com`), événement `activation` ; taux = clics `activation` / visites. Chaque écran compte comme une page (`/#/carte`, `/#/favoris`, `/#/sortie/<id>`…). Les autres événements, comptés par `index.html` sur les éléments marqués `data-mesure` (un filtre ou un favori qu'on retire ne compte pas) :
  - `y-aller`, `partage`, `favori` (sortie) ; `voir-lieu`, `y-aller-lieu` (lieu) ;
  - `filtre-jour-1` à `3`, `filtre-age-<âge>`, `filtre-type-<pilule>`, `filtre-lieu-<type>`, `mode-activites`, `mode-lieux` ; `ouvrir-filtres` (le bouton « Filtres » déplié, DEC-44) ;
  - `zone-nantes`, `zone-vannes` : une fois par visite, la zone affichée une fois la position connue, refusée ou sans réponse après 10 s ; `filtre-zone-nantes`, `filtre-zone-vannes` : le parent change de zone à la main (DEC-44) ;
  - `carte-recentrer`, `vide-voir-demain`, `vide-tout-voir` (liste vide) ;
  - `localisation-acceptee`, `localisation-refusee` (réponse à la demande de position).
- **Par zone :** les événements `zone-*` ci-dessus. GoatCounter ne donne pas la ville du visiteur, seulement le pays et la région (dans « Locations », un clic sur France) : Pays de la Loire et Bretagne recoupent Nantes et Vannes `[à vérifier : la région s'affiche dans le tableau de bord]`.
- **Par canal :** `[à compléter]`
- **On conclut à partir de :** `[à compléter]`

## 8. Le périmètre de la V1

- **Dedans :** les sorties des 3 prochains jours, aujourd'hui, demain et après-demain (date, horaires, adresse) ; des filtres par âge et par type d'activité ; la distance et une carte ; gratuit ou payant, et réservation nécessaire ou non ; des favoris sans compte, enregistrés sur l'appareil. Le besoin porte surtout sur le mercredi et le week-end. Sources : l'agenda de Nantes Métropole et la base régionale des Pays de la Loire pour le reste du rayon d'1 h ; aucune sortie qui commence à 20 h ou plus.
- **Dehors, pour l'instant :** l'anticipation (planifier à n'importe quelle date) et les alertes, parce que la V1 vise la dernière minute. Planifier à l'avance, quel que soit le jour, reste la direction à terme ; les comptes (et donc des favoris synchronisés entre appareils) ; la réservation intégrée, puisqu'on renvoie vers l'organisateur ; les avis et les notes.

## 9. Questions ouvertes

- Faut-il une saisie manuelle, pour les sorties repérées sur les réseaux sociaux ?
- En visant la dernière minute, on laisse de côté la douleur « c'est déjà complet ». Quand revient-on à l'anticipation ?

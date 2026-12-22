# Maintenant, ensuite, plus tard

Dernière revue : 2026-12-16

## Maintenant

- **Revue de code du 2026-12-22 :** lot 1 (données et sécurité, DEC-48) fait. À faire par la gérante : coller `supabase/2026-12-22-droits.sql` dans Supabase > SQL Editor ; vérifier dans Supabase que l'inscription et les connexions anonymes sont fermées, et que le compte de la gérante a la double authentification. Ensuite, un lot à la fois : 2) bugs des écrans (âges effacés en ouvrant un favori, « Enregistré. » avant la réponse, deux corrections rapides, double masquage sur la carte, jours aux changements d'heure, lien vers une autre zone, « Réessayer ») ; 3) vitesse (30 résultats puis « Voir plus », vignettes réduites, repères légers, police, cache, carte et lieux chargés à la demande) ; 4) design (prix « Payant » ou « Prix non précisé », double contour de focus rose et vert, cœur visible, annonces aux lecteurs d'écran, textes dans `textes.ts`). Les choix de la gérante sur ces lots sont notés dans la conversation du 2026-12-22 : à reporter en DEC quand le lot est fait.

- **Entretiens parents (H1) :** trouver 5 parents d'enfants de 3 à 9 ans (école, crèche), puis vérifier que le problème est partagé au-delà du vécu personnel. Fait quand : 5 entretiens notés dans [`docs/discovery.md`](discovery.md) §4, et le verdict sur H1 (4 sur 5 décrivent une sortie ratée sans qu'on le leur souffle).

- **Lieux et Activités (DEC-38, DEC-39) :** premier pas codé le 2026-12-07 (style « Douceur », jour dans les filtres, lieux de la métropole), validé et publié le 2026-12-08, avec les lieux dans la base, l'onglet « Horaires » pour les renseigner et les repères regroupés (DEC-40). Ensuite : le reste du rayon d'1 h par la base touristique régionale (aires de jeux, fermes, zoos, parcs à thèmes : les types « Fermes et animaux » et « Autres ») ; les horaires de saison et les fermetures exceptionnelles dans la saisie ; vérifier les conditions de réutilisation des photos des sources.


## Ensuite

- **Vannes et Auray (DEC-43) :** DATAtourisme branché et veille de l'office de tourisme du Golfe du Morbihan ajoutée le 2026-12-12, en ligne le 2026-12-13 (22 sorties DATAtourisme le premier jour). Zone et filtres (DEC-44, DEC-45) en ligne depuis le 2026-12-13 ; à suivre dans GoatCounter : `zone-nantes` / `zone-vannes`, et si `ouvrir-filtres` et `filtre-age-*` baissent. Lieux autour de Vannes (DEC-46) en ligne le 2026-12-13, aucun horaire : la gérante renseigne les plus fréquentés dans « Horaires ». Rafraîchir l'instantané OpenStreetMap (`npm run osm`) tous les quelques mois.
- **Veille des lieux (DEC-24) :** fichier `donnees/sorties-ajoutees.json` et consigne [`docs/veille.md`](veille.md) faits le 2026-12-04 ; l'agent tourne chaque lundi à 7 h (tâche planifiée « Pousse dehors · veille des lieux »). Premier passage le 2026-12-04 : 8 sorties, fusionnées. Restent illisibles depuis le cloud : Stereolux, Muséum, musée Jules Verne (certificat) ; programme Katorza à trouver. À juger après 3 semaines : combien de sorties ajoutées, combien de pull requests refusées.
- **Ajout de sorties par capture (DEC-28) :** code fait le 2026-12-05, mise en place côté Supabase et cloud faite. Une capture d'une sortie déjà dans l'agenda de la métropole n'est pas affichée deux fois (DEC-34). À juger après 3 semaines : nombre de captures, part publiée sans revue, part illisible (au-delà d'une sur trois à revoir, la lecture ne fait pas gagner de temps).
- **Accès ouvert (DEC-35) :** le 2026-12-06, Cloudflare Access est retiré et le site passe sur le projet Pages `pousse-dehors`. L'ancien projet `kids-planner` ne sert plus qu'à rediriger : le supprimer dans Cloudflare quand plus personne ne passe par l'ancienne adresse (début 2027), puis retirer l'étape « Ancienne adresse » de `.github/workflows/site.yml`.
- **Test du prototype avec 3 parents (H3) :** ils ouvrent une fiche en moins de 2 minutes ? Reprendre la liste « À tester » de [`docs/parcours.md`](parcours.md). Effort S.

## Plus tard, ou à trancher

- Planifier à l'avance, à n'importe quelle date, et les alertes (« c'est déjà complet ») : la direction à terme (DEC-08).
- Élargir les sources automatiques : l'agrégat OpenAgenda apporte peu (mesure du 2026-12-04) ; le vrai trou, ce sont les fêtes des communes (Orvault, Basse-Goulaine, Saint-Julien-de-Concelles…). Piste : sites des mairies, Intramuros, PanneauPocket `[à vérifier]`. Voir [`docs/spike-donnees.md`](spike-donnees.md).
- **Signaler une sortie qui ne convient pas** (idée du 2026-12-04) : sur la fiche, un pictogramme « Signaler » avec un motif court. Piste préférée : la sortie disparaît tout de suite chez le parent (stockage local), le signalement arrive à qui gère le site (par ex. Google Form pré-rempli), et après validation l'identifiant va dans un fichier d'exclusions que le script de la nuit applique pour tous. Un retrait automatique après N signalements demanderait un serveur (hors DEC-16).
- Changer de lieu avec un champ « Ville ou code postal » (géocodage par l'API Adresse), sorti de la V1 par DEC-18.
- Un fournisseur de fonds de carte à la place des tuiles OpenStreetMap, quand le trafic dépassera l'usage personnel.
- Des comptes, pour retrouver ses favoris sur tous ses appareils.
- L'accès PMR et poussette, si les sources le renseignent.

## Questions ouvertes

Elles vivent dans [`docs/discovery.md`](discovery.md) §9 et dans la section « À tester » de [`docs/parcours.md`](parcours.md).

# Pousse dehors : consignes pour les agents

Ce fichier est lu au début de chaque session. Il tient en moins de 200 lignes : au-delà, on renvoie vers un autre fichier.

## Pousse dehors en bref

Un site web, mobile d'abord, qui montre en un seul endroit les sorties adaptées aux enfants de 3 à 9 ans autour de Nantes (jusqu'à 1 h de voiture) et de Vannes et Auray (45 min, DEC-43), filtrables par jour, âge, type et lieu. La promesse : passer de « on fait quoi aujourd'hui ? » à « j'ai choisi une sortie » en 2 minutes. Le détail vit dans [`docs/discovery.md`](docs/discovery.md).

- **Hors champ :** ni un agenda culturel généraliste (rien de réservé aux adultes), ni une plateforme de réservation (on renvoie vers l'organisateur), ni un espace pour les organisateurs. Aucune sortie sponsorisée ou mise en avant payée.
- **Ton :** tutoiement partout, sobre, les faits d'abord (quand, où, pour quel âge, combien). Le détail vit dans [`PRODUCT.md`](PRODUCT.md).

## Règles du produit

- **Voix :** tutoiement, phrases courtes, les faits avant tout. On dit « une sortie », jamais « événement » ; les autres traductions sont dans le lexique de [`docs/parcours.md`](docs/parcours.md). Le détail vit dans `PRODUCT.md`.
- **Design :** les couleurs, polices et composants viennent de `DESIGN.md`. Réutilise un composant existant avant d'en créer un ; n'invente ni couleur ni police.
- **Honnêteté sur l'info :** une donnée inconnue (âge, prix) s'affiche « non précisé », jamais devinée. Le lien vers la source est toujours là.
- **Neutralité :** l'ordre suit la date, la distance et l'âge. Jamais de mise en avant sans raison affichée.
- **Contenu :** tout texte d'interface vit dans `src/textes.ts`, jamais en dur dans un composant.
- **Mobile et accessibilité :** mobile d'abord, utilisable d'une main, cibles tactiles d'au moins 44 px. Jamais une information portée par la seule couleur (« Gratuit », « Réservation nécessaire », compatibilité par âge : toujours écrits). Chaque pictogramme a un nom lisible par les lecteurs d'écran.
- **Pas de compte en V1 :** les favoris vivent sur l'appareil.

## Travailler avec la gérante

- **Un pas à la fois :** un premier écran, son retour, puis la suite.
- **Dans le doute, une question.** Aucun chiffre, témoignage ou source inventé.
- **Git :** pousse sur `main` ce qui ne change pas la structure (doc, texte, petite correction). Stack, modèle de données, parcours ou design : demande d'abord.
- **Tests :** la gérante vérifie elle-même. Quand une itération est prête, lance `npm run check`, puis demande-lui de tester.

## Technique

Site statique, sans serveur ; les sorties vivent dans une base Supabase (DEC-16, DEC-26) :
- **Données :** un script TypeScript, lancé chaque nuit vers 3 h par GitHub Actions, lit l'agenda de Nantes Métropole, la base régionale et l'export Bretagne de DATAtourisme (DEC-43), applique les règles (3-9 ans, avant 20 h, catégories, 5 pilules), produit `sorties.json` et range les sorties dans la base (avec le secret `SUPABASE_SECRET_KEY`). Un second script lit les équipements publics de la métropole et leurs horaires, et, autour de Vannes et d'Auray, quatre sources nationales (DEC-46), et les range dans la table `lieux` (DEC-38, DEC-40). Les sources sont décrites dans [`docs/spike-donnees.md`](docs/spike-donnees.md).
- **Site :** Vite + Svelte en TypeScript ; lit la base Supabase ; carte Leaflet + OpenStreetMap ; favoris en stockage local. La gérante se connecte (« Gérer les sorties ») pour corriger l'âge, masquer une sortie et envoyer des captures de sorties (DEC-28).
- **Hébergement :** Cloudflare Pages, projet `pousse-dehors`, site ouvert et non référencé (DEC-35). `.github/workflows/site.yml` vérifie, récupère les sorties, construit et publie à chaque push sur `main` et chaque nuit vers 3 h. L'ancienne adresse `kids-planner-3xa.pages.dev` redirige vers la nouvelle (retrait prévu : `docs/now.md`). **Mesure :** GoatCounter (`index.html`, événement `activation` sur le titre, étendu à toute la fiche, de `src/SortieResume.svelte`), voir `docs/discovery.md` §7.

Node.js 24 ou plus.

```bash
npm install          # installer les dépendances
npm run sorties      # récupérer les sorties dans public/sorties.json (non versionné) ; avec SUPABASE_SECRET_KEY dans .env, aussi dans la base
npm run lieux        # récupérer les lieux et leurs horaires dans public/lieux.json (non versionné) ; avec SUPABASE_SECRET_KEY dans .env, aussi dans la base
npm run osm          # rafraîchir l'instantané des parcs et aires de jeux OpenStreetMap autour de Vannes (donnees/osm-vannes.json, DEC-46), de temps en temps
npm run dev          # lancer le site en local (http://localhost:5173) ; il lit la base
npm run build        # construire le site dans dist/
npm run check        # vérifier : types (svelte-check) et tests
```

Une tâche n'est finie que si `npm run check` passe.

### Dans le code

| Pour… | Regarde… |
|---|---|
| Les règles de tri des sorties (âges, 20 h, catégories, pilules) et la lecture des trois sources | `scripts/sorties.ts`, la seule source ; tests dans `scripts/sorties.test.ts` ; les zones couvertes (Nantes, Vannes et Auray) dans `src/lib/geo.ts` |
| Les lieux ouverts sans programmation et leurs horaires (DEC-38) | `scripts/lieux.ts` (`npm run lieux`, table `lieux` : `supabase/2026-12-08-lieux.sql`), tests dans `scripts/lieux.test.ts` ; autour de Vannes et d'Auray, `scripts/lieux-vannes.ts` (DEC-46) ; leur ligne d'ouverture dans `src/lib/affichage.ts` ; les horaires saisis à la main (DEC-40) dans `src/HorairesLieux.svelte` (`#/lieux`) et `src/lib/horaires.ts` |
| Les sorties ajoutées par la veille ou à la main | `donnees/sorties-ajoutees.json`, vérifié par `erreurAjout` (`scripts/sorties.ts`) et par un test |
| Les captures envoyées depuis l'appli (DEC-28) | `src/MesEnvois.svelte` (`#/envois`), tables `captures` et `envois` (`supabase/2026-12-05-captures.sql`), `scripts/captures.ts` (`npm run captures`, compte robot) ; la consigne de la tâche dans `docs/veille.md` |
| Les sorties prêtes à afficher | la table `sorties` de Supabase (schéma et règles d'accès : `supabase/schema.sql`), remplie par le script ; `public/sorties.json` en copie pour la veille, jamais édité à la main |
| Ce que l'écran montre d'une sortie (jours, horaires, âge, distance, tri) | `src/lib/affichage.ts`, testé dans `src/lib/affichage.test.ts` |
| Les écrans | `src/App.svelte` (liste ; `#/carte` ; `#/favoris` ; `#/gerer`, `#/envois`, `#/masquees`, `#/lieux` ; `#/sortie/<id>` ouvre la liste sur une sortie), `src/Onglets.svelte` (barre du bas), `src/SortieResume.svelte` (une sortie et ses actions), `src/LieuResume.svelte` (un lieu), `src/lib/pictos.ts` (pictogrammes par type), `src/Correction.svelte` (panneau du crayon), `src/Carte.svelte` (repliée ou dépliée), `src/MesFavoris.svelte`, `src/PourQui.svelte` |
| Les favoris (stockage local) | `src/lib/favoris.ts`, testé dans `src/lib/favoris.test.ts` |
| Les âges et la zone gardés sur l'appareil (DEC-44) | `src/lib/preferences.ts`, testé dans `src/lib/preferences.test.ts` ; les zones dans `src/lib/geo.ts` |
| Les corrections d'âge et le statut actif / inactif (DEC-26) | colonnes `corrige` et `statut` de la base ; `src/lib/corrections.ts`, testé dans `src/lib/corrections.test.ts` ; connexion dans `src/lib/base.ts` |
| Les textes de l'interface | `src/textes.ts` |
| Le logo, le favicon et l'icône d'écran d'accueil (DEC-33) | `public/` (copiés tels quels par Vite), liés dans `index.html` |

## La doc

Chaque information est écrite à un seul endroit ; partout ailleurs, un lien y renvoie. Ces fichiers sont la mémoire commune de tous les agents : ce que tu apprends de durable (une décision, un piège, une priorité) y entre avant la fin de la session.

| Fichier | Ce qu'il contient | À reprendre quand… |
|---|---|---|
| [`docs/now.md`](docs/now.md) | le backlog, le seul | une tâche avance, une piste apparaît ; une tâche terminée quitte la liste ; revue chaque semaine |
| [`docs/decisions.md`](docs/decisions.md) | les choix tranchés et leurs raisons (DEC-xx) | un choix produit, design ou technique est fait ; on ajoute, on ne réécrit pas |
| [`docs/discovery.md`](docs/discovery.md) | le problème, la cible, les hypothèses, la métrique | une hypothèse est confirmée ou écartée, la cible bouge |
| [`PRODUCT.md`](PRODUCT.md) | pour qui, la personnalité, la voix | la cible, la promesse ou la voix changent |
| [`DESIGN.md`](DESIGN.md) | couleurs, polices, composants | une couleur, une police ou un composant change |
| [`docs/parcours.md`](docs/parcours.md) | les étapes, les écrans, le lexique | une étape change de but, de ce qu'elle demande ou de ce qu'elle rend |
| [`docs/spike-donnees.md`](docs/spike-donnees.md) | les sources de sorties, leurs champs, leur volume | une source entre ou sort |
| [`docs/veille.md`](docs/veille.md) | les lieux suivis chaque semaine, la consigne de l'agent | un lieu entre ou sort |
| ce fichier | les règles, la stack, les commandes, la carte du code | une règle, une commande ou un dossier change |

Rien ne correspond à ce que tu as fait ? Ne touche pas à la doc. Dans Claude Code, `.claude/hooks/doc-reminder.sh` te le rappelle quand du code a changé sans elle.

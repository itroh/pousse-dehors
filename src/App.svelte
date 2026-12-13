<script lang="ts">
  import type { HorairesSemaine } from "../scripts/lieux.ts";
  import type { Sortie } from "../scripts/sorties.ts";
  import { tick } from "svelte";
  import Carte, { type Repere } from "./Carte.svelte";
  import HorairesLieux from "./HorairesLieux.svelte";
  import LieuResume from "./LieuResume.svelte";
  import MesEnvois from "./MesEnvois.svelte";
  import MesFavoris from "./MesFavoris.svelte";
  import Onglets from "./Onglets.svelte";
  import SortieResume from "./SortieResume.svelte";
  import * as favorisStockes from "./lib/favoris.ts";
  import { createClient } from "@supabase/supabase-js";
  import { SUPABASE_CLE_PUBLIQUE, SUPABASE_URL, toutLire } from "./lib/base.ts";
  import { motifsARevoir, type Capture } from "./lib/captures.ts";
  import { appliquer, type Correction, type SortieEnBase } from "./lib/corrections.ts";
  import { dateLongue, filtrer, heureDeParis, lieuxDuJour, resumeFiltres, sansHorairesSource, sortiesDuJour, troisJours, type LieuEnBase } from "./lib/affichage.ts";
  import { picto } from "./lib/pictos.ts";
  import { NANTES, ZONES, centreDe, dansZone, zoneDe, type IdZone, type Point } from "./lib/geo.ts";
  import * as preferences from "./lib/preferences.ts";
  import { textes } from "./textes.ts";

  const maintenant = new Date();
  const jours = troisJours(maintenant);
  const heure = heureDeParis(maintenant);

  const base = createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE);
  let sorties = $state<SortieEnBase[] | null>(null);
  let erreur = $state(false);
  let jour = $state(jours[0]!);
  let position = $state<Point>(NANTES);
  // DEC-38 : deux modes, les activités datées et les lieux ouverts sans programmation.
  let mode = $state<"activites" | "lieux">("activites");
  let lieux = $state<LieuEnBase[] | null>(null);
  let erreurLieux = $state(false);
  let typesLieux = $state<string[]>([]);
  // DEC-44 : la zone, le jour, puis « Filtres » (âge et type) ; chacun déplie ses pastilles dessous, un seul à la fois.
  type Filtre = "zone" | "jours" | "filtres";
  let filtreOuvert = $state<Filtre | null>(null);
  const ouvrir = (f: Filtre) => {
    filtreOuvert = filtreOuvert === f ? null : f;
    if (f === "filtres" && filtreOuvert) mesurer("ouvrir-filtres"); // trouve-t-on encore l'âge, rangé sous « Filtres » ?
  };
  // La zone : celle de la position du parent ; sans position, son dernier choix sur cet appareil, sinon Nantes.
  let zone = $state<IdZone>(preferences.lireZone() ?? "nantes");
  let zoneChoisieCetteVisite = false; // un choix à la main l'emporte sur la position, le temps de la visite
  function choisirZone(z: IdZone) {
    zone = z;
    zoneChoisieCetteVisite = true;
    preferences.ecrireZone(z);
    filtreOuvert = null;
  }
  // Les distances se comptent depuis le parent s'il est dans la zone, sinon depuis la ville de la zone.
  const centre = $derived(dansZone(zone, position) ? position : centreDe(zone));
  const nomDuJour = (j: string) => textes.jours[jours.indexOf(j)] ?? dateLongue(j).split(" ")[0]!;
  let choisie = $state<string | null>(null);
  // DEC-44 : les âges sont gardés sur l'appareil, pour ne pas les rechoisir à chaque visite.
  let ages = $state<number[]>(preferences.lireAges());
  $effect(() => preferences.ecrireAges(ages));
  let pilules = $state<string[]>([]);
  const resume = $derived(resumeFiltres(mode === "activites" ? ages : [], mode === "activites" ? pilules.length : typesLieux.length));
  // DEC-45 : le bouton reste « Filtres » ; une pastille dit combien de choix sont faits, le détail va aux lecteurs d'écran.
  const nbFiltres = $derived(mode === "activites" ? ages.length + pilules.length : typesLieux.length);
  let favoris = $state<Sortie[]>(favorisStockes.lire(jours[0]!));
  // DEC-26 : seule la gérante a un compte (inscriptions fermées) ; connectée, elle corrige pour tout le monde.
  let connectee = $state(false);
  let erreurEcriture = $state(false);
  let email = $state("");
  let motDePasse = $state("");
  let erreurConnexion = $state<string | null>(null);
  let enConnexion = $state(false);
  let captures = $state<Capture[]>([]);
  base.auth.getSession().then(({ data }) => {
    connectee = !!data.session;
    if (connectee) chargerCaptures();
  });
  base.auth.onAuthStateChange((_, session) => {
    const avant = connectee;
    connectee = !!session;
    if (avant !== connectee) {
      charger(); // les sorties masquées ne se lisent que connectée
      chargerCaptures();
    }
  });

  // DEC-28 : les captures envoyées et ce que la tâche en a fait ; réservées à la gérante.
  async function chargerCaptures() {
    if (!connectee) return void (captures = []);
    const { data } = await base.from("captures").select("*").order("envoyeeLe", { ascending: false }).limit(100);
    captures = (data ?? []) as Capture[];
  }
  const aRevoir = $derived(motifsARevoir(captures));

  async function connecter(e: SubmitEvent) {
    e.preventDefault();
    enConnexion = true;
    erreurConnexion = null;
    const { error } = await base.auth.signInWithPassword({ email, password: motDePasse }).catch(() => ({ error: { code: "reseau" } }));
    enConnexion = false;
    // Mauvais identifiants : on le dit ; tout le reste (réseau, service indisponible) : on invite à réessayer.
    if (error) erreurConnexion = error.code === "invalid_credentials" ? textes.erreurConnexion : textes.erreurConnexionReseau;
    else motDePasse = "";
  }

  async function corriger(id: string, c: Correction) {
    const s = sorties?.find((x) => x.id === id);
    if (!s) return;
    const { masquee, ...age } = c;
    const champs = masquee !== undefined ? { statut: masquee ? "inactif" : "actif" } : { corrige: { ...s.corrige, ...age } };
    const { error } = await base.from("sorties").update(champs).eq("id", id);
    erreurEcriture = !!error;
    if (!error) Object.assign(s, champs);
  }

  // Deux écrans : la liste, et Mes favoris par-dessus (la liste reste montée pour garder filtres et carte).
  // Un lien partagé ou un favori (#/sortie/<id>) ouvre la liste sur le bon jour, la sortie encadrée.
  let route = $state(location.hash);
  let introuvable = $state(false);
  let scrollListe = 0;
  addEventListener("hashchange", () => {
    if (ecran === "liste") scrollListe = scrollY;
    route = location.hash;
    requestAnimationFrame(() => scrollTo(0, ecran === "liste" ? scrollListe : 0));
  });
  // DEC-30 : #/carte déplie la carte ; #/gerer, #/envois, #/masquees et #/lieux (DEC-40) forment l'onglet « Gérer » (connexion si besoin).
  const ecran = $derived.by(() => {
    if (route === "#/favoris" || route === "#/carte") return route.slice(2);
    if (route === "#/envois" || route === "#/masquees" || route === "#/lieux" || route === "#/gerer")
      return connectee ? (route === "#/masquees" ? "masquees" : route === "#/lieux" ? "lieux" : "envois") : "connexion";
    return "liste";
  });
  const gestion = $derived(ecran === "envois" || ecran === "masquees" || ecran === "lieux" || ecran === "connexion");
  let carte = $state<Carte>();

  $effect(() => {
    if (!route.startsWith("#/sortie/") || sorties === null) return;
    const id = decodeURIComponent(route.slice("#/sortie/".length));
    const s = sorties.find((x) => x.id === id);
    introuvable = !s || !jours.includes(s.date);
    if (introuvable || !s) return;
    jour = s.date;
    mode = "activites";
    toutVoir(); // les filtres pourraient la cacher
    tick().then(() => choisir(id));
  });

  function basculerFavori(s: Sortie) {
    favoris = favorisStockes.basculer(favoris, s, jours[0]!);
    favorisStockes.ecrire(favoris);
  }

  const AGES = [3, 4, 5, 6, 7, 8, 9];
  const PILULES = ["Spectacles", "Ateliers et jeux", "Histoires", "Expos et visites", "Fêtes et marchés"];
  const basculer = <T,>(liste: T[], v: T) => (liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v]);

  async function charger() {
    const { data, error } = await toutLire((de, a) => base.from("sorties").select("*").gte("date", jours[0]!).order("id").range(de, a));
    if (error) erreur = true;
    else sorties = data as SortieEnBase[];
  }
  charger();

  // Les lieux et leurs horaires, rangés dans la base chaque nuit (DEC-38, DEC-40).
  toutLire((de, a) => base.from("lieux").select("*").order("id").range(de, a))
    .then(({ data, error }) => {
      if (error) erreurLieux = true;
      else lieux = data as LieuEnBase[];
    });
  const sansHoraires = $derived((lieux ?? []).filter(sansHorairesSource));

  /** DEC-40 : la gérante saisit les horaires habituels d'un lieu dont la source ne dit rien. */
  async function renseigner(id: string, h: HorairesSemaine | null): Promise<boolean> {
    const { error } = await base.from("lieux").update({ horairesManuels: h }).eq("id", id);
    erreurEcriture = !!error;
    const l = lieux?.find((x) => x.id === id);
    if (!error && l) l.horairesManuels = h;
    return !error;
  }

  // DEC-06 : on demande la position sans bloquer ; sans réponse, on reste sur la zone gardée, ou Nantes.
  // L'événement « mesure » est compté par index.html (GoatCounter).
  const mesurer = (nom: string) => dispatchEvent(new CustomEvent("mesure", { detail: nom }));
  // DEC-44 : une visite compte pour une zone (« zone-nantes », « zone-vannes »), une fois la position connue ou refusée.
  let zoneMesuree = false;
  const mesurerZone = () => {
    if (!zoneMesuree) mesurer(`zone-${zone}`);
    zoneMesuree = true;
  };
  setTimeout(mesurerZone, 10_000); // le parent ne répond pas à la demande de position
  if (!navigator.geolocation) mesurerZone();
  navigator.geolocation?.getCurrentPosition((p) => {
    position = { lat: p.coords.latitude, lon: p.coords.longitude };
    const ici = zoneDe(position);
    if (ici && !zoneChoisieCetteVisite) zone = ici;
    mesurer("localisation-acceptee");
    mesurerZone();
  }, () => {
    mesurer("localisation-refusee");
    mesurerZone();
  });

  const actives = $derived(appliquer((sorties ?? []).filter((s) => s.statut === "actif")));
  const masquees = $derived((sorties ?? []).filter((s) => s.statut === "inactif"));
  const affichees = $derived(sorties ? filtrer(sortiesDuJour(actives, jour, centre, maintenant, zone), ages, pilules) : []);
  const lieuxAffiches = $derived(lieux ? lieuxDuJour(lieux, jour, centre, maintenant, typesLieux, zone) : []);
  const TYPES_LIEUX = $derived([...new Set((lieux ?? []).map((l) => l.type))].sort());
  const lendemain = $derived(jours[jours.indexOf(jour) + 1]);
  const reperes = $derived<Repere[]>(
    mode === "activites"
      ? affichees.map((s) => ({ id: s.id, lat: s.lat, lon: s.lon, titre: s.titre, image: s.image }))
      : lieuxAffiches.map((l) => ({ id: l.id, lat: l.lat, lon: l.lon, titre: l.nom, picto: picto(l.type) })),
  );
  // Sur la carte dépliée, la sortie ou le lieu touché (par défaut le plus proche) s'affiche en bas.
  const surCarte = $derived(affichees.find((s) => s.id === choisie) ?? affichees[0]);
  const lieuSurCarte = $derived(lieuxAffiches.find((l) => l.id === choisie) ?? lieuxAffiches[0]);

  function toutVoir() {
    ages = [];
    pilules = [];
    typesLieux = [];
  }

  function choisir(id: string) {
    choisie = id;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
</script>

<!-- DEC-38 : le choix entre activités et lieux, en tête de la liste comme de la carte. -->
{#snippet bascule(ici: "liste" | "carte")}
  <div class="segments {ici}" role="radiogroup" aria-label={textes.queChercher}>
    <button role="radio" aria-checked={mode === "activites"} data-mesure="mode-activites" onclick={() => (mode = "activites")}>{textes.activites}</button>
    <button role="radio" aria-checked={mode === "lieux"} data-mesure="mode-lieux" onclick={() => (mode = "lieux")}>{textes.lieux}</button>
  </div>
{/snippet}

<!-- DEC-44 : la zone et le jour restent visibles ; l'âge et le type se rangent sous « Filtres », qui dit ce qui est choisi.
     Chacun déplie ses pastilles dessous, un seul à la fois. Les mêmes sur la liste et sur la carte. -->
{#snippet filtres(ici: "liste" | "carte")}
  <section class="filtres {ici}" aria-label={textes.filtres}>
    <div class="ligne-filtres">
      <button class="filtre valeur zone" aria-label={textes.zoneChoisie(textes.zones[zone])} aria-expanded={filtreOuvert === "zone"} aria-controls="{ici}-filtre-zone" onclick={() => ouvrir("zone")}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        {textes.zonesCourtes[zone]}
      </button>
      <!-- Sans son calendrier depuis DEC-44 : la place va à la zone, et le jour se lit seul. -->
      <button class="filtre valeur" aria-expanded={filtreOuvert === "jours"} aria-controls="{ici}-filtre-jours" onclick={() => ouvrir("jours")}>
        {nomDuJour(jour)}
      </button>
      <button class="filtre plus-de-filtres" class:actif={resume} aria-label={resume ? textes.filtresChoisis(resume) : undefined} aria-expanded={filtreOuvert === "filtres"} aria-controls="{ici}-filtres" onclick={() => ouvrir("filtres")}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
        {textes.filtres}
        {#if nbFiltres}<span class="nb-filtres" aria-hidden="true">{nbFiltres}</span>{/if}
      </button>
    </div>
    <div class="puces" id="{ici}-filtre-zone" role="group" aria-label={textes.zone} hidden={filtreOuvert !== "zone"}>
      {#each ZONES as z (z.id)}
        <button aria-pressed={zone === z.id} data-mesure="filtre-zone-{z.id}" onclick={() => choisirZone(z.id)}>{textes.zones[z.id]}</button>
      {/each}
    </div>
    <div class="puces" id="{ici}-filtre-jours" role="group" aria-label={textes.jour} hidden={filtreOuvert !== "jours"}>
      {#each jours as j, i (j)}
        <button aria-pressed={jour === j} data-mesure="filtre-jour-{i + 1}" aria-label={textes.jours[i] ? undefined : dateLongue(j)} onclick={() => { jour = j; filtreOuvert = null; }}>{nomDuJour(j)}</button>
      {/each}
    </div>
    <div class="plus" id="{ici}-filtres" hidden={filtreOuvert !== "filtres"}>
      {#if mode === "activites"}
        <p class="titre-puces" id="{ici}-titre-ages">{textes.ages}</p>
        <div class="puces" role="group" aria-labelledby="{ici}-titre-ages">
          {#each AGES as a (a)}
            <button aria-pressed={ages.includes(a)} data-mesure="filtre-age-{a}" onclick={() => (ages = basculer(ages, a))}>{textes.ageEnfant(a)}</button>
          {/each}
        </div>
        <p class="titre-puces" id="{ici}-titre-types">{textes.types}</p>
        <div class="puces" role="group" aria-labelledby="{ici}-titre-types">
          {#each PILULES as p (p)}
            <button aria-pressed={pilules.includes(p)} data-mesure="filtre-type-{p}" onclick={() => (pilules = basculer(pilules, p))}>{p}</button>
          {/each}
        </div>
      {:else}
        <p class="titre-puces" id="{ici}-titre-lieux">{textes.typesLieux}</p>
        <div class="puces" role="group" aria-labelledby="{ici}-titre-lieux">
          {#each TYPES_LIEUX as t (t)}
            <button aria-pressed={typesLieux.includes(t)} data-mesure="filtre-lieu-{t}" onclick={() => (typesLieux = basculer(typesLieux, t))}>{t}</button>
          {/each}
        </div>
      {/if}
    </div>
  </section>
{/snippet}

{#if ecran !== "carte"}
<header>
  {#if ecran === "liste"}
    <!-- DEC-39 : en-tête vert pâle, le soleil du logo ; « Autour de toi » masqué (DEC-31). -->
    <svg class="soleil" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="22" /><path d="M60 18v12M60 90v12M18 60h12M90 60h12M30 30l8 8M82 82l8 8M30 90l8-8M82 38l8-8" /></svg>
    <div class="barre">
      <h1>{textes.promesse}</h1>
      {#if !connectee}
        <a class="connexion" href="#/gerer" aria-label={textes.seConnecter} title={textes.seConnecter}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" /></svg>
        </a>
      {/if}
    </div>
    {@render bascule("liste")}
    {@render filtres("liste")}
  {:else if ecran === "favoris"}
    <h1>{textes.mesFavoris}</h1>
  {:else}
    {#if connectee}
      <div class="barre">
        <span class="lieu">{textes.connectee}</span>
        <button class="lien" onclick={() => base.auth.signOut()}>{textes.deconnecter}</button>
      </div>
    {/if}
    <h1>{textes.gerer}</h1>
    {#if connectee}
      <nav class="segments" aria-label={textes.gerer}>
        <a href="#/envois" aria-current={ecran === "envois" ? "page" : undefined}>{textes.ongletEnvois}{aRevoir.size ? ` · ${textes.nbARevoir(aRevoir.size)}` : ""}</a>
        <a href="#/masquees" aria-current={ecran === "masquees" ? "page" : undefined}>{textes.sortiesMasquees} · {masquees.length}</a>
        <a href="#/lieux" aria-current={ecran === "lieux" ? "page" : undefined}>{textes.ongletHoraires} · {sansHoraires.filter((l) => !l.horairesManuels).length}</a>
      </nav>
    {/if}
  {/if}
</header>
{/if}

{#if erreurEcriture}<p class="info alerte" role="alert">{textes.erreurEcriture}</p>{/if}

{#if ecran === "favoris"}
  <main class="feuille">
    <MesFavoris {favoris} aujourdhui={jours[0]!} {heure} retirer={basculerFavori} />
  </main>
{:else if ecran === "connexion"}
  <main class="feuille">
    <form onsubmit={connecter}>
      <label>{textes.email}<input type="email" autocomplete="username" required bind:value={email} /></label>
      <label>{textes.motDePasse}<input type="password" autocomplete="current-password" required bind:value={motDePasse} /></label>
      <button class="bouton" disabled={enConnexion}>{enConnexion ? textes.connexionEnCours : textes.connecter}</button>
      {#if erreurConnexion}<p class="message-erreur" role="alert">{erreurConnexion}</p>{/if}
      <a class="bouton secondaire" href="#/">{textes.retour}</a>
    </form>
  </main>
{:else if ecran === "envois"}
  <main class="feuille">
    <MesEnvois {base} {captures} recharger={chargerCaptures} />
  </main>
{:else if ecran === "lieux"}
  <main class="feuille">
    <HorairesLieux lieux={sansHoraires} {zone} enregistrer={renseigner} />
  </main>
{:else if ecran === "masquees"}
  <main class="feuille">
    {#if masquees.length === 0}<p class="info">{textes.aucuneMasquee}</p>{/if}
    <ol>
      {#each masquees as s (s.id)}
        <li class="masquee">
          <span><span class="info">{dateLongue(s.date)}{s.ville ? ` · ${s.ville}` : ""}</span><br /><strong>{s.titre}</strong></span>
          <button class="bouton secondaire" onclick={() => corriger(s.id, { masquee: false })}>{textes.reafficher}</button>
        </li>
      {/each}
    </ol>
  </main>
{:else if ecran === "carte"}
  <div class="plein-ecran">
    <Carte bind:this={carte} {reperes} {centre} choisie={(mode === "activites" ? surCarte?.id : lieuSurCarte?.id) ?? null} choisir={(id) => (choisie = id)} />
    <div class="dessus">
      {@render bascule("carte")}
      {@render filtres("carte")}
      <p class="compte-carte">
        {#if mode === "activites"}{sorties === null ? textes.chargement : textes.nbSorties(affichees.length)}
        {:else}{lieux === null ? textes.chargementLieux : textes.nbLieux(lieuxAffiches.length)}{/if}
      </p>
    </div>
    <div class="apercu">
      <button class="recentrer" data-mesure="carte-recentrer" onclick={() => carte?.recentrer()} aria-label={textes.recentrer} title={textes.recentrer}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
      </button>
      {#if mode === "lieux" && lieuSurCarte}
        <div class="fiche"><LieuResume l={lieuSurCarte} choisie={false} /></div>
      {:else if mode === "activites" && surCarte}
        <div class="fiche"><SortieResume
          s={surCarte}
          aujourdhui={jours[0]!}
          {heure}
          {ages}
          choisie={false}
          favori={favoris.some((f) => f.id === surCarte.id)}
          basculerFavori={() => basculerFavori(surCarte)}
          corriger={connectee ? (c) => corriger(surCarte.id, c) : undefined}
          aRevoir={aRevoir.get(surCarte.id)}
          sansDescription
        /></div>
      {/if}
    </div>
  </div>
{/if}

<main class="feuille" hidden={ecran !== "liste"}>
  {#if ecran === "liste"}
    <a class="mini-carte" href="#/carte" aria-label={textes.deplierCarte}>
      <Carte {reperes} {centre} choisir={() => {}} mini />
      <span class="deplier" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
        {textes.deplierCarte}
      </span>
    </a>
  {/if}

  {#if introuvable}<p class="info" role="status">{textes.introuvable}</p>{/if}

  {#if mode === "lieux"}
    {#if erreurLieux}
      <p class="info">{textes.erreurLieux}</p>
    {:else if lieux === null}
      <p class="info">{textes.chargementLieux}</p>
    {:else if lieuxAffiches.length === 0}
      <div class="rien">
        <p class="info">{lieux.some((l) => dansZone(zone, l)) ? textes.rienLieux : textes.pasDeLieuxIci}</p>
        {#if lendemain}<button class="bouton" data-mesure="vide-voir-demain" onclick={() => (jour = lendemain)}>{textes.voirDemain}</button>{/if}
        {#if typesLieux.length}<button class="bouton secondaire" data-mesure="vide-tout-voir" onclick={toutVoir}>{textes.toutVoir}</button>{/if}
      </div>
    {:else}
      <p class="compte">{textes.nbLieux(lieuxAffiches.length)}</p>
      <ol>
        {#each lieuxAffiches.filter((l) => l.connus) as l (l.id)}
          <li><LieuResume {l} choisie={choisie === l.id} /></li>
        {/each}
      </ol>
      <!-- DEC-40 : les lieux aux horaires inconnus viennent après, et la liste le dit. -->
      {#if lieuxAffiches.some((l) => !l.connus)}
        <h2 class="intertitre">{textes.horairesAVerifier}</h2>
        <ol>
          {#each lieuxAffiches.filter((l) => !l.connus) as l (l.id)}
            <li><LieuResume {l} choisie={choisie === l.id} /></li>
          {/each}
        </ol>
      {/if}
    {/if}
  {:else if erreur}
    <p class="info">{textes.erreur}</p>
  {:else if sorties === null}
    <p class="info">{textes.chargement}</p>
  {:else if affichees.length === 0}
    <div class="rien">
      <p class="info">{textes.rien}</p>
      {#if lendemain}<button class="bouton" data-mesure="vide-voir-demain" onclick={() => (jour = lendemain)}>{textes.voirDemain}</button>{/if}
      {#if ages.length || pilules.length}<button class="bouton secondaire" data-mesure="vide-tout-voir" onclick={toutVoir}>{textes.toutVoir}</button>{/if}
    </div>
  {:else}
    <p class="compte">{textes.nbSorties(affichees.length)}</p>
    <ol>
      {#each affichees as s (s.id)}
        <li><SortieResume
            {s}
            aujourdhui={jours[0]!}
            {heure}
            {ages}
            choisie={choisie === s.id}
            favori={favoris.some((f) => f.id === s.id)}
            basculerFavori={() => basculerFavori(s)}
            corriger={connectee ? (c) => corriger(s.id, c) : undefined}
            aRevoir={aRevoir.get(s.id)}
          /></li>
      {/each}
    </ol>
  {/if}
  <p class="info sources">{textes.sources}</p>
</main>

<Onglets actif={gestion ? "gerer" : ecran} nbFavoris={favoris.length} {connectee} nbARevoir={aRevoir.size} />

<style>
  :global(body) {
    margin: 0;
    background: #fff;
    color: #0f2a22;
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-size: 1rem;
    line-height: 1.45;
  }
  /* DEC-39 : en-tête vert pâle (le vert jardin à 8 %), arrondi en bas ; le soleil du logo en haut à droite. */
  header {
    position: relative;
    overflow: hidden;
    color: #0f2a22;
    background: rgba(15, 76, 58, 0.08);
    border-radius: 0 0 32px 32px;
    padding: 24px 20px 20px;
    max-width: 720px;
    margin: 0 auto;
    box-sizing: border-box;
    display: grid;
    gap: 16px;
  }
  header h1 {
    font-family: "Bricolage Grotesque", sans-serif;
    font-weight: 500;
    font-size: 1.75rem;
    line-height: 1.1;
    letter-spacing: -0.01em;
    color: #0f4c3a;
    margin: 0;
    max-width: 300px;
    text-wrap: balance;
  }
  .soleil {
    position: absolute;
    right: -18px;
    top: -22px;
    width: 92px;
    height: 92px;
    fill: #ff8fb8;
    stroke: #ff8fb8;
    stroke-width: 4;
  }
  .barre {
    position: relative; /* au-dessus du soleil */
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .lieu {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    margin: 0;
    padding: 0 12px 0 10px;
    border-radius: 999px;
    background: #fff;
    font-size: 0.875rem;
    font-weight: 700;
  }
  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .lien {
    min-height: 44px;
    color: #0f4c3a;
    font: inherit;
    font-weight: 700;
    background: none;
    border: 0;
    padding: 0;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  /* Le choix Activités / Lieux et les onglets de la gestion : une rangée segmentée, blanche sur le vert pâle. */
  .segments {
    position: relative;
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: #fff;
  }
  .segments button,
  .segments a {
    min-height: 44px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: #4a5f57;
    font: inherit;
    font-size: 1rem;
    white-space: nowrap;
    display: grid;
    place-items: center;
    text-decoration: none;
    cursor: pointer;
  }
  .segments [aria-checked="true"],
  .segments [aria-current="page"] {
    background: #0f4c3a;
    color: #fff;
    font-weight: 700;
  }
  .segments.carte {
    justify-self: stretch;
    box-shadow: 0 6px 24px rgba(15, 42, 34, 0.1);
  }
  .feuille {
    position: relative;
    background: #fff;
    margin: 0 auto;
    padding: 20px 20px 104px;
    max-width: 720px;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 24px;
  }
  .feuille[hidden] {
    display: none;
  }
  .sources {
    font-size: 0.875rem;
  }
  .info {
    margin: 0;
    color: #4a5f57;
  }
  .intertitre {
    margin: 8px 0 -8px;
    font-family: "Bricolage Grotesque", sans-serif;
    font-weight: 500;
    font-size: 1rem;
    color: #4a5f57;
  }
  .compte {
    margin: 0 0 -8px;
    font-size: 0.875rem;
    color: #4a5f57;
  }
  .filtres {
    display: grid;
    gap: 10px;
  }
  .ligne-filtres {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  /* Sur la carte : boutons et pastilles détachés du fond par une ombre douce, comme les autres éléments posés dessus. */
  .filtres.carte .filtre,
  .filtres.carte .puces button {
    border-color: #fff;
    box-shadow: 0 6px 24px rgba(15, 42, 34, 0.1);
  }
  .filtre {
    min-height: 44px;
    padding: 0 14px;
    border-radius: 999px;
    border: 1px solid #d5e2dc;
    background: #fff;
    color: #0f2a22;
    font: inherit;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    cursor: pointer;
  }
  /* La zone et le jour ont toujours une valeur ; un filtre appliqué prend le même contour vert. */
  .filtre.valeur,
  .filtre.actif,
  .filtres.carte .filtre.valeur,
  .filtres.carte .filtre.actif {
    border-color: #0f4c3a;
    color: #0f4c3a;
    font-weight: 700;
  }
  .filtre.zone,
  .filtre.plus-de-filtres {
    padding-left: 10px;
  }
  /* DEC-45 : la pastille se pose sur le coin du bouton, sans l'élargir, pour que la ligne tienne. */
  .filtre.plus-de-filtres {
    position: relative;
  }
  .nb-filtres {
    position: absolute;
    top: -6px;
    right: -4px;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    box-sizing: border-box;
    border: 2px solid #fff;
    border-radius: 999px;
    background: #0f4c3a;
    color: #fff;
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 16px;
    text-align: center;
  }
  /* Sous 375 px, « Filtres » perd ses curseurs pour que les trois boutons tiennent sur une ligne. */
  @media (max-width: 374px) {
    .filtre.plus-de-filtres {
      padding-left: 14px;
    }
    .filtre.plus-de-filtres svg {
      display: none;
    }
  }
  .filtre svg {
    width: 18px;
    height: 18px;
    stroke-width: 1.6;
  }
  .puces {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .puces[hidden],
  .plus[hidden] {
    display: none;
  }
  /* Sous « Filtres » : les âges, puis les types, chacun sous son intitulé. */
  .plus {
    display: grid;
    gap: 8px;
  }
  .titre-puces {
    margin: 4px 0 0;
    font-size: 0.875rem;
    font-weight: 700;
    color: #4a5f57;
  }
  .filtres.carte .titre-puces {
    justify-self: start;
    padding: 2px 10px;
    border-radius: 999px;
    background: #fff;
  }
  .puces button,
  .bouton {
    flex: none;
    min-height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid #d5e2dc;
    background: #fff;
    color: #0f2a22;
    font: inherit;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  .bouton {
    border-color: #0f4c3a;
    color: #0f4c3a;
    font-weight: 700;
  }
  .puces button[aria-pressed="true"],
  .bouton:not(.secondaire) {
    border-color: #0f4c3a;
    background: #0f4c3a;
    color: #fff;
  }
  .mini-carte {
    position: relative;
    display: block;
    height: 80px;
    border-radius: 20px;
    overflow: hidden;
    isolation: isolate;
  }
  .deplier {
    position: absolute;
    right: 10px;
    bottom: 10px;
    z-index: 1000;
    display: flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    background: #fff;
    color: #0f4c3a;
    font-weight: 700;
    font-size: 0.875rem;
    box-shadow: 0 2px 8px rgba(15, 42, 34, 0.12);
  }
  .deplier svg {
    width: 16px;
    height: 16px;
  }
  .plein-ecran {
    position: fixed;
    inset: 0;
    isolation: isolate;
  }
  .dessus {
    position: absolute;
    top: 16px;
    left: 16px;
    right: 16px;
    z-index: 1000;
    display: grid;
    gap: 10px;
    justify-items: start;
    max-width: 480px;
    margin: 0 auto;
  }
  .recentrer svg {
    width: 20px;
    height: 20px;
  }
  .compte-carte {
    margin: 0;
    padding: 4px 12px;
    border-radius: 999px;
    background: #fff;
    color: #0f4c3a;
    font-size: 0.875rem;
    box-shadow: 0 6px 24px rgba(15, 42, 34, 0.1);
  }
  .recentrer {
    justify-self: end;
    width: 48px;
    height: 48px;
    border-radius: 999px;
    border: 0;
    background: #fff;
    color: #0f4c3a;
    display: grid;
    place-items: center;
    box-shadow: 0 4px 14px rgba(15, 42, 34, 0.18);
    cursor: pointer;
  }
  .apercu {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: calc(max(16px, env(safe-area-inset-bottom)) + 76px);
    z-index: 1000;
    max-width: 480px;
    margin: 0 auto;
    display: grid;
    gap: 10px;
  }
  /* Sur la carte, la sortie ou le lieu touché flotte dans une fiche blanche. */
  .fiche {
    background: #fff;
    border-radius: 26px;
    padding: 18px 18px 10px;
    box-shadow: 0 10px 32px rgba(15, 42, 34, 0.14);
  }
  .rien {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .rien .info {
    flex-basis: 100%;
  }
  .connexion {
    position: relative;
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 999px;
    background: #fff;
    color: #0f4c3a;
    display: grid;
    place-items: center;
  }
  .connexion svg {
    width: 22px;
    height: 22px;
  }
  form {
    display: grid;
    gap: 12px;
    max-width: 360px;
  }
  form .bouton {
    justify-self: start;
  }
  a.bouton {
    display: inline-grid;
    place-items: center;
    text-decoration: none;
  }
  form .bouton:disabled {
    opacity: 0.7;
    cursor: wait;
  }
  .message-erreur {
    margin: 0;
    padding: 8px 12px;
    border-radius: 12px;
    background: #ffe3ee;
    color: #2a0d18;
    font-weight: 700;
  }
  form label {
    display: grid;
    gap: 4px;
    font-weight: 700;
  }
  form input {
    min-height: 44px;
    padding: 0 12px;
    border: 2px solid #0f4c3a;
    border-radius: 12px;
    font: inherit;
  }
  .masquee {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    border: 1px solid #d5e2dc;
    border-radius: 22px;
    padding: 14px;
  }
  .alerte {
    max-width: 720px;
    margin: 16px auto 0;
    padding: 12px 16px;
    border-radius: 14px;
    background: #fff;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 16px;
  }
  /* DEC-41 : un filet fin entre deux fiches, pour qu'on voie où chacune finit. */
  ol > li + li {
    border-top: 1px solid #d5e2dc;
    padding-top: 16px;
  }
  a:focus-visible,
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid #ff8fb8;
    outline-offset: 2px;
  }
</style>

<script lang="ts">
  import type { HorairesSemaine } from "../scripts/lieux.ts";
  import type { LieuEnBase } from "./lib/affichage.ts";
  import { ZONES, zoneDe, type IdZone } from "./lib/geo.ts";
  import { SEMAINE, saisieDepuis, verifier, type Saisie } from "./lib/horaires.ts";
  import { picto } from "./lib/pictos.ts";
  import { textes } from "./textes.ts";

  // DEC-40 : les lieux dont la source ne donne pas les horaires ; la gérante saisit leurs horaires habituels.
  let { lieux, zone, enregistrer }: { lieux: LieuEnBase[]; zone: IdZone; enregistrer: (id: string, h: HorairesSemaine | null) => Promise<boolean> } = $props();

  // DEC-46 : une zone à la fois, celle choisie dans la liste au départ ; des puces pour passer à l'autre.
  let zoneChoisie = $state<IdZone | null>(null);
  const zoneVue = $derived(zoneChoisie ?? zone);
  const deLaZone = $derived(lieux.filter((l) => zoneDe(l) === zoneVue));

  // À renseigner d'abord, puis par type et par nom.
  const tries = $derived(
    [...deLaZone].sort((a, b) => Number(!!a.horairesManuels) - Number(!!b.horairesManuels) || a.type.localeCompare(b.type) || a.nom.localeCompare(b.nom, "fr")),
  );
  const nbARenseigner = $derived(deLaZone.filter((l) => !l.horairesManuels).length);

  let ouvert = $state<string | null>(null);
  let saisie = $state<Saisie>(saisieDepuis(null));
  let erreur = $state<string | null>(null);
  let enCours = $state(false);

  function ouvrir(l: LieuEnBase) {
    ouvert = l.id;
    saisie = saisieDepuis(l.horairesManuels);
    erreur = null;
  }

  async function envoyer(e: SubmitEvent, id: string) {
    e.preventDefault();
    const v = verifier(saisie);
    if (!("horaires" in v)) return void (erreur = textes.erreurPlage(textes.joursSemaine[v.jour], v.motif));
    await garder(id, v.horaires);
  }

  async function garder(id: string, h: HorairesSemaine | null) {
    enCours = true;
    const ok = await enregistrer(id, h);
    enCours = false;
    if (ok) ouvert = null;
  }
</script>

<section>
  <p class="discret">{textes.renseignerExplication}</p>
  <div class="puces" role="group" aria-label={textes.zone}>
    {#each ZONES as z (z.id)}
      <button aria-pressed={zoneVue === z.id} onclick={() => { zoneChoisie = z.id; ouvert = null; }}>{textes.zones[z.id]}</button>
    {/each}
  </div>
  <p class="compte">{nbARenseigner ? textes.nbARenseigner(nbARenseigner) : textes.tousRenseignes}</p>
  <ol>
    {#each tries as l (l.id)}
      <li>
        <div class="ligne">
          <span class="vignette"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={picto(l.type)} /></svg></span>
          <span class="texte">
            <strong>{l.nom}</strong>
            <span class="discret">{l.type}{l.ville ? ` · ${l.ville}` : ""}</span>
            {#if l.horairesManuels}<span class="renseigne">{textes.renseigne}</span>{/if}
          </span>
          {#if ouvert !== l.id}
            <button class="bouton secondaire" onclick={() => ouvrir(l)}>{l.horairesManuels ? textes.modifierHoraires : textes.renseigner}</button>
          {/if}
        </div>
        {#if ouvert === l.id}
          <form onsubmit={(e) => envoyer(e, l.id)}>
            {#each SEMAINE as j (j)}
              <fieldset>
                <legend>{textes.joursSemaine[j]}</legend>
                {#each [0, 1] as p (p)}
                  <span class="plage">
                    <input type="time" aria-label={textes.ouvertureDe(textes.joursSemaine[j], p + 1)} bind:value={saisie[j][p * 2]} />
                    –
                    <input type="time" aria-label={textes.fermetureDe(textes.joursSemaine[j], p + 1)} bind:value={saisie[j][p * 2 + 1]} />
                  </span>
                {/each}
              </fieldset>
            {/each}
            {#if erreur}<p class="message-erreur" role="alert">{erreur}</p>{/if}
            <div class="actions">
              <button class="bouton" disabled={enCours}>{textes.enregistrer}</button>
              <button type="button" class="bouton secondaire" onclick={() => (ouvert = null)}>{textes.annuler}</button>
              {#if l.horairesManuels}
                <button type="button" class="lien" disabled={enCours} onclick={() => garder(l.id, null)}>{textes.effacerHoraires}</button>
              {/if}
            </div>
          </form>
        {/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  section {
    display: grid;
    gap: 16px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 16px;
  }
  .ligne {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
  }
  .vignette {
    width: 48px;
    height: 48px;
    border-radius: 16px;
    background: rgba(15, 76, 58, 0.08);
    color: #0f4c3a;
    display: grid;
    place-items: center;
  }
  svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .texte {
    display: grid;
    gap: 2px;
  }
  .discret,
  .compte {
    margin: 0;
    color: #4a5f57;
    font-size: 0.875rem;
  }
  .renseigne {
    justify-self: start;
    font-size: 0.8125rem;
    font-weight: 700;
    color: #0f4c3a;
  }
  form {
    display: grid;
    gap: 10px;
    margin: 12px 0 0 60px;
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: 88px auto;
    gap: 6px 12px;
    align-items: center;
  }
  legend {
    float: left;
    font-weight: 700;
  }
  .plage {
    grid-column: 2;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  input {
    min-height: 44px;
    padding: 0 8px;
    border: 1px solid #d5e2dc;
    border-radius: 12px;
    font: inherit;
  }
  /* Les puces de zone, comme celles des filtres de la liste (DESIGN.md, « Puce de filtre »). */
  .puces {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .puces button {
    min-height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid #d5e2dc;
    background: #fff;
    color: #0f2a22;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .puces button[aria-pressed="true"] {
    border-color: #0f4c3a;
    background: #0f4c3a;
    color: #fff;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .bouton {
    min-height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid #0f4c3a;
    background: #0f4c3a;
    color: #fff;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .bouton.secondaire {
    background: #fff;
    color: #0f4c3a;
  }
  .lien {
    min-height: 44px;
    border: 0;
    background: none;
    color: #0f4c3a;
    font: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .message-erreur {
    margin: 0;
    padding: 8px 12px;
    border-radius: 12px;
    background: #ffe3ee;
    color: #2a0d18;
    font-weight: 700;
  }
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid #ff8fb8;
    outline-offset: 2px;
  }
</style>

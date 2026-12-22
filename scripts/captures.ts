// Les captures envoyées depuis l'appli (DEC-28), lues par la tâche planifiée avec le compte robot.
//   npm run captures -- telecharger                          → range les captures en attente dans captures-a-lire/
//   npm run captures -- noter <chemin> <etat> [motif] [ids]   → note ce qu'on en a fait (ids : a-…,a-…)
// Variables : ROBOT_EMAIL et ROBOT_MOT_DE_PASSE. Le robot ne peut ni lire ni modifier la table sorties.

import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_CLE_PUBLIQUE, SUPABASE_URL } from "../src/lib/base.ts";

export const ETATS = ["publiee", "a_revoir", "ecartee", "illisible"] as const;
export type Etat = (typeof ETATS)[number];
const DOSSIER = "captures-a-lire";

/** Un nom de fichier du stockage (cheminPour : uuid.ext), jamais un chemin qui sortirait de captures-a-lire/. */
export const nomDeFichier = (chemin: string) => /^[a-z0-9-]+\.[a-z0-9]{1,5}$/i.test(chemin);

/** Lit « noter <chemin> <etat> [motif] [ids] » ; lève une erreur lisible si c'est incomplet. */
export function note(args: string[]) {
  const [chemin, etat, motif, ids] = args;
  if (chemin && !nomDeFichier(chemin)) throw new Error(`chemin invalide : ${chemin}`);
  if (!chemin || !ETATS.includes(etat as Etat)) throw new Error(`usage : noter <chemin> <${ETATS.join("|")}> [motif] [ids]`);
  const sortieIds = ids ? ids.split(",").filter(Boolean) : [];
  if (sortieIds.some((id) => !id.startsWith("a-"))) throw new Error("les ids de sortie commencent par a-");
  if ((etat === "publiee" || etat === "a_revoir") && sortieIds.length === 0) throw new Error(`${etat} : donne les ids des sorties créées`);
  if (etat !== "publiee" && !motif) throw new Error(`${etat} : donne un motif`);
  return { chemin, etat: etat as Etat, motif: motif || null, sortieIds };
}

/** Une capture publiée ou écartée n'a plus besoin de son image ; à revoir ou illisible, la gérante la regarde. */
export const imageASupprimer = (etat: Etat) => etat === "publiee" || etat === "ecartee";

async function connecter() {
  const email = process.env.ROBOT_EMAIL;
  const password = process.env.ROBOT_MOT_DE_PASSE;
  if (!email || !password) throw new Error("ROBOT_EMAIL et ROBOT_MOT_DE_PASSE manquent");
  const base = createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE, { auth: { persistSession: false } });
  const { error } = await base.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Connexion du robot refusée (${error.message})`);
  return base;
}

async function telecharger() {
  const base = await connecter();
  const { data, error } = await base.from("captures").select("chemin, envoyeeLe").eq("etat", "en_attente").order("envoyeeLe");
  if (error) throw new Error(`Lecture des captures refusée (${error.message})`);
  await mkdir(DOSSIER, { recursive: true });
  for (const c of data) {
    if (!nomDeFichier(c.chemin)) {
      console.warn(`${c.chemin} : chemin invalide, ignoré`);
      continue;
    }
    const { data: image, error: e } = await base.storage.from("captures").download(c.chemin);
    if (e) {
      console.warn(`${c.chemin} : image introuvable (${e.message})`);
      continue;
    }
    await writeFile(`${DOSSIER}/${c.chemin}`, Buffer.from(await image.arrayBuffer()));
    console.log(`${DOSSIER}/${c.chemin}  (envoyée le ${c.envoyeeLe})`);
  }
  console.log(`${data.length} capture(s) en attente`);
}

async function noter(args: string[]) {
  const n = note(args);
  const base = await connecter();
  const { data, error } = await base.from("captures").update({ etat: n.etat, motif: n.motif, sortieIds: n.sortieIds }).eq("chemin", n.chemin).select("chemin");
  if (error) throw new Error(`Note refusée (${error.message})`);
  // Un chemin mal tapé ne touche aucune ligne sans erreur : on s'arrête avant de supprimer l'image.
  if (!data.length) throw new Error(`${n.chemin} : aucune capture à ce nom`);
  if (imageASupprimer(n.etat)) {
    const { error: e } = await base.storage.from("captures").remove([n.chemin]);
    if (e) console.warn(`${n.chemin} : image non supprimée (${e.message})`);
  }
  console.log(`${n.chemin} : ${n.etat}`);
}

if (import.meta.main) {
  const [commande, ...args] = process.argv.slice(2);
  (commande === "telecharger" ? telecharger() : commande === "noter" ? noter(args) : Promise.reject(new Error("commande : telecharger ou noter")))
    .catch((e) => {
      console.error(e.message ?? e);
      process.exit(1);
    });
}

// La base des sorties (DEC-26). L'URL et la clé publiable sont faites pour être visibles :
// ce sont les règles de la base (supabase/schema.sql) qui protègent l'écriture.
export const SUPABASE_URL = "https://buvibipgjenyygwrhvvc.supabase.co";
export const SUPABASE_CLE_PUBLIQUE = "sb_publishable_KZ-KMO_tuBYc74ppvKFvmQ_PSUyaEGh";

// Supabase ne renvoie que 1 000 lignes par requête : au-delà, la table se lit page par page (DEC-46, 1 234 lieux).
export const TAILLE_PAGE = 1000;

/** Toutes les lignes d'une requête, page par page. `page` doit trier sur une colonne unique, sinon des lignes sautent. */
export async function toutLire<T>(
  page: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<{ data: T[] | null; error: unknown }> {
  const tout: T[] = [];
  for (let de = 0; ; de += TAILLE_PAGE) {
    const { data, error } = await page(de, de + TAILLE_PAGE - 1);
    if (error) return { data: null, error };
    tout.push(...(data ?? []));
    if (!data || data.length < TAILLE_PAGE) return { data: tout, error: null };
  }
}

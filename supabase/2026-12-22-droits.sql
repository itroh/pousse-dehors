-- Revue de sécurité du 2026-12-22. À coller une fois dans Supabase > SQL Editor.
-- Supabase donne par défaut tous les droits sur les tables de public aux rôles anon et authenticated :
-- un « grant update (colonnes) » n'y retire rien. On repart de zéro, puis on ne rend que ce qui sert.
-- Les règles (RLS) restent la vraie barrière ; ceci est une seconde ligne si une règle venait à manquer.

revoke all on public.sorties, public.lieux, public.captures, public.envois from anon, authenticated;

grant select on public.sorties to anon, authenticated;
grant update (statut, corrige) on public.sorties to authenticated;
grant select on public.lieux to anon, authenticated;
grant update ("horairesManuels") on public.lieux to authenticated;
grant select, insert, update, delete on public.captures to authenticated;
grant insert on public.envois to authenticated;

-- Le chemin d'une capture n'est qu'un nom de fichier (cheminPour : uuid.ext) : la tâche l'écrit dans
-- captures-a-lire/, et « ../.github/… » en ferait sortir (même règle dans scripts/captures.ts, nomDeFichier).
alter table public.captures add constraint chemin_nom_de_fichier check (chemin ~* '^[a-z0-9-]+\.[a-z0-9]{1,5}$');

-- Le stockage des captures n'accepte que des images de 20 Mo au plus.
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = array['image/*'] where id = 'captures';

-- Pour vérifier : chaque table ne doit plus montrer que les droits ci-dessus pour anon et authenticated.
-- select table_name, grantee, privilege_type from information_schema.role_table_grants
--   where table_schema = 'public' and grantee in ('anon', 'authenticated') order by 1, 2;

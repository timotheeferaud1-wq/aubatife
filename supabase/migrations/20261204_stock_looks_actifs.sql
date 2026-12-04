-- Déjà appliquée sur le projet Supabase lnrmumgfnlgoemlsxaec le 04/12/2026 (copie pour l'historique).
alter table public.produits add column if not exists stock jsonb not null default '{}'::jsonb;
alter table public.produits add column if not exists sur_commande boolean not null default true;
alter table public.looks add column if not exists actif boolean not null default true;
drop policy if exists "lecture publique" on public.looks;
create policy "lecture publique looks actifs" on public.looks for select using (actif);
insert into public.categories (id, nom, parent_id, ordre) values
  ('chemises', 'Chemises', 'hauts', 2), ('trousses', 'Trousses', 'accessoires', 2)
on conflict (id) do nothing;
create or replace function public.decrementer_stock(p_slug text, p_taille text, p_quantite int)
returns void language sql security definer set search_path = public as $$
  update produits
     set stock = jsonb_set(stock, array[p_taille], to_jsonb(greatest(0, (stock->>p_taille)::int - p_quantite)))
   where slug = p_slug and stock ? p_taille;
$$;
revoke all on function public.decrementer_stock(text, text, int) from public, anon, authenticated;

-- Lecture publique du catalogue (les politiques RLS filtrent produits et looks actifs)
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.produits, public.produit_images, public.looks, public.look_points, public.profils, public.profil_poses to anon, authenticated;

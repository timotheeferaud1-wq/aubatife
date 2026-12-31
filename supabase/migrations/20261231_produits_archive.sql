-- Produit archivé : absent du site (actif=false) et de l'admin, mais gardé en base pour pouvoir le ressortir.
alter table public.produits add column if not exists archive boolean not null default false;

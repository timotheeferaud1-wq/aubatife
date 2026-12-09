-- Déjà appliquée sur le projet Supabase lnrmumgfnlgoemlsxaec le 09/12/2026.
-- Abonnés à la lettre de l'atelier (pied de page, inscription, espace client). Copie dans Brevo (liste newsletter).
create table if not exists public.abonnes_newsletter (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  prenom text,
  source text not null default 'pied_de_page' check (source in ('pied_de_page', 'inscription', 'espace_client', 'commande')),
  client_id uuid references public.clients(id) on delete set null,
  abonne boolean not null default true,
  abonne_le timestamptz not null default now(),
  desabonne_le timestamptz,
  created_at timestamptz not null default now()
);

-- Ajouts au panier : un événement par clic sur « Ajouter au panier » (fiche produit ou look)
create table if not exists public.evenements_panier (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  slug text not null,
  taille text,
  quantite int not null default 1 check (quantite between 1 and 50),
  source text not null default 'fiche' check (source in ('fiche', 'look')),
  visiteur text,
  client_id uuid references public.clients(id) on delete set null
);
create index if not exists evenements_panier_date on public.evenements_panier (created_at desc);
create index if not exists evenements_panier_slug on public.evenements_panier (slug);

alter table public.abonnes_newsletter enable row level security;
alter table public.evenements_panier enable row level security;
grant select, insert, update, delete on public.abonnes_newsletter, public.evenements_panier to service_role;
grant usage, select on all sequences in schema public to service_role;

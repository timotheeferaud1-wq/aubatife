-- Déjà appliquée sur le projet Supabase lnrmumgfnlgoemlsxaec le 09/12/2026.
-- Visites mesurées par le site (sans cookie : visiteur = empreinte du jour, non réversible)
create table if not exists public.visites (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  jour date not null default ((now() at time zone 'Europe/Paris')::date),
  chemin text not null,
  referent text,
  appareil text check (appareil in ('mobile', 'ordinateur', 'tablette')),
  pays text,
  ville text,
  visiteur text
);
create index if not exists visites_jour on public.visites (jour);

-- Historique importé de Vercel Web Analytics (5 au 9 décembre 2026)
create table if not exists public.visites_historique (
  jour date primary key,
  visiteurs int not null default 0,
  pages_vues int not null default 0,
  pages jsonb not null default '{}'::jsonb,
  referents jsonb not null default '{}'::jsonb,
  appareils jsonb not null default '{}'::jsonb,
  pays jsonb not null default '{}'::jsonb,
  source text not null default 'vercel'
);

-- « Le mot de l'atelier » rédigé par l'IA, gardé un jour
create table if not exists public.mots_atelier (
  cle text primary key,
  contenu jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.visites enable row level security;
alter table public.visites_historique enable row level security;
alter table public.mots_atelier enable row level security;
grant select, insert, update, delete on public.visites, public.visites_historique, public.mots_atelier to service_role;
grant usage, select on all sequences in schema public to service_role;

create or replace view public.v_visites_jour with (security_invoker = true) as
  select jour, count(distinct visiteur)::int as visiteurs, count(*)::int as pages_vues from public.visites group by jour;
create or replace view public.v_visites_pages with (security_invoker = true) as
  select jour, chemin, count(*)::int as vues from public.visites group by jour, chemin;
create or replace view public.v_visites_referents with (security_invoker = true) as
  select jour, referent, count(distinct visiteur)::int as visiteurs from public.visites where referent is not null group by jour, referent;
create or replace view public.v_visites_appareils with (security_invoker = true) as
  select jour, appareil, count(distinct visiteur)::int as visiteurs from public.visites where appareil is not null group by jour, appareil;
create or replace view public.v_visites_lieux with (security_invoker = true) as
  select jour, pays, ville, count(distinct visiteur)::int as visiteurs from public.visites group by jour, pays, ville;
revoke all on public.v_visites_jour, public.v_visites_pages, public.v_visites_referents, public.v_visites_appareils, public.v_visites_lieux from anon, authenticated;
grant select on public.v_visites_jour, public.v_visites_pages, public.v_visites_referents, public.v_visites_appareils, public.v_visites_lieux to service_role;

-- Commandes, abonnements et paniers de test : gardés, mais exclus des statistiques
alter table public.commandes add column if not exists est_test boolean not null default false;
alter table public.abonnes_newsletter add column if not exists est_test boolean not null default false;
alter table public.evenements_panier add column if not exists est_test boolean not null default false;

-- Favoris des comptes clients (les visiteurs sans compte les gardent dans leur navigateur)
create table if not exists public.favoris (
  client_id uuid not null references public.clients(id) on delete cascade,
  slug text not null,
  created_at timestamptz not null default now(),
  primary key (client_id, slug)
);
-- Chaque cœur ajouté ou retiré, pour le tableau de bord (avec ou sans compte)
create table if not exists public.evenements_favoris (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  slug text not null,
  action text not null check (action in ('ajout', 'retrait')),
  client_id uuid references public.clients(id) on delete set null,
  est_test boolean not null default false
);
create index if not exists evenements_favoris_date on public.evenements_favoris (created_at desc);
alter table public.favoris enable row level security;
alter table public.evenements_favoris enable row level security;
grant select, insert, update, delete on public.favoris, public.evenements_favoris to service_role;

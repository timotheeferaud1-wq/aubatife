-- Déjà appliquée sur le projet Supabase lnrmumgfnlgoemlsxaec le 05/12/2026.
-- Comptes clients, adresse détaillée, suivi des commandes (Kanban). Uniquement des ajouts.

-- Clients : un compte par adresse e-mail, créé automatiquement à la première demande de commande
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  prenom text,
  nom text,
  telephone text,
  adresse_rue text,
  adresse_complement text,
  code_postal text,
  ville text,
  mot_de_passe_hash text,
  email_verifie_le timestamptz,
  actif boolean not null default true,
  desactive_le timestamptz,
  desactive_par text check (desactive_par in ('client', 'admin')),
  echecs_connexion int not null default 0,
  bloque_jusqua timestamptz,
  derniere_connexion timestamptz,
  created_at timestamptz not null default now()
);

-- Codes envoyés par e-mail (vérification, mot de passe oublié) : seul leur empreinte est gardée
create table if not exists public.codes_verification (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.clients(id) on delete cascade,
  code_hash text not null,
  expire_le timestamptz not null,
  tentatives int not null default 0,
  utilise boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists codes_verification_client on public.codes_verification (client_id, created_at desc);

-- Sessions de l'espace client (cookie HttpOnly) : seul l'empreinte du jeton est gardée
create table if not exists public.sessions_clients (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.clients(id) on delete cascade,
  jeton_hash text not null unique,
  expire_le timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_clients_client on public.sessions_clients (client_id);

-- Ces tables ne sont lues que par le serveur (clé secrète) : RLS activée, aucune politique publique
alter table public.clients enable row level security;
alter table public.codes_verification enable row level security;
alter table public.sessions_clients enable row level security;
grant select, insert, update, delete on public.clients, public.codes_verification, public.sessions_clients to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Commandes : client, adresse détaillée, échéances et suivi colis
alter table public.commandes
  add column if not exists client_id uuid references public.clients(id) on delete set null,
  add column if not exists prenom text,
  add column if not exists nom_famille text,
  add column if not exists adresse_rue text,
  add column if not exists adresse_complement text,
  add column if not exists code_postal text,
  add column if not exists ville text,
  add column if not exists date_echeance date,
  add column if not exists date_livraison_prevue date,
  add column if not exists numero_suivi text,
  add column if not exists transporteur text,
  add column if not exists validee_le timestamptz,
  add column if not exists expediee_le timestamptz,
  add column if not exists livree_le timestamptz,
  add column if not exists note_atelier text;
create index if not exists commandes_client on public.commandes (client_id);
create index if not exists commandes_email on public.commandes (lower(email));

-- Échéances des demandes déjà reçues : couture en 1 semaine, livraison en 2 semaines
update public.commandes
   set date_echeance = coalesce(date_echeance, (created_at at time zone 'Europe/Paris')::date + 7),
       date_livraison_prevue = coalesce(date_livraison_prevue, (created_at at time zone 'Europe/Paris')::date + 14);

-- Comptes pour les demandes reçues avant la création des comptes, et rattachement
insert into public.clients (email, created_at)
select lower(email), min(created_at) from public.commandes group by lower(email)
on conflict (email) do nothing;
update public.commandes c set client_id = k.id from public.clients k where c.client_id is null and lower(c.email) = k.email;

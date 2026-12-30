-- Notifications push de l'admin : appareils abonnés et clé d'envoi (générée par le site). Accès serveur uniquement.
create table if not exists public.push_cles (
  id int primary key default 1 check (id = 1),
  publique text not null, privee text not null, created_at timestamptz not null default now());
create table if not exists public.push_abonnements (
  endpoint text primary key,
  p256dh text not null, auth text not null,
  canaux text[] not null default array['ventes','chaud','attentes'],
  appareil text, created_at timestamptz not null default now());
alter table public.push_cles enable row level security;
alter table public.push_abonnements enable row level security;
revoke all on public.push_cles, public.push_abonnements from anon, authenticated;
grant all on public.push_cles, public.push_abonnements to service_role;

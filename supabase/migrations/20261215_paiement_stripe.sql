-- Paiement en ligne Stripe Checkout. Uniquement des ajouts.
-- Nouvelles étapes : attente_paiement (sur la page Stripe) et abandonnee (paiement non abouti, stock rendu).
alter table public.commandes
  add column if not exists mode_paiement text,
  add column if not exists stripe_session_id text,
  add column if not exists stripe_payment_intent text,
  add column if not exists payee_le timestamptz;

create unique index if not exists commandes_stripe_session on public.commandes (stripe_session_id) where stripe_session_id is not null;

-- Si une contrainte limitait les valeurs de statut, elle accepte désormais les deux nouvelles étapes.
do $$
declare c record;
begin
  for c in
    select con.conname from pg_constraint con
    join pg_class t on t.oid = con.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'commandes' and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%statut%'
  loop
    execute format('alter table public.commandes drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.commandes add constraint commandes_statut_check
  check (statut in ('attente_paiement', 'abandonnee', 'nouvelle', 'payee', 'expediee', 'livree', 'annulee'));

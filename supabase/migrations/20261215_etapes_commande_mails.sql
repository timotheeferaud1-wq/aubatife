-- Étape « en cours de création » et suivi des mails envoyés à chaque étape. Uniquement des ajouts.
alter table public.commandes
  add column if not exists preparation_le timestamptz,
  add column if not exists mail_preparation_le timestamptz,
  add column if not exists mail_expedition_le timestamptz,
  add column if not exists avis_envoye_le timestamptz;

alter table public.commandes drop constraint if exists commandes_statut_check;
alter table public.commandes add constraint commandes_statut_check
  check (statut in ('attente_paiement', 'abandonnee', 'nouvelle', 'payee', 'preparation', 'expediee', 'livree', 'annulee'));

-- Sur mesure : la cliente envoie ses mesures sans payer, l'atelier valide et fixe le prix,
-- puis elle paie par un lien privé (/sur-mesure/<jeton>). Une fois payée, la commande passe « payee »
-- et arrive dans le kanban comme les autres. Uniquement des ajouts.
alter table public.commandes
  add column if not exists sur_mesure jsonb,
  add column if not exists jeton_paiement text,
  add column if not exists sur_mesure_validee_le timestamptz,
  add column if not exists sur_mesure_message text;

create unique index if not exists commandes_jeton_paiement on public.commandes (jeton_paiement) where jeton_paiement is not null;

alter table public.commandes drop constraint if exists commandes_statut_check;
alter table public.commandes add constraint commandes_statut_check
  check (statut in ('attente_paiement', 'abandonnee', 'nouvelle', 'payee', 'preparation', 'expediee', 'livree', 'annulee',
                    'sur_mesure_a_valider', 'sur_mesure_precision', 'sur_mesure_refusee'));

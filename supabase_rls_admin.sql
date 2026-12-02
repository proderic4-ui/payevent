-- ============================================================================
-- PayEvent — Règles de sécurité Supabase (PostgreSQL RLS)
-- À exécuter dans Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Table des demandes de retrait (si non créée)
CREATE TABLE IF NOT EXISTS public.withdrawals (
  id text PRIMARY KEY,
  event_id text,
  event_title text,
  promoter_id text NOT NULL,
  promoter_name text NOT NULL,
  telephone text NOT NULL,
  operateur text NOT NULL,
  montant numeric NOT NULL CHECK (montant > 0),
  statut text NOT NULL DEFAULT 'en_attente',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Droits de base pour les rôles PostgREST (RLS contrôle ensuite chaque ligne)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.candidates TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.withdrawals TO anon, authenticated;

-- 3. Activer Row Level Security sur toutes les tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;

-- 4. Fonction de vérification stricte de l'administrateur unique PayEvent
CREATE OR REPLACE FUNCTION public.is_payevent_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'payevent228@gmail.com'
    AND EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = auth.uid()
        AND lower(coalesce(u.email, '')) = 'payevent228@gmail.com'
        AND u.email_confirmed_at IS NOT NULL
    );
$$;

-- 5. Nettoyer d'éventuelles anciennes politiques
DROP POLICY IF EXISTS "Admin full access users" ON public.users;
DROP POLICY IF EXISTS "Public register pending user" ON public.users;
DROP POLICY IF EXISTS "User read own profile" ON public.users;

DROP POLICY IF EXISTS "Admin full access events" ON public.events;
DROP POLICY IF EXISTS "Public read active events" ON public.events;
DROP POLICY IF EXISTS "Promoter insert pending event" ON public.events;
DROP POLICY IF EXISTS "Public sync event counters on payment" ON public.events;

DROP POLICY IF EXISTS "Admin full access candidates" ON public.candidates;
DROP POLICY IF EXISTS "Public read candidates of active events" ON public.candidates;
DROP POLICY IF EXISTS "Promoter insert candidates" ON public.candidates;
DROP POLICY IF EXISTS "Public increment candidate votes" ON public.candidates;

DROP POLICY IF EXISTS "Admin full access transactions" ON public.transactions;
DROP POLICY IF EXISTS "Public insert transactions" ON public.transactions;
DROP POLICY IF EXISTS "User read own transactions" ON public.transactions;

DROP POLICY IF EXISTS "Admin full access withdrawals" ON public.withdrawals;
DROP POLICY IF EXISTS "Promoter insert pending withdrawal" ON public.withdrawals;
DROP POLICY IF EXISTS "Promoter read own withdrawals" ON public.withdrawals;

-- ============================================================================
-- POLITIQUES TABLE : users
-- ============================================================================
-- Seul payevent228@gmail.com (email vérifié) peut lire tous les utilisateurs, approuver, bloquer ou supprimer
CREATE POLICY "Admin full access users"
  ON public.users
  FOR ALL
  TO authenticated
  USING (public.is_payevent_admin())
  WITH CHECK (public.is_payevent_admin());

-- Un visiteur/utilisateur peut s'inscrire uniquement en statut 'en_attente'
CREATE POLICY "Public register pending user"
  ON public.users
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (statut = 'en_attente');

-- Un utilisateur connecté peut consulter son propre profil
CREATE POLICY "User read own profile"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ============================================================================
-- POLITIQUES TABLE : events
-- ============================================================================
-- Seul l'admin payevent228@gmail.com a un accès total (lecture brouillons/en attente, édition, activation, clôture, suppression)
CREATE POLICY "Admin full access events"
  ON public.events
  FOR ALL
  TO authenticated
  USING (public.is_payevent_admin())
  WITH CHECK (public.is_payevent_admin());

-- Le public voit les événements actifs ou clôturés (et un promoteur voit ses propres événements)
CREATE POLICY "Public read active events"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (
    statut IN ('actif', 'cloturee')
    OR promoter_id = auth.uid()::text
  );

-- Création d'un événement par un promoteur forcée en 'en_attente'
CREATE POLICY "Promoter insert pending event"
  ON public.events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (statut = 'en_attente');

-- Mise à jour des compteurs (collecte / donateurs / ticket_tiers) lors d'un paiement sur un événement actif
CREATE POLICY "Public sync event counters on payment"
  ON public.events
  FOR UPDATE
  TO anon, authenticated
  USING (statut = 'actif')
  WITH CHECK (statut = 'actif');

-- ============================================================================
-- POLITIQUES TABLE : candidates
-- ============================================================================
CREATE POLICY "Admin full access candidates"
  ON public.candidates
  FOR ALL
  TO authenticated
  USING (public.is_payevent_admin())
  WITH CHECK (public.is_payevent_admin());

CREATE POLICY "Public read candidates of active events"
  ON public.candidates
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = candidates.event_id
      AND (e.statut IN ('actif', 'cloturee') OR e.promoter_id = auth.uid()::text)
    )
  );

CREATE POLICY "Promoter insert candidates"
  ON public.candidates
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = candidates.event_id
      AND e.statut IN ('en_attente', 'actif')
    )
  );

CREATE POLICY "Public increment candidate votes"
  ON public.candidates
  FOR UPDATE
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = candidates.event_id AND e.statut = 'actif'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = candidates.event_id AND e.statut = 'actif'
    )
  );

-- ============================================================================
-- POLITIQUES TABLE : transactions
-- ============================================================================
-- Seul l'admin payevent228@gmail.com voit et gère tout l'historique financier global
CREATE POLICY "Admin full access transactions"
  ON public.transactions
  FOR ALL
  TO authenticated
  USING (public.is_payevent_admin())
  WITH CHECK (public.is_payevent_admin());

-- Les participants peuvent enregistrer un paiement
CREATE POLICY "Public insert transactions"
  ON public.transactions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (statut = 'paye' AND montant > 0);

-- Un utilisateur connecté peut voir les transactions liées à ses propres événements ou à son compte
CREATE POLICY "User read own transactions"
  ON public.transactions
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = transactions.event_id AND e.promoter_id = auth.uid()::text
    )
  );

-- ============================================================================
-- POLITIQUES TABLE : withdrawals
-- ============================================================================
-- Seul l'admin payevent228@gmail.com peut valider ou refuser une demande de retrait
CREATE POLICY "Admin full access withdrawals"
  ON public.withdrawals
  FOR ALL
  TO authenticated
  USING (public.is_payevent_admin())
  WITH CHECK (public.is_payevent_admin());

CREATE POLICY "Promoter insert pending withdrawal"
  ON public.withdrawals
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (statut = 'en_attente' AND montant > 0);

CREATE POLICY "Promoter read own withdrawals"
  ON public.withdrawals
  FOR SELECT
  TO authenticated
  USING (promoter_id = auth.uid()::text);

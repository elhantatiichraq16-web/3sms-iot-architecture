-- =====================================================
-- Migration : fusion commandes_fournisseur → commandes
-- Exécuter dans : supabase.com → SQL Editor
-- =====================================================

-- 1. Ajouter les colonnes manquantes dans commandes
ALTER TABLE commandes
  ADD COLUMN IF NOT EXISTS date_reception  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS nom_produit     TEXT,
  ADD COLUMN IF NOT EXISTS message_alerte  TEXT;

-- 2. Supprimer la table en doublon
DROP TABLE IF EXISTS commandes_fournisseur;

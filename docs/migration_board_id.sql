-- Ajouter le champ board_id à la table mesures_iot
-- Executer dans : supabase.com/dashboard/project/gaohrhmvmggnqvjzfble/sql/new

ALTER TABLE mesures_iot ADD COLUMN IF NOT EXISTS board_id INTEGER DEFAULT 1;

-- Mettre à jour les anciennes mesures
UPDATE mesures_iot SET board_id = 1 WHERE board_id IS NULL;

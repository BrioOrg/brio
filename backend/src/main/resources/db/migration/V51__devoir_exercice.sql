-- Standalone homework points to a private, immutable course or written exercise instance.
ALTER TABLE devoirs.devoirs DROP CONSTRAINT devoirs_source_type_check;
ALTER TABLE devoirs.devoirs ADD CONSTRAINT devoirs_source_type_check
    CHECK (source_type IN ('cours', 'chapitre', 'exercice', 'papier', 'redige'));
ALTER TABLE devoirs.devoirs ADD COLUMN exercice_revue_id UUID
    CHECK (exercice_revue_id IS NULL OR source_type = 'redige');

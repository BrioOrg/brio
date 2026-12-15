-- Modèle des devoirs : une tâche par devoir (ADR 0056 §1, §2, §8). Passe après V52.

-- §1. La nature d'un devoir, et les sections visées par une lecture (figées à la création).
ALTER TABLE devoirs.devoirs
    ADD COLUMN nature VARCHAR(10)
        CHECK (nature IN ('exercice', 'lecture', 'rendu', 'consigne')),
    ADD COLUMN section_cles TEXT[];

UPDATE devoirs.devoirs SET nature = CASE
    WHEN source_type IN ('papier', 'redige') THEN 'rendu'
    WHEN source_type IN ('cours', 'exercice') THEN 'exercice'
    ELSE NULL END;                              -- 'chapitre' : ancien, nature nulle

-- 'aucune' : une consigne libre ne vise rien.
ALTER TABLE devoirs.devoirs DROP CONSTRAINT devoirs_source_type_check;
ALTER TABLE devoirs.devoirs ADD CONSTRAINT devoirs_source_type_check
    CHECK (source_type IN ('cours', 'chapitre', 'exercice', 'papier', 'redige', 'aucune'));
ALTER TABLE devoirs.devoirs ADD CONSTRAINT devoirs_nature_requise
    CHECK (nature IS NOT NULL OR source_type = 'chapitre');
ALTER TABLE devoirs.devoirs ALTER COLUMN source_ref DROP NOT NULL;  -- 'consigne'

CREATE INDEX idx_devoirs_lecture_cours ON devoirs.devoirs (source_ref) WHERE nature = 'lecture';

-- §1. Les sections lues pour un devoir « lecture », comme rendu_exercices pour un devoir
-- « exercice » : le rendu passe à « rendu » quand toutes les sections visées sont lues.
CREATE TABLE devoirs.rendu_sections (
    rendu_id     UUID NOT NULL REFERENCES devoirs.rendus (id) ON DELETE CASCADE,
    section_cle  TEXT NOT NULL,
    lu_at        TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (rendu_id, section_cle)
);

-- §2. La coche privée de l'élève : séparée des rendus, jamais lue par l'enseignant.
CREATE TABLE devoirs.coches (
    devoir_id UUID NOT NULL REFERENCES devoirs.devoirs (id) ON DELETE CASCADE,
    eleve_id  UUID NOT NULL,                     -- identite.comptes (élève), par id
    coche_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (devoir_id, eleve_id)
);
CREATE INDEX idx_coches_eleve_id ON devoirs.coches (eleve_id);

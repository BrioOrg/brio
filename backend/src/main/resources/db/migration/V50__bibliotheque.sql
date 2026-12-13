CREATE TABLE contenu.bibliotheque (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auteur_id UUID NOT NULL,
    titre VARCHAR(160) NOT NULL,
    niveau_code VARCHAR(16) NOT NULL REFERENCES contenu.niveaux(code),
    matiere_code VARCHAR(64) NOT NULL REFERENCES contenu.matieres(code),
    block JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    archive BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX bibliotheque_auteur ON contenu.bibliotheque (auteur_id, updated_at DESC) WHERE NOT archive;

-- Copy teacher draft blocks without changing their identity or linking them implicitly.
-- Published content is never a source here: it has already lost its answer keys.
INSERT INTO contenu.bibliotheque (auteur_id, titre, niveau_code, matiere_code, block, created_at, updated_at)
SELECT c.auteur_id, left(coalesce(nullif(trim(b->>'prompt'), ''), c.titre), 160),
       c.niveau_code, c.matiere_code, b, c.created_at, c.updated_at
FROM contenu.cours c
CROSS JOIN LATERAL jsonb_path_query(c.brouillon_content, '$.sections[*].blocks[*] ? (@.type == "exercise")') b
WHERE c.statut <> 'archive' AND jsonb_typeof(b->'id') = 'string'
  AND b->>'exerciseType' IN ('multiple-choice', 'short-answer', 'numeric', 'fill-blank', 'paper');

ALTER TABLE contenu.cours ADD COLUMN devoir_seul BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE exercices.rediges_definitions ADD COLUMN bibliotheque BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE exercices.rediges_definitions ADD COLUMN remplace BOOLEAN NOT NULL DEFAULT false;

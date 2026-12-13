-- Authoring choices are independent of the courses currently published by Brio.
INSERT INTO contenu.matieres (code, libelle) VALUES
    ('francais', 'Français'),
    ('histoire-geographie', 'Histoire-géographie'),
    ('emc', 'Enseignement moral et civique'),
    ('anglais', 'Anglais'),
    ('allemand', 'Allemand'),
    ('espagnol', 'Espagnol'),
    ('italien', 'Italien'),
    ('physique-chimie', 'Physique-chimie'),
    ('svt', 'Sciences de la vie et de la Terre'),
    ('technologie', 'Technologie'),
    ('arts-plastiques', 'Arts plastiques'),
    ('education-musicale', 'Éducation musicale'),
    ('eps', 'Éducation physique et sportive')
ON CONFLICT (code) DO NOTHING;

-- No backfill. Authored content does not establish a teaching preference.
CREATE TABLE identite.enseignant_matieres (
    compte_id UUID NOT NULL REFERENCES identite.comptes(id) ON DELETE CASCADE,
    matiere_code VARCHAR(64) NOT NULL,
    PRIMARY KEY (compte_id, matiere_code)
);

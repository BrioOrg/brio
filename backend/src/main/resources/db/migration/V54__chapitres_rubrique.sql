-- Heading a chapter is listed under in the catalogue: Lire, Langue, Écrire (ADR 0064).
-- Null for a subject whose chapters are a single list, such as maths.
ALTER TABLE contenu.chapitres ADD COLUMN rubrique TEXT;

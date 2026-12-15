-- Retrait du mode contrôle (ADR 0056 §6, remplace l'ADR 0025).
-- Les contrôles existants deviennent des devoirs maison : le tuteur n'est plus coupé, et la
-- correction différée (correction_visible_at) reste telle quelle. La colonne type, et avec elle la
-- contrainte devoirs_type_check (V28, V30), disparaît ensuite.
UPDATE devoirs.devoirs SET type = 'devoir_maison' WHERE type = 'controle';
ALTER TABLE devoirs.devoirs DROP COLUMN type;

package fr.brio.contenu;

import fr.brio.contenu.api.ExerciceDevoirApi;
import fr.brio.identite.api.EnseignantContexteQuery;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class PublicationDevoir implements ExerciceDevoirApi {
    private final BibliothequeService bibliotheque;
    private final CoursEditionService edition;
    private final EnseignantContexteQuery enseignants;

    PublicationDevoir(BibliothequeService bibliotheque, CoursEditionService edition, EnseignantContexteQuery enseignants) {
        this.bibliotheque = bibliotheque;
        this.edition = edition;
        this.enseignants = enseignants;
    }

    @Override
    @Transactional
    public Instance publier(UUID enseignantId, UUID classeId, UUID exerciceId) {
        var etablissement = enseignants.etablissementDeLaClasse(classeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var item = bibliotheque.charger(enseignantId, exerciceId, false);
        return edition.publierDevoir(enseignantId, etablissement, classeId, item);
    }
}

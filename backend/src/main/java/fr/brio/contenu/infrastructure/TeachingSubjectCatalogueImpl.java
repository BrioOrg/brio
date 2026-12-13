package fr.brio.contenu.infrastructure;

import fr.brio.identite.api.TeachingSubjectCatalogue;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
class TeachingSubjectCatalogueImpl implements TeachingSubjectCatalogue {
    private final MatiereRepository subjects;

    TeachingSubjectCatalogueImpl(MatiereRepository subjects) {
        this.subjects = subjects;
    }

    @Override
    public boolean containsAll(Set<String> codes) {
        return codes.isEmpty() || subjects.findAllById(codes).size() == codes.size();
    }
}

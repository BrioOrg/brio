package fr.brio.exercices.rediges;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import fr.brio.contenu.api.PublicationRedigee;
import fr.brio.exercices.rediges.ExercicesRedigesContrats.EcritureExerciceRedige;
import jakarta.validation.Validator;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
class PublicationRedigeeImpl implements PublicationRedigee {
    private final ExercicesRedigesService service;
    private final ExercicesRedigesRepository repository;
    private final ObjectMapper mapper;
    private final Validator validator;

    PublicationRedigeeImpl(ExercicesRedigesService service, ExercicesRedigesRepository repository,
                           ObjectMapper mapper, Validator validator) {
        this.service = service;
        this.repository = repository;
        this.mapper = mapper;
        this.validator = validator;
    }

    @Override
    public void valider(String titre, ObjectNode block) {
        var entree = lire(UUID.randomUUID(), titre, block);
        ExercicesRedigesService.brouillon(UUID.randomUUID(), 1, null, entree);
    }

    private EcritureExerciceRedige lire(UUID coursId, String titre, ObjectNode block) {
        var champs = block.deepCopy();
        champs.remove(List.of("type", "id", "echeance"));
        champs.put("coursId", coursId.toString()).put("titre", titre);
        try {
            var entree = mapper.treeToValue(champs, EcritureExerciceRedige.class);
            if (entree.modeCorrection() != null && validator.validate(entree).isEmpty()) {
                return entree;
            }
        } catch (JsonProcessingException e) {
            // Keep correction fields out of error responses.
        }
        throw new ExerciceRedigeException(HttpStatus.UNPROCESSABLE_ENTITY,
                "EXERCICE_INVALIDE", "Vérifiez les champs de l’exercice.");
    }

    @Override
    public void remplacer(UUID coursId) {
        repository.remplacer(coursId);
    }

    @Override
    public UUID publier(UUID auteurId, UUID coursId, String titre, ObjectNode block) {
        var definition = service.creer(auteurId, lire(coursId, titre, block));
        repository.marquerBibliotheque(definition.id());
        return service.publier(definition.id(), auteurId).id();
    }
}

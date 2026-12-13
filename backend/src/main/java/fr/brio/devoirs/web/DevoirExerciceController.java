package fr.brio.devoirs.web;

import fr.brio.devoirs.DevoirExerciceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DevoirExerciceController {

    private final DevoirExerciceService service;

    DevoirExerciceController(DevoirExerciceService service) {
        this.service = service;
    }

    record AssignerExerciceRequest(
            @NotNull UUID classeId,
            @NotNull UUID exerciceId,
            @NotBlank @Size(max = 300) String titre,
            @Size(max = 4000) String consigne,
            @NotNull @Future Instant echeanceAt) {}

    @PostMapping("/api/prof/devoirs/exercice")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, UUID> assigner(@Valid @RequestBody AssignerExerciceRequest req, Authentication auth) {
        UUID id = service.assigner(
                UUID.fromString(auth.getName()), req.classeId(), req.exerciceId(),
                req.titre(), req.consigne(), req.echeanceAt());
        return Map.of("id", id);
    }

    @PostMapping("/api/devoirs/{id}/auto-evaluation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void terminerSurPapier(@PathVariable UUID id, Authentication auth) {
        service.terminerSurPapier(UUID.fromString(auth.getName()), id);
    }
}

package fr.brio.devoirs.web;

import fr.brio.devoirs.DevoirExerciceService;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DevoirExerciceController {

    private final DevoirExerciceService service;

    DevoirExerciceController(DevoirExerciceService service) {
        this.service = service;
    }

    @PostMapping("/api/devoirs/{id}/auto-evaluation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void terminerSurPapier(@PathVariable UUID id, Authentication auth) {
        service.terminerSurPapier(UUID.fromString(auth.getName()), id);
    }
}

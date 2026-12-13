package fr.brio.contenu.web;

import fr.brio.contenu.BibliothequeService;
import fr.brio.contenu.BibliothequeService.Entree;
import fr.brio.contenu.BibliothequeService.Ressource;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/prof/bibliotheque")
class BibliothequeController {
    private final BibliothequeService service;

    BibliothequeController(BibliothequeService service) {
        this.service = service;
    }

    @GetMapping
    List<Ressource> mesExercices(Principal principal) {
        return service.lister(UUID.fromString(principal.getName()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Ressource creerExercice(Principal principal, @Valid @RequestBody Entree entree) {
        return service.enregistrer(UUID.fromString(principal.getName()), null, entree);
    }

    @PutMapping("/{id}")
    Ressource modifierExercice(Principal principal, @PathVariable UUID id, @Valid @RequestBody Entree entree) {
        return service.enregistrer(UUID.fromString(principal.getName()), id, entree);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void archiverExercice(Principal principal, @PathVariable UUID id) {
        service.archiver(UUID.fromString(principal.getName()), id);
    }
}

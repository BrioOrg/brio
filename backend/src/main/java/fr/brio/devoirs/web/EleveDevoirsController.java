package fr.brio.devoirs.web;

import fr.brio.devoirs.DevoirEleveVue;
import fr.brio.devoirs.DevoirService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Les devoirs de l'élève connecté, avec le statut de son rendu (F4). */
@RestController
@RequestMapping("/api/devoirs")
@Tag(name = "Devoirs", description = "Les devoirs de l'élève connecté (F4)")
class EleveDevoirsController {

    private final DevoirService devoirs;

    EleveDevoirsController(DevoirService devoirs) {
        this.devoirs = devoirs;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Liste les devoirs de l'élève connecté, avec le statut de son rendu")
    @ApiResponse(responseCode = "200", description = "Devoirs de l'élève")
    @ApiResponse(responseCode = "401", description = "Authentification requise")
    List<DevoirEleveVue> mesDevoirs(Authentication auth) {
        return devoirs.listerPourEleve(UUID.fromString(auth.getName()));
    }

    @PutMapping("/{id}/coche")
    @Operation(
            summary = "Coche un de ses devoirs comme fait",
            description = "Coche privée : l'élève seul la voit, aucun écran enseignant ne la lit (ADR 0056 §2).")
    @ApiResponse(responseCode = "204", description = "Coché")
    @ApiResponse(responseCode = "401", description = "Authentification requise")
    @ApiResponse(responseCode = "404", description = "Pas un devoir publié d'une de ses classes")
    ResponseEntity<Void> cocher(@PathVariable UUID id, Authentication auth) {
        devoirs.cocher(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/coche")
    @Operation(summary = "Retire sa coche d'un devoir")
    @ApiResponse(responseCode = "204", description = "Coche retirée")
    @ApiResponse(responseCode = "401", description = "Authentification requise")
    @ApiResponse(responseCode = "404", description = "Pas un devoir publié d'une de ses classes")
    ResponseEntity<Void> decocher(@PathVariable UUID id, Authentication auth) {
        devoirs.decocher(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }
}

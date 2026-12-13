package fr.brio.identite.web;

import fr.brio.identite.CompteService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/prof/matieres")
class TeacherSubjectsController {
    private final CompteService accounts;

    TeacherSubjectsController(CompteService accounts) {
        this.accounts = accounts;
    }

    record TeacherSubjectsRequest(
            @NotNull @Size(max = 100) Set<@NotBlank @Size(max = 64) String> matieres) {}

    @GetMapping
    List<String> getTeacherSubjects(Authentication auth) {
        return accounts.getTeacherSubjects(UUID.fromString(auth.getName()));
    }

    @PutMapping
    List<String> updateTeacherSubjects(Authentication auth, @Valid @RequestBody TeacherSubjectsRequest request) {
        return accounts.updateTeacherSubjects(UUID.fromString(auth.getName()), request.matieres());
    }
}

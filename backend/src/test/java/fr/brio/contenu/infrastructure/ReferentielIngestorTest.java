package fr.brio.contenu.infrastructure;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.domain.Competence;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReferentielIngestorTest {

    @Test
    void shouldLoadEverySubjectFile() throws Exception {
        CompetenceRepository repository = mock(CompetenceRepository.class);
        List<Competence> saved = new ArrayList<>();
        when(repository.findById(any())).thenReturn(Optional.empty());
        when(repository.saveAll(anyIterable())).thenAnswer(call -> {
            Iterable<Competence> batch = call.getArgument(0);
            batch.forEach(saved::add);
            return saved;
        });

        new ReferentielIngestor(repository, new ObjectMapper()).run(new DefaultApplicationArguments());

        assertThat(saved).extracting(Competence::getCode)
                .contains("c4.geo.pythagore.calculer", "c3.gra.phrase.distinguer-attribut-cod")
                .doesNotHaveDuplicates();
    }
}

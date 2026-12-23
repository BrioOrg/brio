package fr.brio.exercices.infrastructure;

import fr.brio.exercices.domain.Soumission;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SoumissionRepository extends JpaRepository<Soumission, UUID> {

    boolean existsByStudentRefAndExerciceId(String studentRef, UUID exerciceId);

    boolean existsByStudentRefAndExerciceIdIn(String studentRef, Collection<UUID> exerciceIds);

    /** The exercises the student answered, among those given; one never answered is absent. */
    @Query("select distinct s.exerciceId from Soumission s where s.studentRef = :studentRef and s.exerciceId in :ids")
    List<UUID> findTentes(String studentRef, Collection<UUID> ids);

    /** The exercises the student answered correctly at least once, among those given. */
    @Query("select distinct s.exerciceId from Soumission s "
            + "where s.studentRef = :studentRef and s.correct = true and s.exerciceId in :ids")
    List<UUID> findReussis(String studentRef, Collection<UUID> ids);
}

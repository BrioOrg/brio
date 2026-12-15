package fr.brio.devoirs.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Un devoir assigné par un enseignant à une classe (ADR 0020) : une seule tâche, d'une {@code
 * nature} donnée (ADR 0056 §1). Les autres modules sont référencés par UUID. La correction se dévoile
 * à l'échéance. Un ancien devoir sur un chapitre du catalogue n'a pas de nature ; on n'en crée plus.
 */
@Entity
@Table(name = "devoirs", schema = "devoirs")
public class Devoir {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "classe_id", nullable = false)
    private UUID classeId;

    @Column(name = "auteur_id", nullable = false)
    private UUID auteurId;

    @Column(nullable = false)
    private String titre;

    @Column private String consigne;

    @Column(name = "source_type", nullable = false)
    private String sourceType;

    /** L'id du cours, le slug du chapitre ou l'instance rédigée ; nul pour une consigne. */
    @Column(name = "source_ref")
    private String sourceRef;

    /** {@code exercice}, {@code lecture}, {@code rendu} ou {@code consigne} ; nul pour un ancien chapitre. */
    @Column private String nature;

    /** Les sections visées par une lecture, figées à la création (ADR 0056 §1). Nul sinon. */
    @Column(name = "section_cles", columnDefinition = "text[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> sectionCles;

    @Column(name = "source_version")
    private Integer sourceVersion;

    @ElementCollection
    @CollectionTable(
            name = "devoir_exercices",
            schema = "devoirs",
            joinColumns = @JoinColumn(name = "devoir_id"))
    @OrderColumn(name = "ordre")
    @Column(name = "exercice_id", nullable = false)
    private List<UUID> exerciceIds = new ArrayList<>();

    @Column(name = "ouvre_at", nullable = false)
    private Instant ouvreAt;

    @Column(name = "echeance_at", nullable = false)
    private Instant echeanceAt;

    @Column(name = "correction_visible_at", nullable = false)
    private Instant correctionVisibleAt;

    @Column(nullable = false)
    private String statut;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "exercice_revue_id")
    private UUID exerciceRevueId;

    public void activerRevue() {
        if (!"redige".equals(sourceType) || exerciceIds.size() != 1) {
            throw new IllegalStateException("Expected a single written assignment");
        }
        exerciceRevueId = exerciceIds.getFirst();
    }

    public UUID getExerciceRevueId() {
        return exerciceRevueId;
    }

    public static final String EXERCICE = "exercice";
    public static final String LECTURE = "lecture";
    public static final String RENDU = "rendu";
    public static final String CONSIGNE = "consigne";

    protected Devoir() {}

    public Devoir(
            UUID classeId,
            UUID auteurId,
            String titre,
            String consigne,
            String nature,
            List<String> sectionCles,
            String sourceType,
            String sourceRef,
            Integer sourceVersion,
            List<UUID> exerciceIds,
            Instant ouvreAt,
            Instant echeanceAt) {
        this.classeId = classeId;
        this.auteurId = auteurId;
        this.titre = titre;
        this.consigne = consigne;
        this.nature = nature;
        this.sectionCles = sectionCles == null ? null : List.copyOf(sectionCles);
        this.sourceType = sourceType;
        this.sourceRef = sourceRef;
        this.sourceVersion = sourceVersion;
        this.exerciceIds = new ArrayList<>(exerciceIds);
        this.ouvreAt = ouvreAt;
        this.echeanceAt = echeanceAt;
        this.correctionVisibleAt = echeanceAt; // v1 : la correction se dévoile à l'échéance
        this.statut = "publie";
        this.createdAt = Instant.now();
    }

    public int nombreExercices() {
        return exerciceIds.size();
    }

    public UUID getId() {
        return id;
    }

    public UUID getClasseId() {
        return classeId;
    }

    public UUID getAuteurId() {
        return auteurId;
    }

    public String getTitre() {
        return titre;
    }

    public String getConsigne() {
        return consigne;
    }

    public String getNature() {
        return nature;
    }

    /** Les sections visées par une lecture (liste vide pour toute autre nature). */
    public List<String> getSectionCles() {
        return sectionCles == null ? List.of() : List.copyOf(sectionCles);
    }

    public String getSourceType() {
        return sourceType;
    }

    public String getSourceRef() {
        return sourceRef;
    }

    public Integer getSourceVersion() {
        return sourceVersion;
    }

    public List<UUID> getExerciceIds() {
        return List.copyOf(exerciceIds);
    }

    public Instant getOuvreAt() {
        return ouvreAt;
    }

    public Instant getEcheanceAt() {
        return echeanceAt;
    }

    public Instant getCorrectionVisibleAt() {
        return correctionVisibleAt;
    }

    public String getStatut() {
        return statut;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

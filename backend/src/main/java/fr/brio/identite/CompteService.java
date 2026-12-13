package fr.brio.identite;

import fr.brio.identite.api.CompteInfo;
import fr.brio.identite.api.TeachingSubjectCatalogue;
import fr.brio.identite.api.EtatAcces;
import fr.brio.identite.api.InscriptionEleveEnAttenteInfo;
import fr.brio.identite.domain.Compte;
import fr.brio.identite.domain.Rattachement;
import fr.brio.identite.domain.RoleCompte;
import fr.brio.identite.domain.StatutCompte;
import fr.brio.identite.infrastructure.CompteInfoAssembler;
import fr.brio.identite.infrastructure.CompteRepository;
import fr.brio.identite.infrastructure.PseudonymeGenerator;
import fr.brio.identite.infrastructure.EtablissementRepository;
import fr.brio.identite.infrastructure.RattachementRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class CompteService {

    private final TeachingSubjectCatalogue subjects;
    private final CompteRepository comptes;
    private final EtablissementRepository etablissements;
    private final RattachementRepository rattachements;
    private final PasswordEncoder passwordEncoder;
    private final IdentifiantGenerator identifiantGenerator;
    private final PseudonymeGenerator pseudonymeGenerator;
    private final CompteInfoAssembler compteInfos;
    private final ConsentementService consentementService;

    public CompteService(CompteRepository comptes,
                         EtablissementRepository etablissements,
                         RattachementRepository rattachements,
                         PasswordEncoder passwordEncoder,
                         IdentifiantGenerator identifiantGenerator,
                         PseudonymeGenerator pseudonymeGenerator,
                         CompteInfoAssembler compteInfos,
                         ConsentementService consentementService,
                         TeachingSubjectCatalogue subjects) {
        this.subjects = subjects;
        this.comptes = comptes;
        this.etablissements = etablissements;
        this.rattachements = rattachements;
        this.passwordEncoder = passwordEncoder;
        this.identifiantGenerator = identifiantGenerator;
        this.pseudonymeGenerator = pseudonymeGenerator;
        this.compteInfos = compteInfos;
        this.consentementService = consentementService;
    }

    @Transactional(readOnly = true)
    public Optional<Compte> findById(UUID id) {
        return comptes.findById(id);
    }

    @Transactional
    public Compte save(Compte compte) {
        return comptes.save(compte);
    }

    /**
     * Creates an enseignant account. Adults are active immediately — no parental
     * consent needed (ADR 0016 §5). The normalised e-mail doubles as the
     * identifiant_connexion: a teacher signs up and logs in with their e-mail. The
     * account is attached to the établissement the teacher picked (ADR 0029 §2).
     *
     * @throws ResponseStatusException 409 if an account already uses this e-mail
     * @throws ResponseStatusException 422 if the établissement is unknown
     */
    @Transactional
    public CompteInfo creerEnseignant(String motDePasse, String nom, String email,
                                      UUID etablissementId) {
        return creerEnseignant(motDePasse, nom, email, etablissementId, Set.of());
    }

    @Transactional
    public CompteInfo creerEnseignant(String motDePasse, String nom, String email,
                                      UUID etablissementId, Set<String> matieres) {
        if (!etablissements.existsById(etablissementId)) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Établissement introuvable");
        }
        String emailNormalise = email.trim().toLowerCase(Locale.ROOT);
        if (comptes.existsByEmailIgnoreCase(emailNormalise)
                || comptes.findByIdentifiantConnexion(emailNormalise).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail déjà utilisé");
        }
        Set<String> codes = matieres == null ? Set.of() : matieres;
        validateSubjects(codes);
        String hash = passwordEncoder.encode(motDePasse);
        Compte compte = Compte.creerEnseignant(emailNormalise, hash, nom.trim(), emailNormalise);
        compte.replaceTeachingSubjects(codes);
        comptes.save(compte);
        rattachements.save(Rattachement.creer(compte.getId(), etablissementId));
        return toInfo(compte);
    }

    @Transactional(readOnly = true)
    public List<String> getTeacherSubjects(UUID teacherId) {
        return comptes.findById(teacherId)
                .filter(account -> account.getRole() == RoleCompte.enseignant)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN))
                .teachingSubjects().stream().sorted().toList();
    }

    @Transactional
    public List<String> updateTeacherSubjects(UUID teacherId, Set<String> codes) {
        validateSubjects(codes);
        // Serialize replacements to avoid merging two concurrent selections.
        Compte teacher = comptes.verrouiller(teacherId)
                .filter(account -> account.getRole() == RoleCompte.enseignant)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
        teacher.replaceTeachingSubjects(codes);
        return codes.stream().sorted().toList();
    }

    private void validateSubjects(Set<String> codes) {
        if (!subjects.containsAll(codes)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matière inconnue");
        }
    }

    /**
     * What the session of this compte may do right now, in one lookup: refused unless active,
     * and limited to choosing a new password after a teacher-led reset (ADR 0036 §5). Read by
     * StatutCheckFilter on every authenticated request.
     */
    @Transactional(readOnly = true)
    public EtatAcces etatAcces(UUID id) {
        return comptes.findById(id)
                .filter(c -> c.getStatut() == StatutCompte.actif)
                .map(c -> c.isDoitChangerMotDePasse() ? EtatAcces.MOT_DE_PASSE_A_CHANGER : EtatAcces.ACTIF)
                .orElse(EtatAcces.INACTIF);
    }

    /**
     * Path B enrollment (ADR 0018 §1 — consent path).
     * Creates an élève account in en_attente_consentement and immediately sends the
     * parent consent email. The identifiantConnexion is returned once so the student
     * can note it; the account becomes active only after the parent validates the link.
     * The consent e-mail leaves after commit (ConsentementEmailListener).
     */
    @Transactional
    public InscriptionEleveEnAttenteInfo inscrireEleve(String niveauDeclare, String motDePasse,
                                                        String emailParent) {
        String identifiant = identifiantGenerator.generateUnique();
        String hash = passwordEncoder.encode(motDePasse);
        Compte compte = comptes.save(
                Compte.creerEleve(identifiant, hash, emailParent, niveauDeclare,
                        pseudonymeGenerator.generateUnique()));
        consentementService.envoyerDemandeConsentement(compte.getId());
        return new InscriptionEleveEnAttenteInfo(
                compte.getId(), identifiant, compte.getStatut().name());
    }

    /**
     * Replaces a student's pseudonym. Reached only through the ADMIN_BRIO endpoint.
     *
     * @throws ResponseStatusException 404 if the account does not exist or is not a student
     */
    @Transactional
    public String regenererPseudonyme(UUID compteId) {
        Compte compte = comptes.findById(compteId)
                .filter(c -> c.getRole() == RoleCompte.eleve)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Élève introuvable"));
        compte.remplacerPseudonyme(pseudonymeGenerator.generateUnique());
        return compte.getPseudonyme();
    }

    private CompteInfo toInfo(Compte c) {
        return compteInfos.pour(c);
    }
}

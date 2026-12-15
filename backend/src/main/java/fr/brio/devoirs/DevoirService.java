package fr.brio.devoirs;

import fr.brio.devoirs.TableauDeBordDevoir.TravailDepose;
import fr.brio.devoirs.domain.DerivationRendu;
import fr.brio.devoirs.domain.Devoir;
import fr.brio.devoirs.domain.Rendu;
import fr.brio.devoirs.domain.RenduPiece;
import fr.brio.devoirs.infrastructure.RenduPieceRepository;
import fr.brio.devoirs.infrastructure.StockageCopies;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import javax.imageio.ImageIO;
import fr.brio.devoirs.infrastructure.CocheRepository;
import fr.brio.devoirs.infrastructure.DevoirRepository;
import fr.brio.devoirs.infrastructure.RenduRepository;
import fr.brio.identite.api.EnseignantContexteQuery;
import fr.brio.identite.api.InscriptionInfo;
import fr.brio.identite.api.InscriptionsQuery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cœur métier des devoirs (F4, ADR 0020, ADR 0056). Un élève voit ses devoirs, ce qui est fait
 * (dérivé par Brio, ou coché par lui), et peut cocher ; l'enseignant voit les travaux déposés et les
 * corrige. La création est dans {@link CreationDevoirService}. Les autres modules ne sont atteints
 * que par leurs ports {@code api}, par identifiant.
 */
@Service
public class DevoirService {

    private final DevoirRepository devoirs;
    private final RenduRepository rendus;
    private final CocheRepository coches;
    private final EnseignantContexteQuery enseignantContexte;
    private final InscriptionsQuery inscriptions;
    private final RenduPieceRepository renduPieces;
    private final StockageCopies stockage;

    DevoirService(
            DevoirRepository devoirs,
            RenduRepository rendus,
            CocheRepository coches,
            EnseignantContexteQuery enseignantContexte,
            InscriptionsQuery inscriptions,
            RenduPieceRepository renduPieces,
            StockageCopies stockage) {
        this.devoirs = devoirs;
        this.rendus = rendus;
        this.coches = coches;
        this.enseignantContexte = enseignantContexte;
        this.inscriptions = inscriptions;
        this.renduPieces = renduPieces;
        this.stockage = stockage;
    }

    /**
     * Les devoirs publiés des classes de l'élève, avec le statut de son rendu et ce qui est fait.
     * Brio dérive « fait » quand il le peut (jamais pour une consigne) ; sinon la coche de l'élève
     * compte (ADR 0056 §2).
     */
    @Transactional(readOnly = true)
    public List<DevoirEleveVue> listerPourEleve(UUID eleveId) {
        Set<UUID> classes = inscriptions.classesDeLEleve(eleveId);
        if (classes.isEmpty()) {
            return List.of();
        }
        List<Devoir> liste = devoirs.findByClasseIdInAndStatut(classes, "publie");
        Map<UUID, Rendu> rendusParDevoir =
                rendus
                        .findByEleveIdAndDevoirIdIn(eleveId, liste.stream().map(Devoir::getId).toList())
                        .stream()
                        .collect(Collectors.toMap(Rendu::getDevoirId, Function.identity()));
        Set<UUID> cochees = coches.cochesDe(eleveId, liste.stream().map(Devoir::getId).toList());
        Map<UUID, String> noms =
                enseignantContexte.nomsDesEnseignants(
                        liste.stream().map(Devoir::getAuteurId).collect(Collectors.toSet()));
        return liste.stream()
                .map(
                        d -> {
                            Optional<Rendu> rendu = Optional.ofNullable(rendusParDevoir.get(d.getId()));
                            String statut = rendu.map(Rendu::getStatut).orElse(DerivationRendu.NON_COMMENCE);
                            String faitPar = faitPar(d, statut, cochees.contains(d.getId()));
                            return new DevoirEleveVue(
                                    d.getId(),
                                    d.getClasseId(),
                                    d.getTitre(),
                                    d.getConsigne(),
                                    noms.get(d.getAuteurId()),
                                    d.getNature(),
                                    d.getSectionCles(),
                                    d.getSourceType(),
                                    d.getSourceRef(),
                                    d.getEcheanceAt(),
                                    d.nombreExercices(),
                                    statut,
                                    faitPar != null,
                                    faitPar,
                                    rendu.map(r -> r.getCorrigeAt() != null).orElse(false),
                                    rendu.map(Rendu::getNote).orElse(null),
                                    rendu.map(Rendu::getAppreciation).orElse(null));
                        })
                .toList();
    }

    /** {@code auto} si Brio l'a dérivé, {@code coche} si l'élève l'a coché, nul sinon. */
    static String faitPar(Devoir d, String statutRendu, boolean coche) {
        if (!Devoir.CONSIGNE.equals(d.getNature()) && DerivationRendu.RENDU.equals(statutRendu)) {
            return DevoirEleveVue.FAIT_AUTO;
        }
        return coche ? DevoirEleveVue.FAIT_COCHE : null;
    }

    /** L'élève coche un devoir de sa classe, pour s'organiser. Rien n'en est montré à l'enseignant. */
    @Transactional
    public void cocher(UUID eleveId, UUID devoirId) {
        coches.cocher(devoirPourEleve(eleveId, devoirId).getId(), eleveId);
    }

    /** L'élève retire sa coche. Un devoir que Brio a dérivé fait reste fait. */
    @Transactional
    public void decocher(UUID eleveId, UUID devoirId) {
        coches.decocher(devoirPourEleve(eleveId, devoirId).getId(), eleveId);
    }

    /** Un devoir publié d'une classe de l'élève ; sinon introuvable, sans dire s'il existe. */
    private Devoir devoirPourEleve(UUID eleveId, UUID devoirId) {
        return devoirs.findById(devoirId)
                .filter(d -> "publie".equals(d.getStatut()))
                .filter(d -> inscriptions.classesDeLEleve(eleveId).contains(d.getClasseId()))
                .orElseThrow(() -> new DevoirNotFoundException(devoirId));
    }

    /** Les devoirs d'une classe (vue enseignant). Refuse si le demandeur n'est pas l'enseignant. */
    @Transactional(readOnly = true)
    public List<DevoirClasseVue> listerPourClasse(UUID classeId, UUID demandeurId) {
        if (!enseignantContexte.classesEnseignees(demandeurId).contains(classeId)) {
            throw new PasEnseignantDeLaClasseException(classeId);
        }
        return devoirs.findByClasseIdOrderByEcheanceAtAsc(classeId).stream()
                .map(
                        d ->
                                new DevoirClasseVue(
                                        d.getId(),
                                        d.getTitre(),
                                        d.getNature(),
                                        d.getOuvreAt(),
                                        d.getEcheanceAt(),
                                        d.getStatut(),
                                        d.nombreExercices()))
                .toList();
    }

    /**
     * Le suivi d'un devoir pour son enseignant (ADR 0056 §3) : les travaux déposés (copies, exercice
     * rédigé rendu) et leur correction. Ni statut ni score par élève. Refuse si le demandeur n'est pas
     * l'enseignant de la classe.
     */
    @Transactional(readOnly = true)
    public TableauDeBordDevoir tableauDeBord(UUID devoirId, UUID demandeurId) {
        Devoir devoir =
                devoirs.findById(devoirId).orElseThrow(() -> new DevoirNotFoundException(devoirId));
        if (!enseignantContexte.classesEnseignees(demandeurId).contains(devoir.getClasseId())) {
            throw new PasEnseignantDeLaClasseException(devoir.getClasseId());
        }
        Map<UUID, String> noms =
                inscriptions.elevesDeLaClasse(devoir.getClasseId()).stream()
                        .collect(Collectors.toMap(InscriptionInfo::compteId, InscriptionInfo::nomAffiche, (a, b) -> a));
        boolean redige = "redige".equals(devoir.getSourceType());

        List<TravailDepose> travaux = new ArrayList<>();
        for (Rendu r : rendus.findByDevoirId(devoirId)) {
            String nom = noms.get(r.getEleveId());
            if (nom == null) {
                continue; // élève parti de la classe : son travail n'est plus suivi ici
            }
            List<RenduPiece> copies = renduPieces.findByRenduIdOrderByOrdreAsc(r.getId());
            boolean redigeRendu = redige && DerivationRendu.RENDU.equals(r.getStatut());
            boolean corrige = r.getCorrigeAt() != null;
            if (copies.isEmpty() && !redigeRendu && !corrige) {
                continue; // rien de déposé : l'enseignant n'a pas à savoir où en est l'élève
            }
            Instant deposeAt = copies.stream()
                    .map(RenduPiece::getUploadedAt)
                    .max(Comparator.naturalOrder())
                    .orElse(redigeRendu ? r.getRenduAt() : null);
            travaux.add(new TravailDepose(r.getEleveId(), nom, copies.size(), deposeAt, corrige,
                    r.getNote(), r.getAppreciation()));
        }
        travaux.sort(Comparator.comparing(TravailDepose::nomAffiche));
        return new TableauDeBordDevoir(
                devoir.getId(),
                devoir.getExerciceRevueId(),
                devoir.getTitre(),
                devoir.getNature(),
                devoir.getEcheanceAt(),
                travaux);
    }

    /** Le détail d'un devoir. */
    @Transactional(readOnly = true)
    public DevoirDetail getDevoir(UUID id) {
        return devoirs
                .findById(id)
                .map(mapperDetail())
                .orElseThrow(() -> new DevoirNotFoundException(id));
    }

    private static Function<Devoir, DevoirDetail> mapperDetail() {
        return d ->
                new DevoirDetail(
                        d.getId(),
                        d.getClasseId(),
                        d.getTitre(),
                        d.getConsigne(),
                        d.getSourceType(),
                        d.getSourceRef(),
                        d.getExerciceIds(),
                        d.getOuvreAt(),
                        d.getEcheanceAt(),
                        d.getCorrectionVisibleAt(),
                        d.getStatut());
    }

    // --- F5 : dépôt et correction de copie (ADR 0028) ---

    private static final long TAILLE_MAX_OCTETS = 10L * 1024 * 1024; // 10 Mo
    private static final int PIECES_MAX = 5;
    private static final Set<String> TYPES_ACCEPTES =
            Set.of("image/jpeg", "image/png", "application/pdf");

    /** L'élève dépose une pièce (photo/scan) sur son rendu (créé si besoin). */
    @Transactional
    public PieceInfo deposerPiece(
            UUID eleveId, UUID devoirId, byte[] contenu, String contentType, String filename) {
        if (contentType == null || !TYPES_ACCEPTES.contains(contentType)) {
            throw new PieceInvalideException("Format non accepté : JPEG, PNG ou PDF uniquement.");
        }
        if (contenu == null || contenu.length == 0) {
            throw new PieceInvalideException("Fichier vide.");
        }
        if (contenu.length > TAILLE_MAX_OCTETS) {
            throw new PieceInvalideException("Fichier trop volumineux (10 Mo maximum).");
        }
        devoirs.findById(devoirId).orElseThrow(() -> new DevoirNotFoundException(devoirId));

        Rendu rendu =
                rendus
                        .findByDevoirIdAndEleveId(devoirId, eleveId)
                        .orElseGet(() -> rendus.save(new Rendu(devoirId, eleveId)));
        if (renduPieces.countByRenduId(rendu.getId()) >= PIECES_MAX) {
            throw new PieceInvalideException("Trop de copies (5 maximum).");
        }

        byte[] propre = nettoyer(contenu, contentType);
        String key = stockage.store(propre, contentType);
        int ordre = renduPieces.countByRenduId(rendu.getId());
        RenduPiece piece =
                renduPieces.save(
                        new RenduPiece(rendu.getId(), key, filename, contentType, propre.length, ordre));
        return toInfo(piece);
    }

    /** Les copies déposées par un élève, pour l'enseignant du devoir. */
    @Transactional(readOnly = true)
    public List<PieceInfo> listerPiecesPourProf(UUID devoirId, UUID eleveId, UUID demandeurId) {
        Devoir devoir =
                devoirs.findById(devoirId).orElseThrow(() -> new DevoirNotFoundException(devoirId));
        if (!enseignantContexte.classesEnseignees(demandeurId).contains(devoir.getClasseId())) {
            throw new PasEnseignantDeLaClasseException(devoir.getClasseId());
        }
        return rendus
                .findByDevoirIdAndEleveId(devoirId, eleveId)
                .map(r -> renduPieces.findByRenduIdOrderByOrdreAsc(r.getId()))
                .orElseGet(List::of)
                .stream()
                .map(DevoirService::toInfo)
                .toList();
    }

    /** L'enseignant corrige le rendu d'un élève (note + appréciation). Crée le rendu si besoin. */
    @Transactional
    public void corrigerRendu(
            UUID devoirId, UUID eleveId, UUID demandeurId, BigDecimal note, String appreciation) {
        Devoir devoir =
                devoirs.findById(devoirId).orElseThrow(() -> new DevoirNotFoundException(devoirId));
        if (!enseignantContexte.classesEnseignees(demandeurId).contains(devoir.getClasseId())) {
            throw new PasEnseignantDeLaClasseException(devoir.getClasseId());
        }
        Rendu rendu =
                rendus
                        .findByDevoirIdAndEleveId(devoirId, eleveId)
                        .orElseGet(() -> rendus.save(new Rendu(devoirId, eleveId)));
        rendu.corriger(note, appreciation, demandeurId);
        rendus.save(rendu);
    }

    /** Sert une pièce, réservée à l'élève auteur OU à l'enseignant du devoir (sinon refus). */
    @Transactional(readOnly = true)
    public ContenuPiece chargerPiece(UUID pieceId, UUID demandeurId) {
        RenduPiece piece =
                renduPieces.findById(pieceId).orElseThrow(() -> new PieceNotFoundException(pieceId));
        Rendu rendu =
                rendus
                        .findById(piece.getRenduId())
                        .orElseThrow(() -> new PieceNotFoundException(pieceId));
        Devoir devoir =
                devoirs
                        .findById(rendu.getDevoirId())
                        .orElseThrow(() -> new PieceNotFoundException(pieceId));
        boolean auteur = rendu.getEleveId().equals(demandeurId);
        boolean enseignant =
                enseignantContexte.classesEnseignees(demandeurId).contains(devoir.getClasseId());
        if (!auteur && !enseignant) {
            throw new AccesPieceRefuseException();
        }
        return new ContenuPiece(
                stockage.load(piece.getStorageKey()), piece.getContentType(), piece.getFilename());
    }

    private static PieceInfo toInfo(RenduPiece p) {
        return new PieceInfo(
                p.getId(), p.getFilename(), p.getContentType(), p.getTailleOctets(), p.getUploadedAt());
    }

    /** Retire l'EXIF des images en les ré-encodant ; les PDF passent tels quels (ADR 0028). */
    private static byte[] nettoyer(byte[] contenu, String contentType) {
        if (!contentType.startsWith("image/")) {
            return contenu;
        }
        String format = contentType.equals("image/png") ? "png" : "jpg";
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(contenu));
            if (image == null) {
                throw new PieceInvalideException("Image illisible.");
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            if (!ImageIO.write(image, format, out)) {
                throw new PieceInvalideException("Format d'image non pris en charge.");
            }
            return out.toByteArray();
        } catch (IOException e) {
            throw new PieceInvalideException("Image illisible.");
        }
    }
}

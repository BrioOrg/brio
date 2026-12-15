package fr.brio.devoirs;

/** Une création de devoir refusée : nature inconnue, cible manquante ou incohérente. Message prêt à afficher. */
public class DevoirInvalideException extends RuntimeException {

    public DevoirInvalideException(String message) {
        super(message);
    }
}

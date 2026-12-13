package fr.brio.identite.api;

import java.util.Set;

/** Subject codes are maintained by the content module. */
public interface TeachingSubjectCatalogue {
    boolean containsAll(Set<String> codes);
}

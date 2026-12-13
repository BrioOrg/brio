'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import {
  CoursApiError,
  creerCours,
  listerMesClasses,
  listerMesCours,
  type CoursResume,
} from '@brio/api-client'

import { LibraryFilters } from './library-filters'
import { LibraryEditor } from './library-editor'
import { AssignExercise } from './assign-exercise'
import { getTeacherCatalogue, getTeacherSubjects } from '@/lib/teacher-subjects'
import type { Catalogue } from '@/lib/api'
import { listTeacherWrittenExercises, type TeacherWrittenExercise } from '@/lib/exercices-rediges'
import {
  archiveExercise,
  listExercises,
  filterItems,
  initialFilters,
  formatName,
  type LibraryExercise,
  type ExerciseInput,
} from '@/lib/library'
import { ProfHead } from '@/components/prof/prof-head'
import { Icon } from '@/components/ui/icon'
import { Stamp } from '@/components/ui/row-link'
import {
  NouveauCoursDialog,
  type NouveauCoursValeurs,
} from '@/components/prof/nouveau-cours-dialog'
import {
  contenuDepuisBrouillon,
  listerBrouillons,
  supprimerBrouillon,
  type Brouillon,
} from '@/lib/cours-editeur'
import { contenuModele, MODELE_DEFAUT } from '@/lib/cours-modeles'
import { apiBaseUrl } from '@/lib/api-base-url'

// Accueil de l'espace enseignant : les cours de l'enseignant, servis par l'API (source de vérité),
// du plus récent au plus ancien. « Nouveau cours » ouvre une fenêtre (titre + niveau + matière)
// puis crée le cours côté serveur. Les anciens brouillons restés en local (avant la bascule
// serveur) sont proposés à l'import — migration douce, jamais silencieuse.
// Un enseignant sans classe est d'abord guidé vers la création de sa classe (ADR 0029) : sans
// elle, il n'a personne à qui publier un cours ni donner un devoir.

type Dialogue = { mode: 'nouveau' } | { mode: 'import'; draft: Brouillon }

export function MesCours() {
  const router = useRouter()
  const [cours, setCours] = useState<CoursResume[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [locaux, setLocaux] = useState<Brouillon[]>([])
  const [dialogue, setDialogue] = useState<Dialogue | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [erreurDialogue, setErreurDialogue] = useState<string | null>(null)
  const [sansClasse, setSansClasse] = useState(false)

  const [tab, setTab] = useState(false)
  const [filters, setFilters] = useState(initialFilters)
  const [subjects, setSubjects] = useState<string[]>([])
  const [catalogue, setCatalogue] = useState<Catalogue>([])
  const [bank, setBank] = useState<LibraryExercise[] | null>(null)
  const [written, setWritten] = useState<TeacherWrittenExercise[]>([])
  const [failure, fail] = useState('')
  const [editor, edit] = useState<null | { initial?: ExerciseInput & { id?: string } }>(null)
  const [assignment, assign] = useState<LibraryExercise | null>(null)
  const defaultSubject = subjects.length === 1 ? subjects[0] : undefined
  useEffect(() => {
    setTab(location.hash === '#exercices')
    getTeacherSubjects()
      .then(setSubjects)
      .catch(() => {})
    getTeacherCatalogue()
      .then(setCatalogue)
      .catch(() => {})
  }, [])
  async function reloadBank() {
    fail('')
    try {
      const [items, old] = await Promise.all([listExercises(), listTeacherWrittenExercises()])
      setBank(items)
      setWritten(old.filter((w) => !w.bibliotheque))
    } catch {
      fail('Impossible de charger les exercices.')
    }
  }
  useEffect(() => {
    if (tab && !bank) void reloadBank()
  }, [tab, bank])
  const levels = new Map(catalogue.map((n) => [n.niveauCode, n.niveauLibelle]))
  const choices = new Map(
    catalogue.flatMap((n) => n.matieres.map((m) => [m.matiereCode, m.matiereLibelle] as const))
  )
  for (const item of [...(cours ?? []), ...(bank ?? [])]) {
    if (item.niveauCode && !levels.has(item.niveauCode))
      levels.set(item.niveauCode, item.niveauCode)
    if (item.matiereCode && !choices.has(item.matiereCode))
      choices.set(item.matiereCode, item.matiereCode)
  }
  const legacy = written.map((w) => {
    const c = cours?.find((v) => v.id === w.coursId)
    return {
      id: w.id,
      titre: w.titre,
      niveauCode: c?.niveauCode,
      matiereCode: c?.matiereCode,
      block: {
        type: 'written' as const,
        enonce: w.enonce,
        corrige: w.corrige,
        modeCorrection: w.modeCorrection ?? ('automatique' as const),
        cleCorrection: w.cleCorrection,
        photoAutorisee: w.photoAutorisee,
        copieModele: w.copieModele,
        reponseAttendue: w.reponseAttendue,
      },
      legacy: true,
      updatedAt: undefined,
    }
  })
  const exercises = filterItems<LibraryExercise | (typeof legacy)[number]>(
    [...(bank ?? []), ...legacy],
    filters
  )
  const courses = filterItems(cours ?? [], filters)
  async function archive(item: LibraryExercise) {
    if (
      !confirm(
        'Archiver « ' + item.titre + ' » ? Les cours et devoirs existants restent accessibles.'
      )
    )
      return
    try {
      await archiveExercise(item.id)
      setBank((current) => current?.filter((i) => i.id !== item.id) ?? null)
    } catch {
      fail('Impossible d’archiver cet exercice.')
    }
  }
  const recharger = useCallback(async () => {
    setLocaux(listerBrouillons())
    try {
      setCours(await listerMesCours(apiBaseUrl()))
      setErreur(null)
    } catch (e) {
      setCours([])
      setErreur(
        e instanceof CoursApiError ? e.message : 'Impossible de charger vos cours pour le moment.'
      )
    }
  }, [])

  useEffect(() => {
    void recharger()
  }, [recharger])

  useEffect(() => {
    // Only a confirmed empty list shows the guidance; a failed call shows nothing.
    listerMesClasses(apiBaseUrl())
      .then((classes) => setSansClasse(classes.length === 0))
      .catch(() => setSansClasse(false))
  }, [])

  async function valider(valeurs: NouveauCoursValeurs) {
    setEnCours(true)
    setErreurDialogue(null)
    try {
      // `modele` ne fait pas partie du corps envoyé au serveur : il choisit le squelette de départ.
      const { modele, ...champs } = valeurs
      const content =
        dialogue?.mode === 'import'
          ? contenuDepuisBrouillon(dialogue.draft)
          : contenuModele(modele ?? MODELE_DEFAUT)
      const coursId = await creerCours(apiBaseUrl(), { ...champs, content })
      if (dialogue?.mode === 'import') supprimerBrouillon(dialogue.draft.id)
      router.push(`/prof/cours/${coursId}`)
    } catch (e) {
      setErreurDialogue(
        e instanceof CoursApiError ? e.message : 'La création du cours a échoué. Réessayez.'
      )
      setEnCours(false)
    }
  }

  function supprimerLocal(id: string, titre: string) {
    if (!window.confirm(`Supprimer le brouillon local « ${titre || 'Cours sans titre'} » ?`)) return
    supprimerBrouillon(id)
    setLocaux(listerBrouillons())
  }

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <ProfHead
        title="Ma bibliothèque"
        detail="Espace enseignant"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/prof/profil" className="bip-action">
              Mes matières
            </Link>
            <button
              type="button"
              className="bip-action bip-primary"
              onClick={() => {
                if (tab) edit({})
                else {
                  setErreurDialogue(null)
                  setDialogue({ mode: 'nouveau' })
                }
              }}
            >
              <span aria-hidden="true">＋</span>
              {tab ? 'Nouvel exercice' : 'Nouveau cours'}
            </button>
          </div>
        }
      />
      <main className="bip-width py-6">
        <div
          role="tablist"
          aria-label="Ma bibliothèque"
          className="flex gap-2 border-b border-line pb-3"
        >
          {['Cours', 'Exercices'].map((name, i) => (
            <button
              key={name}
              id={'tab-' + i}
              role="tab"
              aria-selected={tab === !!i}
              aria-controls="library-panel"
              tabIndex={tab === !!i ? 0 : -1}
              onKeyDown={(e) => {
                if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
                  e.preventDefault()
                  document.getElementById('tab-' + (1 - i))?.click()
                  document.getElementById('tab-' + (1 - i))?.focus()
                }
              }}
              onClick={() => {
                setTab(!!i)
                history.replaceState(history.state, '', i ? '#exercices' : '#cours')
              }}
              className={'bip-action ' + (tab === !!i ? 'bip-primary' : '')}
            >
              {name}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="library-panel" aria-labelledby={'tab-' + Number(tab)}>
          <LibraryFilters
            value={filters}
            set={setFilters}
            subjects={subjects.length > 1 ? choices : null}
            levels={levels}
          />
          {erreur && (
            <p
              role="alert"
              className="mb-6 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 font-prose text-sm text-ink"
            >
              {erreur}
            </p>
          )}

          {sansClasse && (
            <div className="bip-sun mb-6 flex flex-wrap items-center gap-4 rounded-xl border-2 border-on-tint px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-extrabold text-ink">
                  Commencez par créer votre classe
                </p>
                <p className="mt-1 font-prose text-sm text-ink">
                  Vos élèves la rejoignent avec un code. Vous pourrez ensuite leur publier un cours
                  ou leur donner un devoir.
                </p>
              </div>
              <Link
                href="/prof/classes"
                className="inline-flex items-center gap-2 rounded-pill bg-accent px-4 py-2.5 font-display text-sm font-extrabold text-surface-panel"
              >
                Créer ma classe <Icon name="arrow-right" size={14} aria-hidden="true" />
              </Link>
            </div>
          )}

          {tab && failure && (
            <p role="alert">
              {failure}{' '}
              <button className="bip-action" onClick={reloadBank}>
                Réessayer
              </button>
            </p>
          )}
          {tab && (
            <Link
              className="mb-3 inline-flex font-bold text-accent-ink hover:underline"
              href="/prof/exercices-rediges"
            >
              Publications et copies
            </Link>
          )}
          {cours === null || (tab && !bank && !failure) ? (
            <p role="status">Chargement…</p>
          ) : (tab ? exercises : courses).length === 0 ? (
            !(tab ? failure : erreur) && (
              <div className="rounded-xl border-2 border-dashed border-line px-6 py-14 text-center">
                <p className="font-display text-lg font-extrabold">
                  {(tab ? bank?.length || legacy.length : cours.length)
                    ? 'Aucun résultat pour ces filtres.'
                    : tab
                      ? 'Aucun exercice pour l’instant'
                      : 'Aucun cours pour l’instant'}
                </p>
              </div>
            )
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {tab
                ? exercises.map((item) => {
                    const { id, titre, niveauCode, matiereCode, block, updatedAt } = item
                    const copy = {
                      titre: ('Copie de ' + titre).slice(0, 160),
                      niveauCode: niveauCode ?? '',
                      matiereCode: matiereCode ?? '',
                      block,
                    }
                    const href = '/prof/exercices-rediges#' + id
                    return (
                      <LibraryRow
                        key={id}
                        title={titre}
                        subject={choices.get(matiereCode ?? '') ?? matiereCode}
                        level={niveauCode}
                        modified={updatedAt}
                        label={formatName(block)}
                        ai={block.type === 'written' && block.modeCorrection === 'ia'}
                        actions={
                          <>
                            {'legacy' in item ? (
                              <Link className="bip-action" href={href}>
                                Ouvrir
                              </Link>
                            ) : (
                              <>
                                <button
                                  className="bip-action"
                                  onClick={() => edit({ initial: item })}
                                >
                                  Modifier
                                </button>
                                <button className="bip-action" onClick={() => assign(item)}>
                                  Donner
                                </button>
                              </>
                            )}
                            <details className="relative">
                              <summary className="cursor-pointer font-bold">Plus</summary>
                              <div className="absolute right-0 z-10 grid gap-2 rounded-md border border-line bg-surface-panel p-3">
                                <button
                                  className="bip-action"
                                  onClick={() => edit({ initial: copy })}
                                >
                                  Dupliquer
                                </button>
                                {!('legacy' in item) && (
                                  <button className="bip-action" onClick={() => archive(item)}>
                                    Archiver
                                  </button>
                                )}
                              </div>
                            </details>
                          </>
                        }
                      />
                    )
                  })
                : courses.map((c) => (
                    <LibraryRow
                      key={c.id}
                      title={c.titre || 'Cours sans titre'}
                      subject={choices.get(c.matiereCode ?? '') ?? c.matiereCode}
                      level={c.niveauCode}
                      modified={c.updatedAt}
                      href={`/prof/cours/${c.id}`}
                      label={
                        (STATUT_LABELS[c.statut ?? 'brouillon'] ?? c.statut ?? '') +
                        (c.statut === 'publie' && c.versionPubliee ? ' · v' + c.versionPubliee : '')
                      }
                      actions={
                        <>
                          {c.statut === 'publie' && (
                            <Link className="font-bold hover:underline" href={`/cours/${c.id}`}>
                              Voir côté élève
                            </Link>
                          )}
                          <Link className="bip-action" href={`/prof/cours/${c.id}`}>
                            Modifier <Icon name="arrow-right" size={14} aria-hidden="true" />
                          </Link>
                        </>
                      }
                    />
                  ))}
            </ul>
          )}
        </div>
        {editor && (
          <LibraryEditor
            initial={editor.initial}
            defaultSubject={defaultSubject}
            onClose={() => edit(null)}
            onSave={(item) => {
              setBank((items) => [item, ...(items ?? []).filter((i) => i.id !== item.id)])
              edit(null)
              setFilters(initialFilters)
            }}
          />
        )}
        {assignment && (
          <AssignExercise
            id={assignment.id}
            titre={assignment.titre}
            onClose={() => assign(null)}
          />
        )}
        {!tab && locaux.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-lg font-extrabold text-ink-muted">
              Brouillons locaux à importer
            </h2>
            <p className="mt-1 max-w-2xl font-prose text-sm text-ink-muted">
              Ces cours n’existaient que sur cet appareil. Importez-les pour les enregistrer sur le
              serveur et choisir leur niveau et leur matière.
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {locaux.map((b) => (
                <li key={b.id}>
                  <CarteLocale
                    draft={b}
                    onImporter={() => {
                      setErreurDialogue(null)
                      setDialogue({ mode: 'import', draft: b })
                    }}
                    onSupprimer={() => supprimerLocal(b.id, b.title)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {dialogue && (
        <NouveauCoursDialog
          defaultSubject={defaultSubject}
          titreInitial={dialogue.mode === 'import' ? dialogue.draft.title : ''}
          intitule={dialogue.mode === 'import' ? 'Importer le brouillon' : 'Nouveau cours'}
          libelleAction={dialogue.mode === 'import' ? 'Importer' : 'Créer le cours'}
          montrerModeles={dialogue.mode === 'nouveau'}
          enCours={enCours}
          erreur={erreurDialogue}
          onValiderAction={valider}
          onFermerAction={() => {
            if (!enCours) setDialogue(null)
          }}
        />
      )}
    </div>
  )
}

const STATUT_LABELS: Record<string, string> = {
  brouillon: 'Brouillon',
  publie: 'Publié',
  archive: 'Archivé',
}

function LibraryRow({
  title,
  subject,
  level,
  modified,
  label,
  href,
  ai,
  actions,
}: {
  title: string
  subject?: string
  level?: string
  modified?: string
  label: string
  href?: string
  ai?: boolean
  actions: React.ReactNode
}) {
  const [show, setShow] = useState(false)
  return (
    <li className="flex flex-wrap items-center gap-4 py-4">
      <Stamp icon={href ? 'book-open' : 'pencil-simple'} tint={href ? 'bip-mint' : 'bip-sun'} />
      <div className="min-w-0 flex-1">
        <div className="relative flex flex-wrap items-center gap-2 font-display text-lg font-extrabold">
          {href ? (
            <Link href={href} className="break-words hover:underline">
              {title}
            </Link>
          ) : (
            <span className="break-words">{title}</span>
          )}
          {ai && (
            <button
              aria-label="Correction assistée par IA"
              type="button"
              className="flex min-h-8 min-w-8 items-center justify-center text-accent-ink"
              aria-expanded={show}
              onMouseEnter={() => setShow(true)}
              onMouseLeave={() => setShow(false)}
              onFocus={() => setShow(true)}
              onClick={() => setShow(true)}
              onBlur={() => setShow(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setShow(false)
              }}
            >
              <Icon name="sparkle" size={20} aria-hidden="true" />
              <span
                className={
                  (show ? 'block' : 'hidden') +
                  ' absolute bottom-full left-0 z-10 w-40 rounded-md border border-line bg-surface-panel p-2 text-sm text-ink'
                }
              >
                Correction assistée par IA
              </span>
            </button>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <span className="rounded-pill border-2 border-line px-2 text-xs font-extrabold text-ink">
            {label}
          </span>
          {[subject, level, modified && 'modifié le ' + dateCourte(modified)]
            .filter(Boolean)
            .join(' · ')}
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">{actions}</div>
    </li>
  )
}
function CarteLocale({
  draft,
  onImporter,
  onSupprimer,
}: {
  draft: Brouillon
  onImporter: () => void
  onSupprimer: () => void
}) {
  const blocs = draft.sections.reduce((n, s) => n + s.blocks.length, 0)
  return (
    <div className="flex h-full flex-col rounded-xl border border-dashed border-line bg-surface-panel p-5">
      <p className="font-display text-lg font-extrabold text-ink">
        {draft.title.trim() || 'Cours sans titre'}
      </p>
      <p className="mt-1 font-prose text-sm text-ink-muted">
        {draft.sections.length} partie{draft.sections.length > 1 ? 's' : ''} · {blocs} bloc
        {blocs > 1 ? 's' : ''} · local
      </p>
      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onImporter}
          className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-accent-ink"
        >
          Importer <Icon name="arrow-right" size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onSupprimer}
          aria-label={`Supprimer ${draft.title.trim() || 'ce brouillon local'}`}
          title="Supprimer"
          className="grid h-8 w-8 place-items-center rounded-md border border-line text-ink-muted hover:border-danger hover:text-danger"
        >
          <Icon name="x" size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function dateCourte(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(new Date(iso))
  } catch {
    return ''
  }
}

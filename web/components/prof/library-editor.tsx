import { useLayoutEffect, useRef, useState } from 'react'
import { BlocEditeur } from './bloc-editeur'
import {
  CorrectionKeyFields,
  emptyCorrectionKey,
} from '@/components/exercices-rediges/correction-key-fields'
import { SelectInput } from '@/components/ui/select-input'
import { TextInput } from '@/components/ui/text-input'
import { blocServi, nouveauBloc, problemesBloc } from '@/lib/cours-editeur'
import { getTeacherCatalogue } from '@/lib/teacher-subjects'
import type { Catalogue } from '@/lib/api'
import {
  saveExercise,
  formats,
  type ExerciseBlock,
  type LibraryExercise,
  type ExerciseInput,
  type WrittenBlock,
} from '@/lib/library'

function blank(format: string): ExerciseBlock {
  if (format === 'written')
    return {
      type: 'written',
      modeCorrection: 'automatique',
      enonce: '',
      corrige: '',
      reponseAttendue: '',
    }
  const choice = formats.find((f) => (f.preset ?? f.exerciseType) === format)
  return { ...nouveauBloc('exercise', choice?.exerciseType, choice?.preset), type: 'exercise' }
}
function WrittenFields({
  block,
  set,
}: {
  block: WrittenBlock
  set: (value: WrittenBlock) => void
}) {
  const field = 'block w-full rounded-md border border-line bg-surface-page p-3'
  const key = block.cleCorrection ?? emptyCorrectionKey
  const teacher = block.modeCorrection === 'enseignant'
  function change(patch: Partial<WrittenBlock>) {
    set({
      ...block,
      cleCorrection: block.modeCorrection === 'ia' ? { ...key, confirmee: false } : null,
      ...patch,
    })
  }
  return (
    <>
      <SelectInput
        label="Mode de correction"
        value={block.modeCorrection}
        onChange={(e) =>
          change({
            modeCorrection: e.target.value as WrittenBlock['modeCorrection'],
            cleCorrection: null,
            photoAutorisee: false,
            copieModele: null,
            reponseAttendue: '',
          })
        }
      >
        <option value="automatique">Automatique</option>
        <option value="enseignant">Par l’enseignant</option>
        <option value="ia">Assistée par IA</option>
      </SelectInput>
      <label className="block">
        Énoncé
        <textarea
          required
          className={field}
          rows={3}
          maxLength={8000}
          value={block.enonce}
          onChange={(e) => change({ enonce: e.target.value })}
        />
      </label>
      {block.modeCorrection === 'automatique' && (
        <TextInput
          label="Réponse attendue"
          required
          maxLength={512}
          value={block.reponseAttendue ?? ''}
          onChange={(e) => change({ reponseAttendue: e.target.value })}
        />
      )}
      <label className="block">
        {teacher ? 'Grille de correction' : 'Corrigé'}
        <textarea
          required
          className={field}
          rows={3}
          maxLength={8000}
          value={block.corrige}
          onChange={(e) => change({ corrige: e.target.value })}
        />
      </label>
      {teacher && (
        <>
          <label className="block">
            Copie modèle (facultatif)
            <textarea
              className={field}
              maxLength={12000}
              value={block.copieModele ?? ''}
              onChange={(e) => change({ copieModele: e.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!block.photoAutorisee}
              onChange={(e) => change({ photoAutorisee: e.target.checked })}
            />{' '}
            Autoriser une photo
          </label>
        </>
      )}
      {block.modeCorrection === 'ia' && (
        <CorrectionKeyFields value={key} onChange={(cleCorrection) => change({ cleCorrection })} />
      )}
    </>
  )
}

export function LibraryEditor({
  initial,
  defaultSubject,
  onClose,
  onSave,
}: {
  initial?: ExerciseInput & { id?: string }
  defaultSubject?: string
  onClose: () => void
  onSave: (exercise: LibraryExercise) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [catalogue, setCatalogue] = useState<Catalogue>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [titre, title] = useState(initial?.titre ?? '')
  const [niveauCode, level] = useState(initial?.niveauCode ?? '')
  const [matiereCode, subject] = useState(initial?.matiereCode ?? '')
  const [format, select] = useState(
    initial?.block.type === 'written'
      ? 'written'
      : String(initial?.block.exerciseType ?? 'multiple-choice')
  )
  const [block, set] = useState(() => initial?.block ?? blank(format))
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    getTeacherCatalogue()
      .then(setCatalogue)
      .catch(() =>
        setError('Impossible de charger les matières. Fermez puis rouvrez le formulaire.')
      )
    return () => node.close()
  }, [])
  const subjects = (code: string) => catalogue.find((n) => n.niveauCode === code)?.matieres ?? []
  async function save() {
    if (busy) return
    if (block.type === 'exercise') {
      const issue = problemesBloc(block, '').find((p) => p.gravite === 'bloquant')
      if (issue) {
        setError(issue.message)
        return
      }
    } else if (block.modeCorrection === 'ia' && !block.cleCorrection?.confirmee) {
      setError('Confirmez la clé de correction.')
      return
    }
    setBusy(true)
    try {
      const clean = block.type === 'written' ? block : (blocServi(block) as ExerciseBlock)
      onSave(
        await saveExercise(
          { titre: titre.trim(), niveauCode, matiereCode, block: clean },
          initial?.id
        )
      )
    } catch {
      setError(
        'Enregistrement impossible. Vérifiez le format et les champs de correction, puis réessayez.'
      )
      setBusy(false)
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="exercise-heading"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      className="m-auto w-full max-w-2xl rounded-xl border-2 border-line bg-surface-panel p-5 text-ink"
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <h2 className="font-display text-xl font-extrabold" id="exercise-heading">
          {initial?.id ? 'Modifier l’exercice' : 'Nouvel exercice'}
        </h2>
        <TextInput
          label="Titre"
          value={titre}
          maxLength={160}
          required
          onChange={(e) => title(e.target.value)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectInput
            label="Niveau"
            required
            value={niveauCode}
            onChange={(e) => {
              const code = e.target.value
              level(code)
              subject(
                subjects(code).find((m) => m.matiereCode === defaultSubject)?.matiereCode ?? ''
              )
            }}
          >
            <option value="">{catalogue.length ? 'Choisir…' : 'Chargement…'}</option>
            {catalogue.map((n) => (
              <option key={n.niveauCode} value={n.niveauCode}>
                {n.niveauLibelle}
              </option>
            ))}
          </SelectInput>
          <SelectInput
            label="Matière"
            required
            value={matiereCode}
            onChange={(e) => subject(e.target.value)}
          >
            <option value="">Choisir…</option>
            {subjects(niveauCode).map((m) => (
              <option key={m.matiereCode} value={m.matiereCode}>
                {m.matiereLibelle}
              </option>
            ))}
          </SelectInput>
        </div>
        <SelectInput
          label="Format de l’exercice"
          disabled={!!initial?.id}
          value={format}
          onChange={(e) => {
            select(e.target.value)
            set(blank(e.target.value))
            setError('')
          }}
        >
          {formats.map((f) => (
            <option key={f.label} value={f.preset ?? f.exerciseType}>
              {f.label}
            </option>
          ))}
          <option value="written">Réponse rédigée</option>
        </SelectInput>
        {block.type === 'written' ? (
          <WrittenFields block={block} set={set} />
        ) : (
          <>
            <p className="text-sm text-ink-muted">
              {format === 'paper' ? 'Auto-évaluation' : 'Correction automatique'}
            </p>
            <BlocEditeur
              key={format}
              bloc={block}
              onModifier={(patch) => set({ ...block, ...patch })}
            />
          </>
        )}
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="bip-action" disabled={busy} onClick={onClose}>
            Annuler
          </button>
          {/* Level and subject are required selects whose options come from the catalogue: until it
              has loaded, a prefilled (duplicated) exercise reads as empty and the browser silently
              refuses the submit. */}
          <button
            type="submit"
            className="bip-action bip-primary"
            disabled={busy || !titre.trim() || catalogue.length === 0}
          >
            Enregistrer
          </button>
        </div>
      </form>
    </dialog>
  )
}

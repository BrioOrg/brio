import { useState } from 'react'
import { LibraryEditor } from './library-editor'
import { genId, type Bloc } from '@/lib/cours-editeur'
import { getTeacherSubjects } from '@/lib/teacher-subjects'
import { listExercises, filterItems, initialFilters, type LibraryExercise } from '@/lib/library'
import { TextInput } from '@/components/ui/text-input'

export function LibraryPicker({ onInsert }: { onInsert: (block: Bloc) => void }) {
  const [open, toggle] = useState(false)
  const [items, set] = useState<LibraryExercise[] | null>(null)
  const [failed, fail] = useState(false)
  const [creating, create] = useState(false)
  const [subject, prefer] = useState<string>()
  const [query, search] = useState('')
  function insert({ id, block, titre }: LibraryExercise) {
    onInsert({
      ...(block.type === 'written' ? { type: 'written', titre } : block),
      id: genId(),
      libraryId: id,
    })
    create(false)
    toggle(false)
    search('')
  }
  function load() {
    toggle(true)
    fail(false)
    set(null)
    listExercises()
      .then(set)
      .catch(() => fail(true))
    getTeacherSubjects()
      .then((s) => prefer(s.length === 1 ? s[0] : undefined))
      .catch(() => {})
  }
  return (
    <div className="mb-4">
      <button
        className="bip-action"
        aria-expanded={open}
        onClick={() => (open ? toggle(false) : load())}
      >
        Insérer depuis ma bibliothèque
      </button>
      {open && (
        <div className="mt-2 space-y-3 rounded-lg border border-line bg-surface-panel p-4">
          <button className="bip-action" onClick={() => create(true)}>
            Créer et insérer un exercice
          </button>
          {creating && (
            <LibraryEditor defaultSubject={subject} onClose={() => create(false)} onSave={insert} />
          )}
          {failed ? (
            <p role="alert">
              Chargement impossible. <button onClick={load}>Réessayer</button>
            </p>
          ) : !items ? (
            <p>Chargement…</p>
          ) : items.length === 0 ? (
            <p>Aucun exercice pour l’instant.</p>
          ) : (
            <>
              <TextInput
                label="Rechercher un exercice"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <ul className="max-h-60 divide-y divide-line overflow-auto">
                {filterItems(items, { ...initialFilters, query }).map((item) => (
                  <li key={item.id}>
                    <button
                      className="w-full py-3 text-left hover:underline"
                      onClick={() => insert(item)}
                    >
                      {item.titre} · {item.niveauCode} · {item.matiereCode}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

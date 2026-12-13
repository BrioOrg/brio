import type { SubjectOption } from '@/lib/teacher-subjects'

export function SubjectPicker({
  options,
  selected,
  onChange,
  disabled,
}: {
  options: SubjectOption[]
  selected: string[]
  onChange: (codes: string[]) => void
  disabled?: boolean
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="font-display font-extrabold text-ink">
        Matières enseignées (facultatif)
      </legend>
      <p className="my-2 text-sm text-ink-muted">
        Vous pouvez en choisir plusieurs et créer des contenus dans toutes les matières.
      </p>
      <div className="grid gap-1 sm:grid-cols-2">
        {options.map(({ matiereCode: code, matiereLibelle }) => (
          <label
            key={code}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm text-ink hover:bg-surface-raised"
          >
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 accent-accent"
              checked={selected.includes(code)}
              onChange={(event) =>
                onChange(
                  event.target.checked ? [...selected, code] : selected.filter((s) => s !== code)
                )
              }
            />
            {matiereLibelle}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

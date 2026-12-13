import { useState } from 'react'
import { TextInput } from '@/components/ui/text-input'
import { SelectInput } from '@/components/ui/select-input'
import { initialFilters, type Filters } from '@/lib/library'

export function LibraryFilters({
  value,
  set,
  subjects,
  levels,
}: {
  value: Filters
  set: (v: Filters) => void
  subjects: Map<string, string> | null
  levels: Map<string, string>
}) {
  const [expanded, toggle] = useState(false)
  const bind = (key: keyof Filters) => ({
    value: value[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      set({ ...value, [key]: e.target.value }),
  })
  return (
    <div className="my-5 space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <TextInput
          className="min-w-0 flex-1 basis-40"
          label="Rechercher"
          type="search"
          placeholder="Rechercher un titre"
          {...bind('query')}
        />
        <div className="md:hidden">
          <button className="bip-action" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
            Filtres
          </button>
        </div>
        {Object.keys(value).some(
          (k) => value[k as keyof Filters] !== initialFilters[k as keyof Filters]
        ) && (
          <button className="bip-action" onClick={() => set(initialFilters)}>
            Réinitialiser
          </button>
        )}
      </div>
      <div
        className={
          (expanded ? 'grid' : 'hidden') +
          ' gap-3 md:grid md:grid-cols-2 ' +
          (subjects ? 'lg:grid-cols-4' : 'lg:grid-cols-3')
        }
      >
        {subjects && (
          <SelectInput label="Matière" {...bind('subject')}>
            <option value="">Toutes les matières</option>
            {Array.from(subjects, ([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectInput>
        )}
        <SelectInput label="Niveau" {...bind('level')}>
          <option value="">Tous les niveaux</option>
          {Array.from(levels, ([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </SelectInput>
        <SelectInput label="Date de modification" {...bind('period')}>
          <option value="">Toutes les dates</option>
          <option value="1">Aujourd’hui</option>
          <option value="7">7 derniers jours</option>
          <option value="30">30 derniers jours</option>
          <option value="custom">Période personnalisée</option>
        </SelectInput>
        <SelectInput label="Trier par" {...bind('sort')}>
          <option value="updatedAt">Dernière modification</option>
          <option value="createdAt">Date de création</option>
          <option value="title">Ordre alphabétique</option>
        </SelectInput>
        {value.period === 'custom' && (
          <>
            <TextInput label="Du" type="date" max={value.to} {...bind('from')} />
            <TextInput label="Au" type="date" min={value.from} {...bind('to')} />
          </>
        )}
      </div>
    </div>
  )
}

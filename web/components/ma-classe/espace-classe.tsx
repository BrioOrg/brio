'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { mesClasses, type MaClasse } from '@brio/api-client'

import { messageErreur } from '@/components/messagerie/messagerie-format'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PILL_TAB } from '@/components/ui/page'
import { SelectInput } from '@/components/ui/select-input'
import { Skeleton } from '@/components/ui/skeleton'
import { apiBaseUrl } from '@/lib/api-base-url'

const ONGLETS = [
  { href: '/ma-classe', label: 'À faire' },
  { href: '/ma-classe/cours', label: 'Mes cours' },
  { href: '/ma-classe/exercices', label: 'Exercices' },
]

const ClasseChoisie = createContext<MaClasse | null>(null)

/** The class picked in the Ma classe header; only usable inside EspaceClasse. */
export function useClasseChoisie(): MaClasse {
  const classe = useContext(ClasseChoisie)
  if (!classe) throw new Error('useClasseChoisie must be used inside EspaceClasse')
  return classe
}

/**
 * The class space's frame, kept across its tabs: the header, the class picker and the
 * sub-navigation. The picked class lives here, so switching tabs keeps it and changing it updates
 * the open tab. A student in no class gets the way to join one instead of the tabs.
 */
export function EspaceClasse({ children }: { children: React.ReactNode }) {
  const [classes, setClasses] = useState<MaClasse[] | null>(null)
  const [classeId, setClasseId] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let vivant = true
    mesClasses(apiBaseUrl())
      .then((cs) => {
        if (!vivant) return
        setClasses(cs)
        const requestedClass = new URL(window.location.href).searchParams.get('classe')
        setClasseId(cs.find((item) => item.id === requestedClass)?.id ?? cs[0]?.id ?? null)
      })
      .catch((e) => {
        if (vivant) setErreur(messageErreur(e, 'Impossible de charger ta classe.'))
      })
    return () => {
      vivant = false
    }
  }, [])

  const classe = classes?.find((c) => c.id === classeId) ?? null

  return (
    <main className="bip-width py-6 sm:py-8">
      <div className="flex flex-col gap-5">
        {erreur && (
          <p role="alert" className="font-prose text-sm text-danger">
            {erreur}
          </p>
        )}

        {classes === null && !erreur && <Skeleton className="h-32 w-full" />}

        {classes !== null && classes.length === 0 && (
          <EmptyState
            icon="chalkboard"
            title="Rejoins ta classe avec un code"
            description="Ton prof te donne le code. Tu retrouveras ici tes devoirs, ses cours et le salon de la classe."
            action={
              <Link href="/rejoindre">
                <Button tabIndex={-1}>Rejoindre ma classe</Button>
              </Link>
            }
          />
        )}

        {classes !== null && classe && (
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-5 lg:grid-rows-[auto_auto_auto_1fr] lg:gap-x-6 lg:gap-y-0 lg:[&>*]:mb-5">
            <header className="flex flex-col gap-2 lg:col-span-3">
              <h1 className="bip-title text-ink">{classe.libelle}</h1>
              <p className="flex flex-wrap gap-x-4 gap-y-1 font-prose text-sm text-ink-muted">
                {classe.etablissementNom && <span>{classe.etablissementNom}</span>}
                {classe.anneeScolaire && <span>{classe.anneeScolaire}</span>}
              </p>
              {classe.nomAffiche && (
                <p className="font-prose text-sm text-ink-muted">
                  Dans cette classe tu es{' '}
                  <strong className="font-semibold text-ink">{classe.nomAffiche}</strong>
                </p>
              )}
            </header>

            {classes.length > 1 && (
              <SelectInput
                className="lg:col-span-3"
                label="Classe"
                value={classe.id}
                onChange={(e) => {
                  const selectedClass = e.target.value
                  setClasseId(selectedClass)
                  if (window.location.pathname === '/ma-classe/exercices') {
                    window.history.replaceState(
                      null,
                      '',
                      `/ma-classe/exercices?${new URLSearchParams({ classe: selectedClass })}`
                    )
                  }
                }}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.libelle}
                  </option>
                ))}
              </SelectInput>
            )}

            <div className="lg:col-span-3">
              <OngletsClasse />
            </div>

            <ClasseChoisie.Provider value={classe}>{children}</ClasseChoisie.Provider>
          </div>
        )}
      </div>
    </main>
  )
}

function OngletsClasse() {
  const pathname = usePathname()
  return (
    <nav aria-label="Espace de la classe" className="flex flex-wrap gap-2">
      {ONGLETS.map(({ href, label }) => {
        const actif = pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={actif ? 'page' : undefined}
            className={PILL_TAB}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

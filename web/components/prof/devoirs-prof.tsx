'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import {
  CoursApiError,
  listerDevoirsClasse,
  listerMesClasses,
  type ClasseInfo,
  type DevoirClasseVue,
} from '@brio/api-client'

import { ProfHead } from '@/components/prof/prof-head'
import { RowLink, tintAt } from '@/components/ui/row-link'
import { apiBaseUrl } from '@/lib/api-base-url'

// Accueil des devoirs côté enseignant : ses classes, et pour chacune ses devoirs (F4). Point
// d'entrée pour ouvrir un tableau de bord ou créer un nouveau devoir.

type ClasseAvecDevoirs = { classe: ClasseInfo; devoirs: DevoirClasseVue[] }

export function DevoirsProf() {
  const [donnees, setDonnees] = useState<ClasseAvecDevoirs[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const classes = await listerMesClasses(apiBaseUrl())
        const avecDevoirs = await Promise.all(
          classes.map(async (classe) => ({
            classe,
            devoirs: await listerDevoirsClasse(apiBaseUrl(), classe.id ?? ''),
          }))
        )
        setDonnees(avecDevoirs)
      } catch (e) {
        setErreur(e instanceof CoursApiError ? e.message : 'Chargement impossible.')
      }
    })()
  }, [])

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <ProfHead
        title="Devoirs"
        detail="Suivez les travaux de vos classes."
        action={
          <Link href="/prof/devoirs/nouveau" className="bip-action bip-primary">
            ＋ Nouveau devoir
          </Link>
        }
      />

      <main className="bip-width py-6">
        {erreur && (
          <p className="rounded-lg border border-danger bg-surface-panel px-4 py-2 text-sm text-danger">
            {erreur}
          </p>
        )}
        {!donnees && !erreur && <p className="text-ink-muted">Chargement…</p>}

        {donnees?.length === 0 && (
          <p className="text-ink-muted">
            Tu n’as pas encore de classe.{' '}
            <Link href="/prof/classes" className="font-bold text-accent-ink hover:text-accent">
              Créer ma classe
            </Link>
          </p>
        )}

        {donnees?.map(({ classe, devoirs }) => (
          <section key={classe.id} className="mb-8">
            <h2 className="bip-heading mb-3 text-ink">
              {classe.libelle}{' '}
              <span className="font-prose text-xs font-normal text-ink-muted">
                ({classe.niveauCode})
              </span>
            </h2>
            {devoirs.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm text-ink-muted">
                Aucun devoir pour cette classe.
              </p>
            ) : (
              <ul className="border-t border-line">
                {devoirs.map((d, i) => (
                  <li key={d.id} className="border-b border-line">
                    <RowLink
                      href={`/prof/devoirs/${d.id}`}
                      icon="pencil-simple"
                      tint={tintAt(i + 3)}
                      title={d.titre}
                      detail={`${d.nombreExercices} exercice${d.nombreExercices > 1 ? 's' : ''} · à rendre le ${formatDate(d.echeanceAt)}`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>
    </div>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

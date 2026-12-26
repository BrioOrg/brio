'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { linkedRange, type ExtractLink, type ExtractSpec } from '@brio/content'

import { Extrait } from '@/components/extrait'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

const NOMS = {
  prose: ['paragraphe', 'paragraphes'],
  verse: ['vers', 'vers'],
  theatre: ['réplique', 'répliques'],
} as const

function libelle(spec: ExtractSpec, link: ExtractLink): string {
  if (link.from === undefined) return 'Voir le texte'
  const { from, to } = linkedRange(link, spec.passages.length)
  const [un, plusieurs] = NOMS[spec.layout]
  return from === to
    ? `Voir le texte (${un} ${from})`
    : `Voir le texte (${plusieurs} ${from} à ${to})`
}

/** Opens the text a question is about over the question, so the answer being typed is kept. */
export function TexteLie({ spec, link }: { spec: ExtractSpec; link: ExtractLink }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="sm" className="-ml-3 mb-2 print:hidden">
          <Icon name="book-open" size={16} aria-hidden="true" />
          {libelle(spec, link)}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 motion-safe:data-[state=open]:animate-[fadeIn_var(--duration-slow)_var(--ease-out)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-xl border-t border-line bg-surface-panel px-4 pb-8 pt-4 focus-visible:outline-none sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:border motion-safe:data-[state=open]:animate-[fadeIn_var(--duration-slow)_var(--ease-out)]"
        >
          <div className="mb-3 flex items-center justify-between">
            <Dialog.Title className="font-display text-base font-extrabold text-ink">
              Le texte
            </Dialog.Title>
            <Dialog.Close
              aria-label="Fermer"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Icon name="x" size={18} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Extrait spec={spec} link={link} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

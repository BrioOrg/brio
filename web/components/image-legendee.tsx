'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { pictureUrl, type PictureSpec } from '@brio/content'
import Image from 'next/image'
import { useState } from 'react'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

function Photo({ spec, src, className }: { spec: PictureSpec; src: string; className: string }) {
  return (
    <Image
      src={src}
      alt={spec.alt}
      width={spec.width ?? 1200}
      height={spec.height ?? 800}
      unoptimized
      className={className}
    />
  )
}

function Fenetre({
  titre,
  bouton,
  children,
}: {
  titre: string
  bouton: string
  children: React.ReactNode
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="sm" className="-ml-3 mb-2 print:hidden">
          <Icon name="eye" size={16} aria-hidden="true" />
          {bouton}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 motion-safe:data-[state=open]:animate-[fadeIn_var(--duration-slow)_var(--ease-out)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-2 z-50 flex flex-col rounded-xl border border-line bg-surface-panel p-4 focus-visible:outline-none sm:inset-6 motion-safe:data-[state=open]:animate-[fadeIn_var(--duration-slow)_var(--ease-out)]"
        >
          <div className="mb-3 flex items-center justify-between">
            <Dialog.Title className="font-display text-base font-extrabold text-ink">
              {titre}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Fermer"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Icon name="x" size={18} aria-hidden="true" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The whole picture, or at its real size to move around in: a detail is too small on a phone. */
function Visionneuse({
  spec,
  src,
  zoom = false,
}: {
  spec: PictureSpec
  src: string
  zoom?: boolean
}) {
  const [grande, setGrande] = useState(zoom)
  return (
    <>
      <div
        role="region"
        aria-label={grande ? 'Image agrandie, à faire défiler' : 'Image entière'}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Photo
          spec={spec}
          src={src}
          className={grande ? 'h-auto max-w-none' : 'h-full w-full object-contain'}
        />
      </div>
      <div className="mt-3 flex justify-center">
        <Button variant="ghost" size="sm" onClick={() => setGrande(!grande)}>
          {grande ? 'Voir l’image entière' : 'Agrandir'}
        </Button>
      </div>
    </>
  )
}

/** A picture to study (ADR 0065): its caption, its credit, and a larger view. */
export function ImageLegendee({ id, spec }: { id?: string; spec: PictureSpec }) {
  const src = pictureUrl(spec.asset)
  return (
    <figure id={id} className="my-1">
      {src ? (
        <Photo spec={spec} src={src} className="mx-auto h-auto max-h-[70vh] w-auto rounded-md" />
      ) : (
        // Not a picture of the site: its description, never an outside address.
        <p className="rounded-md border border-line bg-surface-raised p-4 text-center font-prose text-sm italic text-ink-muted">
          {spec.alt}
        </p>
      )}
      <figcaption className="mt-2 text-center font-prose text-sm text-ink">
        {spec.caption && <RichTextRenderer text={spec.caption} />}
        {spec.credit && <span className="block text-xs text-ink-muted">{spec.credit}</span>}
      </figcaption>
      {src && (
        <div className="mt-1 flex justify-center">
          <Fenetre titre="L’image" bouton="Agrandir l’image">
            <Visionneuse spec={spec} src={src} zoom />
          </Fenetre>
        </div>
      )}
    </figure>
  )
}

/** Opens the picture a question is about over the question, so the answer being typed is kept. */
export function ImageLiee({ spec }: { spec: PictureSpec }) {
  const src = pictureUrl(spec.asset)
  if (!src) return null
  return (
    <Fenetre titre="L’image" bouton="Voir l’image">
      <Visionneuse spec={spec} src={src} />
    </Fenetre>
  )
}

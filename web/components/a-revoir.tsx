import type { LeconCompetence } from '@brio/api-client'

import Link from 'next/link'
import { BipArt } from './ui/bip'
import { Icon } from './ui/icon'
import { hrefLecon } from '@/lib/revoir'

/** The competence to review, with a link straight to the lesson that works it. */
export function ARevoir({
  competence,
}: {
  competence: { intitule: string; lecon: LeconCompetence }
}) {
  const { intitule, lecon } = competence
  const titre = lecon.sectionTitre.trim()
  return (
    <section aria-labelledby="a-revoir-heading">
      <h2 id="a-revoir-heading" className="bip-heading">
        À revoir
      </h2>
      <Link href={hrefLecon(lecon)} className="bip-card bip-mint flex items-end gap-2 p-5">
        <span className="flex-1 grid gap-2">
          <strong className="bip-heading">{intitule}</strong>
          <span>{titre ? `Revois : ${titre}` : 'Revois cette leçon'}</span>
          <span className="bip-action mt-2 justify-self-start text-sm">
            Revoir la leçon <Icon name="arrow-right" size={16} />
          </span>
        </span>
        <BipArt name="tomato" className="w-16 sm:w-24" />
      </Link>
    </section>
  )
}

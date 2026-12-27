import type { Piece, PieceKind, VerbForm } from '@brio/content'

type Look = { label: string; tile: string; text: string }

// The colour helps to follow a piece from the stage to the table; its name is always written.
const LOOK: Record<PieceKind, Look> = {
  radical: { label: 'radical', tile: 'bg-tone-1-soft', text: 'text-tone-1' },
  tense: { label: 'marque de temps', tile: 'bg-tone-3-soft', text: 'text-tone-3' },
  person: { label: 'marque de personne', tile: 'bg-tone-2-soft', text: 'text-tone-2' },
  whole: { label: 'forme à retenir', tile: 'bg-surface-raised', text: 'text-ink' },
  auxiliary: { label: 'auxiliaire', tile: 'bg-tone-4-soft', text: 'text-tone-4' },
  participle: { label: 'participe passé', tile: 'bg-tone-1-soft', text: 'text-tone-1' },
  agreement: { label: 'accord', tile: 'bg-tone-2-soft', text: 'text-tone-2' },
}

/** The conditional has two tense marks: the r of the future and the i of the imparfait. */
function labelOf(form: VerbForm, piece: Piece, tenseRank: number) {
  if (piece.kind === 'tense' && form.tense === 'conditionnel-present') {
    return tenseRank === 0 ? 'marque du futur' : 'marque de l’imparfait'
  }
  return LOOK[piece.kind].label
}

/** The form taken apart: each piece above its name. An absent mark is said, not hidden. */
export function FormPieces({
  form,
  piecesRef,
}: {
  form: VerbForm
  piecesRef?: React.Ref<HTMLUListElement>
}) {
  let tense = 0
  return (
    <ul
      ref={piecesRef}
      aria-label="Les morceaux du verbe"
      className="flex flex-wrap items-start justify-center gap-x-2 gap-y-4"
    >
      {form.words.flatMap((word, w) =>
        word.map((piece, p) => {
          const look = LOOK[piece.kind]
          const label = labelOf(form, piece, piece.kind === 'tense' ? tense++ : 0)
          const empty = piece.text === ''
          return (
            <li key={`${w}-${p}`} className="flex w-20 flex-col items-center gap-1 sm:w-24">
              <span
                className={`flex min-h-14 w-full items-center justify-center rounded-lg border-2 px-2 font-display text-2xl font-black text-ink ${
                  empty ? 'border-dashed border-line' : `border-ink ${look.tile}`
                }`}
              >
                {empty ? (
                  <>
                    <span aria-hidden="true" className="text-ink-muted">
                      –
                    </span>
                    <span className="sr-only">rien</span>
                  </>
                ) : (
                  piece.text
                )}
              </span>
              <span className="text-center text-xs font-bold text-ink-muted">{label}</span>
            </li>
          )
        })
      )}
    </ul>
  )
}

/** The form on one line, its pieces coloured. */
export function FormText({ form }: { form: VerbForm }) {
  return (
    <span>
      <span className="text-ink-muted">{form.pronoun}</span>
      {form.words.map((word, w) => (
        <span key={w}>
          {w > 0 && ' '}
          {word.map((piece, p) => (
            <span
              key={p}
              className={`${LOOK[piece.kind].text} ${
                piece.kind === 'radical' || piece.kind === 'participle' ? 'font-bold' : 'font-black'
              }`}
            >
              {piece.text}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

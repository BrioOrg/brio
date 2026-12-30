const ERA = /((?:(?:av|apr)\.\s)?J\.-C\.)/

/** Browsers break « J.-C. » after its hyphen; a date must stay on one line. */
export function unbroken(text: string): React.ReactNode {
  const parts = text.split(ERA)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    )
  )
}

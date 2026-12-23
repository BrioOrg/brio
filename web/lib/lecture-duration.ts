/** Format an estimated reading duration to the nearest five minutes. */
export function formatLectureDuration(minutes: number): string {
  const rounded = minutes > 0 ? Math.max(5, Math.round(minutes / 5) * 5) : 0
  if (rounded < 60) return `${rounded} min`

  const hours = Math.floor(rounded / 60)
  const remainder = rounded % 60
  return remainder === 0 ? `${hours} h` : `${hours} h ${remainder} min`
}

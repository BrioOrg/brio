import { BipArt } from '@/components/ui/bip'

/**
 * The drawings that stage a Brio exercise, by the `scene` name of its catalogue line. A drawing
 * shows only what the statement gives, never a result. Without one, a Bip character stands in.
 */
const SCENES: Record<string, () => React.ReactNode> = { jardin: Jardin }

export function SceneExercice({ name }: { name?: string | null }) {
  const Drawing = name && Object.hasOwn(SCENES, name) ? SCENES[name] : undefined
  return Drawing ? <Drawing /> : <BipArt name="book" className="w-48 sm:w-96" />
}

const INK = 'var(--color-on-tint)'
const HEDGE = [
  ...Array.from({ length: 16 }, (_, i) => [110 + i * 26.6, 60]),
  ...Array.from({ length: 16 }, (_, i) => [110 + i * 26.6, 300]),
  ...Array.from({ length: 8 }, (_, i) => [110, 86.6 + i * 26.6]),
  ...Array.from({ length: 8 }, (_, i) => [510, 86.6 + i * 26.6]),
]
const FLOWERS = [
  [270, 110, 'var(--color-rose)'],
  [330, 160, 'var(--color-spark)'],
  [440, 240, 'var(--color-rose)'],
  [268, 250, 'var(--color-spark)'],
  [462, 190, 'var(--color-rose)'],
] as const

/** « Le périmètre du jardin »: a garden seen from above, x wide and x + 3 long. */
function Jardin() {
  return (
    <svg
      role="img"
      aria-label="Un jardin rectangulaire vu de dessus. Sa longueur est x + 3, sa largeur est x."
      viewBox="84 34 530 376"
      className="h-auto w-full max-w-xl"
      stroke={INK}
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <rect x="110" y="60" width="400" height="240" fill="var(--color-lemon)" />
      {HEDGE.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="15" fill="var(--color-mint)" />
      ))}
      {[96, 226].map((y) => (
        <g key={y}>
          <rect x="146" y={y} width="84" height="40" rx="10" fill="var(--color-apricot)" />
          <path d={`M164 ${y + 27}v-12m24 12v-12m24 12v-12`} />
        </g>
      ))}
      <ellipse cx="428" cy="122" rx="48" ry="26" fill="var(--color-sky)" />
      <path d="M408 120q10-8 20 0t20 0" strokeWidth="3" />
      {FLOWERS.map(([x, y, fill]) => (
        <g key={`${x}-${y}`} strokeWidth="3">
          {[
            [-8, 0],
            [8, 0],
            [0, -8],
            [0, 8],
          ].map(([dx, dy]) => (
            <circle key={`${dx}-${dy}`} cx={x + dx} cy={y + dy} r="7" fill={fill} />
          ))}
          <circle cx={x} cy={y} r="5" fill="var(--color-sun)" />
        </g>
      ))}
      <path d="M112 352H508M124 342l-12 10 12 10M496 342l12 10-12 10M560 62V298M550 74l10-12 10 12M550 286l10 12 10-12" />
      <g
        stroke="none"
        fill={INK}
        textAnchor="middle"
        fontSize="36"
        fontStyle="italic"
        fontWeight="700"
        fontFamily="KaTeX_Main, serif"
      >
        <text x="310" y="396">
          x + 3
        </text>
        <text x="592" y="191">
          x
        </text>
      </g>
    </svg>
  )
}

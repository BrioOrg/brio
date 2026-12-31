import Image from 'next/image'
import Link from 'next/link'
import { Icon } from './icon'

/** The wordmark: « brio » and its orange full stop. */
export function BipLogo({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className="bip-logo rounded-sm">
      brio<span>.</span>
    </Link>
  )
}

export type BipCharacter =
  'book' | 'tomato' | 'pancakes' | 'taxi' | 'percent' | 'calc' | 'plume' | 'globe'

export function BipArt({ name, className }: { name: BipCharacter; className?: string }) {
  return (
    <Image
      alt=""
      src={`/icons/bip/bip-${name}.svg`}
      width={480}
      height={290}
      loading="eager"
      unoptimized
      className={`h-auto ${className ?? ''}`}
    />
  )
}

export function BipAction({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="bip-action bip-primary" href={href}>
      {children}
      <Icon name="arrow-right" size={18} />
    </Link>
  )
}

export function BipProgress({ value, max }: { value: number; max: number }) {
  if (max <= 0) return null
  const count = Math.min(max, 12)
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <div
        role="progressbar"
        aria-label="Sections lues"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="bip-meter"
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} data-read={i < Math.round((value / max) * count)} />
        ))}
      </div>
      {value} sur {max}
    </div>
  )
}

export function BipFeature({
  href,
  title,
  detail,
  action,
  character,
}: {
  href: string
  title: React.ReactNode
  detail: string
  action: string
  character: BipCharacter
}) {
  return (
    <Link
      href={href}
      className="bip-feature bip-card bip-sky grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-5 px-4 py-5 sm:p-7"
    >
      <div>
        <h2 className="bip-title">{title}</h2>
        <p className="mt-2">{detail}</p>
      </div>
      <BipArt name={character} className="w-16 sm:row-span-2 sm:w-44" />
      <span className="bip-action bip-primary col-span-2 sm:col-span-1 sm:justify-self-start">
        {action}
        <Icon name="arrow-right" size={18} />
      </span>
    </Link>
  )
}

export function BipLevel({ code, label }: { code: string; label: string }) {
  if (!/^[3-6]e$/.test(code)) return label
  return (
    <>
      <span aria-hidden="true">
        {code[0]}
        <sup>e</sup>
      </span>
      <span className="sr-only">{label}</span>
    </>
  )
}

import Link from 'next/link'

import { Icon } from '@/components/ui/icon'

export function Retour({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold underline underline-offset-4"
    >
      <Icon name="arrow-left" size={18} />
      <span>{children}</span>
    </Link>
  )
}

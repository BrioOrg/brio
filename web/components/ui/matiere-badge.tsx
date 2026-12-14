import { Icon } from './icon'
import { styleMatiere, type MatiereRepere } from '@/lib/matiere-style'

export function MatiereBadge({ matiere }: { matiere?: MatiereRepere }) {
  const style = styleMatiere(matiere?.code)
  return (
    <span
      className={`${style.tint} inline-flex w-fit items-center gap-1.5 rounded-pill px-3 py-1 font-prose text-xs font-extrabold`}
    >
      <Icon name={style.icon} size={16} />
      {matiere?.libelle ?? style.label}
    </span>
  )
}

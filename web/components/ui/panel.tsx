type PanelProps = {
  raised?: boolean
  className?: string
  children: React.ReactNode
}

export function Panel({ raised = false, className = '', children }: PanelProps) {
  return (
    <div
      className={[
        'rounded-xl border-2 border-line p-4 sm:p-5',
        raised ? 'bg-surface-raised' : 'bg-surface-panel',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}

'use client'

import { useState } from 'react'
import { terminerSurPapier } from '@brio/api-client'
import { Button } from '@/components/ui/button'
import { apiBaseUrl } from '@/lib/api-base-url'

export function PaperHomework({ id, completed }: { id: string; completed: boolean }) {
  const [state, setState] = useState(completed ? 'done' : 'ready')

  async function submit() {
    setState('sending')
    try {
      await terminerSurPapier(apiBaseUrl(), id)
      setState('done')
    } catch {
      setState('error')
    }
  }

  return (
    <div className="my-4 space-y-2">
      {state === 'done' ? (
        <p role="status">Devoir rendu.</p>
      ) : (
        <>
          <p>Ton professeur verra que tu as terminé, sans connaître ton auto-évaluation.</p>
          <Button disabled={state === 'sending'} onClick={submit}>
            J’ai terminé mon auto-évaluation
          </Button>
          {state === 'error' && <p role="alert">Impossible de rendre ton devoir. Réessaie.</p>}
        </>
      )}
    </div>
  )
}

'use client'

import { createContext } from 'react'

/** True under an app shell: its top bar carries the logo and account actions, so pages don't. */
export const ShellContext = createContext(false)

/** The provider as a component, so a Server Component layout can render it. */
export function ShellProvider({ children }: { children: React.ReactNode }) {
  return <ShellContext.Provider value={true}>{children}</ShellContext.Provider>
}

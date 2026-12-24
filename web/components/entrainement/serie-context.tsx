'use client'

import { createContext, useContext } from 'react'

/** Lets an exercise tell the series it sits in how it was answered. Null outside a series. */
export const SerieContext = createContext<((id: string, reussi: boolean) => void) | null>(null)

export function useSerie() {
  return useContext(SerieContext)
}

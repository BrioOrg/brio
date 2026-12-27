'use client'

import { useCallback, useEffect, useRef } from 'react'

import { distance, duration, ease } from '@/lib/motion-tokens'

/**
 * The motion of the French tools, within the budget of docs/design/MOTION.md: transform and opacity
 * only, no overshoot, nothing idle, nothing under reduced motion, and any press ends it. The screen
 * is always complete without it.
 */

type Controls = { complete(): void; finished: Promise<unknown> }
type Animate = (
  el: Element,
  keyframes: Record<string, number[]>,
  options: { duration: number; ease: number[]; delay?: number }
) => Controls

let animate: Animate | null = null

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useToolMotion(enabled: boolean) {
  const running = useRef(new Set<Controls>())

  useEffect(() => {
    if (!enabled || animate) return
    void import('@/components/chapitre-interactif/motion-animate').then((m) => {
      animate = m.animate as unknown as Animate
    })
  }, [enabled])

  const finish = useCallback(() => {
    for (const c of running.current) c.complete()
    running.current.clear()
  }, [])

  const play = useCallback(
    (el: Element, keyframes: Record<string, number[]>, options: Parameters<Animate>[2]) => {
      if (!enabled || !animate || reduced()) return
      const controls = animate(el, keyframes, options)
      running.current.add(controls)
      void controls.finished.then(() => running.current.delete(controls))
    },
    [enabled]
  )

  /** The pieces of a form rise one after the other. */
  const rise = useCallback(
    (elements: Iterable<Element>) => {
      let i = 0
      for (const el of elements) {
        play(
          el,
          { y: [distance['beat-rise'], 0], opacity: [0, 1] },
          {
            duration: duration.beat / 1000,
            delay: (i++ * duration.stagger) / 1000,
            ease: [...ease.standard.bezier],
          }
        )
      }
    },
    [play]
  )

  /** An element slides from where it was to where it now stands. */
  const slideFrom = useCallback(
    (el: Element, x: number, y: number) => {
      play(
        el,
        { x: [x, 0], y: [y, 0] },
        { duration: duration['slide-in'] / 1000, ease: [...ease.standard.bezier] }
      )
    },
    [play]
  )

  return { finish, rise, slideFrom }
}

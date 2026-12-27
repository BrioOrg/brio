'use client'

import { useRef } from 'react'

/** Under this distance (px), a press is a tap: it selects the group. */
const THRESHOLD = 8

/**
 * Drags a group along the sentence with a mouse, a pen or a finger. A vertical swipe still scrolls
 * the page (`touch-action: pan-y` on the tile), and the arrow buttons do the same work for the
 * keyboard: dragging is never the only way (WCAG 2.5.7).
 */
export function useTileDrag(
  tiles: () => { index: number; el: HTMLElement }[],
  onDrop: (index: number, to: number) => void
) {
  const drag = useRef<{ index: number; x: number; y: number; moving: boolean } | null>(null)
  const justDragged = useRef(false)

  function end(el: HTMLElement) {
    drag.current = null
    el.style.transform = ''
    el.style.zIndex = ''
  }

  return {
    /** True once after a drag: the click that follows it selects nothing. */
    swallowClick() {
      const was = justDragged.current
      justDragged.current = false
      return was
    },
    handlers: (index: number) => ({
      onPointerDown(e: React.PointerEvent<HTMLElement>) {
        justDragged.current = false
        if (e.button !== 0) return
        drag.current = { index, x: e.clientX, y: e.clientY, moving: false }
      },
      onPointerMove(e: React.PointerEvent<HTMLElement>) {
        const d = drag.current
        if (!d || d.index !== index) return
        const dx = e.clientX - d.x
        const dy = e.clientY - d.y
        if (!d.moving) {
          if (Math.hypot(dx, dy) < THRESHOLD) return
          d.moving = true
          e.currentTarget.setPointerCapture(e.pointerId)
        }
        e.currentTarget.style.transform = `translate(${dx}px, ${dy}px)`
        e.currentTarget.style.zIndex = '1'
      },
      onPointerUp(e: React.PointerEvent<HTMLElement>) {
        const d = drag.current
        const el = e.currentTarget
        end(el)
        if (!d?.moving) return
        justDragged.current = true
        // The dragged tile is back in its place: the nearest tile to the pointer gives the rank.
        let best = { rank: 0, distance: Infinity }
        tiles().forEach((tile, rank) => {
          const box = tile.el.getBoundingClientRect()
          const x = Math.max(box.left - e.clientX, 0, e.clientX - box.right)
          const y = Math.max(box.top - e.clientY, 0, e.clientY - box.bottom)
          const distance = Math.hypot(x, y)
          if (distance < best.distance) best = { rank, distance }
        })
        onDrop(index, best.rank)
      },
      onPointerCancel(e: React.PointerEvent<HTMLElement>) {
        end(e.currentTarget)
      },
    }),
  }
}

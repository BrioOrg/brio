'use client'

import { useState } from 'react'

const price = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

// The receipt is available only for this authored problem. A changed statement
// falls back to the standard exercise until its illustration is reviewed.
export const taxiStatement = 'Un taxi coûte 3 € de prise en charge plus 1,50 € par kilomètre.'
export function TicketTaxi() {
  const [km, setKm] = useState(1)
  const fare = km * 1.5
  return (
    <div className="bip-notebook">
      <div className="bip-ticket">
        <div className="bip-checks" />
        <div className="text-center tracking-widest font-black text-xl my-2">TAXI</div>
        <div className="flex justify-between">
          <span>Prise en charge</span>
          <span>{price.format(3)}</span>
        </div>
        <div className="flex justify-between">
          <span>{km} km × 1,50 €</span>
          <span>{price.format(fare)}</span>
        </div>
        <div className="mt-2 border-t border-dashed pt-2 flex justify-between font-black">
          <span>TOTAL</span>
          <output>{price.format(3 + fare)}</output>
        </div>
      </div>
      <div className="flex flex-col-reverse sm:flex-row gap-2 items-center justify-center">
        <button
          type="button"
          aria-label="Retirer un kilomètre"
          disabled={km === 0}
          onClick={() => setKm(km - 1)}
        >
          −
        </button>
        <span className="tabular-nums text-center min-w-14">{km} km</span>
        <button
          type="button"
          aria-label="Ajouter un kilomètre"
          disabled={km === 4}
          onClick={() => setKm(km + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}

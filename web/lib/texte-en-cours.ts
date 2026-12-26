/**
 * The text of a writing task (ADR 0063), kept in this tab only so that a reload does not lose it.
 * One key per account, and all of them go at logout: a school computer serves several students.
 */
const PREFIXE = 'brio.texte-en-cours.'

const cle = (compteId: string, page: string, bloc: string) =>
  `${PREFIXE}${compteId}.${page}#${bloc}`

export function lireTexte(compteId: string, page: string, bloc: string): string {
  try {
    return window.sessionStorage.getItem(cle(compteId, page, bloc)) ?? ''
  } catch {
    return ''
  }
}

export function retenirTexte(compteId: string, page: string, bloc: string, texte: string) {
  try {
    if (texte) window.sessionStorage.setItem(cle(compteId, page, bloc), texte)
    else window.sessionStorage.removeItem(cle(compteId, page, bloc))
  } catch {
    // Storage refused or full: the text stays on screen, only a reload would lose it.
  }
}

export function oublierTextes() {
  try {
    for (const k of Object.keys(window.sessionStorage)) {
      if (k.startsWith(PREFIXE)) window.sessionStorage.removeItem(k)
    }
  } catch {
    // Storage refused: nothing was kept.
  }
}

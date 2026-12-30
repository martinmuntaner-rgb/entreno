// Traduce una prescripción a instrucciones sin siglas: qué se hace en cada serie, con cuántas reps y qué peso.
import type { Ejercicio, Prescripcion } from '../data/types.ts'

export interface PasoSerie { n: number; tipo: 'normal' | '10+10' | 'fallo'; titulo: string; detalle: string }

/** Las técnicas de intensidad van solo en aislados: si se sustituye por un compuesto, la última serie es normal. */
export const lleva10mas10 = (pr: Prescripcion, ej: Ejercicio) => pr.tecnica === '10+10' && ej.tipo === 'aislado'
export const llevaFallo = (pr: Prescripcion, ej: Ejercicio) => !!pr.alFallo && ej.tipo === 'aislado'

const redondear = (kg: number, inc: number) => Math.round(Math.round(kg / inc) * inc * 100) / 100

/** Primera parte del 10+10. Si las series normales son de 12 o más reps, 10 reps pesadas piden un poco más de peso. */
export function pesoParte1(kg: number, pr: Prescripcion, ej: Ejercicio): number {
  return pr.repMin >= 12 ? Math.max(kg + ej.incremento, redondear(kg * 1.07, ej.incremento)) : kg
}
/** Segunda parte del 10+10: 25-30 % menos. */
export const pesoParte2 = (kg: number, ej: Ejercicio) => redondear(kg * 0.72, ej.incremento)

export const porLado = (ej: Ejercicio) => (ej.lado ? ` con cada ${ej.lado}` : '')
const plural = (n: number) => `${n} ${n === 1 ? 'serie' : 'series'}`

export function descanso(seg: number): string {
  const m = Math.floor(seg / 60), s = seg % 60
  return [m ? `${m} min` : '', s ? `${s} s` : ''].filter(Boolean).join(' ')
}

/** Una línea: «2 series: 1 de 10 a 12 repeticiones + 1 de 10+10». */
export function resumen(pr: Prescripcion, ej: Ejercicio): string {
  const reps = `${pr.repMin} a ${pr.repMax} repeticiones${porLado(ej)}`
  if (!lleva10mas10(pr, ej)) return `${plural(pr.series)} de ${reps}${llevaFallo(pr, ej) ? ' (la última, al fallo)' : ''}`
  if (pr.series === 1) return `1 serie de 10+10${porLado(ej)}`
  return `${plural(pr.series)}: ${pr.series - 1} de ${reps} + 1 de 10+10${porLado(ej)}`
}

/** «Tenés que terminar cuando te queden…» en palabras. */
export function esfuerzo([a, b]: [number, number]): string {
  if (a === 0 && b === 1) return 'Terminá cuando no te salga ninguna más o te quede 1, siempre con buena técnica.'
  return `Terminá cuando sientas que podrías hacer ${a === b ? a : `${a} o ${b}`} más con buena técnica.`
}

export function detalleSeries(pr: Prescripcion, ej: Ejercicio): PasoSerie[] {
  return Array.from({ length: pr.series }, (_, i) => {
    const n = i + 1, ultima = n === pr.series
    if (ultima && lleva10mas10(pr, ej)) return {
      n, tipo: '10+10' as const, titulo: `10 pesadas + 10 con menos peso${porLado(ej)}`,
      detalle: `Hacé 10 repeticiones pesadas, bajá el peso 25-30 % y, sin descansar, hacé 10 más. Son 20 repeticiones y cuentan como 1 serie.${ej.lado ? ` Completá las 20 con un ${ej.lado} antes de pasar al otro.` : ''}`,
    }
    if (ultima && llevaFallo(pr, ej)) return {
      n, tipo: 'fallo' as const, titulo: `${pr.repMin} a ${pr.repMax} o más repeticiones${porLado(ej)}, al fallo`,
      detalle: 'Mismo peso. Seguí hasta que no te salga ni una más con buena técnica.',
    }
    return { n, tipo: 'normal' as const, titulo: `${pr.repMin} a ${pr.repMax} repeticiones${porLado(ej)}`, detalle: esfuerzo(pr.rir) }
  })
}

/** Cómo se cuenta el peso que se anota, para que siempre sea igual. */
export function comoAnotarPeso(ej: Ejercicio): string {
  const n = ej.nombre.toLowerCase()
  if (ej.id === 'dominadas') return 'Anotá solo el peso extra que cuelgues (0 si es con tu peso).'
  if (ej.id === 'hiperextension-45') return 'Anotá el peso del disco (0 si es con tu peso).'
  if (ej.id === 'triceps-sobre-cabeza-mancuerna' || ej.id === 'remo-unilateral-mancuerna') return 'Anotá el peso de la mancuerna.'
  if (n.includes('mancuernas')) return 'Anotá el peso de una sola mancuerna.'
  if (n.includes('polea')) return 'Anotá el número que marca la polea.'
  if (n.includes('con barra')) return 'Anotá el total: barra + discos de los dos lados.'
  return 'Anotá el peso que marca la máquina; si lleva discos, la suma de todos.'
}

/** Qué tener preparado para bajar el peso sin descansar. */
export function prepararBajada(ej: Ejercicio): string {
  const n = ej.nombre.toLowerCase()
  if (n.includes('mancuerna')) return 'Antes de empezar, dejá las mancuernas más livianas al lado del banco.'
  if (n.includes('barra z')) return 'Antes de empezar, dejá al lado una segunda barra más liviana, o discos chicos para sacar rápido.'
  return 'Para bajar el peso, cambiá el perno de lugar y seguí.'
}

// Cálculos puros (sin UI) para que se puedan probar.
import type { Diario, Prescripcion, SerieHecha, SesionHecha } from '../data/types.ts'

export function sumarDias(fecha: string, d: number): string {
  const t = new Date(fecha + 'T12:00:00')
  t.setDate(t.getDate() + d)
  return t.toISOString().slice(0, 10)
}

const prom = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

/** Promedio de peso de los 7 días que terminan en `fecha` (exige al menos 4 pesadas). */
export function promedio7(diario: Diario[], fecha: string, campo: 'peso' | 'pasos' | 'sueñoHoras' | 'energia' | 'hambre' = 'peso', minimo = 4): number | null {
  const desde = sumarDias(fecha, -6)
  const xs = diario.filter((d) => d.fecha >= desde && d.fecha <= fecha && typeof d[campo] === 'number').map((d) => d[campo] as number)
  return xs.length >= minimo ? prom(xs) : null
}

export function cambioSemanalPct(diario: Diario[], fecha: string): number | null {
  const a = promedio7(diario, fecha)
  const b = promedio7(diario, sumarDias(fecha, -7))
  if (a == null || b == null) return null
  return ((a - b) / b) * 100
}

/** 1RM estimado (Epley) usando repeticiones + RIR; solo si el total es ≤ 15. */
export function e1rm(kg: number, reps: number, rir = 0): number | null {
  const total = reps + Math.max(0, rir)
  if (kg <= 0 || reps <= 0 || total > 15) return null
  return kg * (1 + total / 30)
}

export interface Historial { fecha: string; series: SerieHecha[]; mejorE1rm: number | null }

export function historialEjercicio(sesiones: SesionHecha[], id: string): Historial[] {
  return sesiones
    .filter((s) => s.terminada)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .flatMap((s) => s.ejercicios.filter((e) => e.ejercicio === id && e.series.length).map((e) => ({
      fecha: s.fecha,
      series: e.series,
      mejorE1rm: Math.max(...e.series.map((x) => e1rm(x.kg, x.reps, x.rir) ?? 0)) || null,
    })))
}

export type Accion = 'subir' | 'mantener' | 'bajar' | 'elegir' | 'revisar-dolor'
export interface Sugerencia { accion: Accion; kg: number | null; repsObjetivo: string; motivo: string }

const redondear = (kg: number, inc: number) => Math.round(kg / inc) * inc

/**
 * Progresión doble. No sube carga solo por completar reps: exige RIR dentro de lo previsto,
 * técnica correcta y sin dolor.
 */
export function sugerirCarga(pr: Prescripcion, incremento: number, hist: Historial[]): Sugerencia {
  const ult = hist[hist.length - 1]
  const rango = `${pr.repMin}-${pr.repMax}`
  if (!ult) return { accion: 'elegir', kg: null, repsObjetivo: rango, motivo: `Primera vez: elegí una carga que te deje ${pr.rir[0]}-${pr.rir[1]} reps en reserva.` }
  const s = ult.series
  // La serie de 10+10 tiene otras reps y a veces otro peso: la progresión se decide con las series normales.
  const sin10mas10 = s.filter((x) => !x.parte2 && !x.sinParte2)
  const normales = sin10mas10.length ? sin10mas10 : s
  const kg = Math.max(...normales.map((x) => x.kg))
  const deTrabajo = normales.filter((x) => x.kg === kg)
  const necesarias = pr.series - (s.length - normales.length)
  if (s.some((x) => x.dolor >= 4)) return { accion: 'revisar-dolor', kg, repsObjetivo: rango, motivo: 'La última vez marcaste dolor ≥ 4. Mantené o usá el sustituto; si se repite, consultá a un profesional.' }
  if (s.some((x) => !x.tecnicaOk)) return { accion: 'mantener', kg, repsObjetivo: rango, motivo: 'Marcaste técnica rota: repetí la carga hasta que salga limpia.' }
  if (deTrabajo[0].reps < pr.repMin) {
    const nuevo = redondear(kg * 0.95, incremento)
    return { accion: 'bajar', kg: nuevo < kg ? nuevo : kg - incremento, repsObjetivo: rango, motivo: `No llegaste al mínimo (${pr.repMin}). Bajá ~5 % y reconstruí.` }
  }
  const completo = deTrabajo.length >= necesarias && deTrabajo.every((x) => x.reps >= pr.repMax && x.rir >= pr.rir[0])
  if (completo) {
    const nuevo = Math.max(kg + incremento, redondear(kg * 1.025, incremento))
    return { accion: 'subir', kg: nuevo, repsObjetivo: `${pr.repMin}+`, motivo: `Completaste ${pr.repMax} reps en todas las series con el RIR previsto. Subí a ${nuevo} kg y volvé a ${pr.repMin} reps.` }
  }
  return { accion: 'mantener', kg, repsObjetivo: rango, motivo: 'Mantené la carga y buscá +1 rep en alguna serie.' }
}

/** Estancado = 3 sesiones seguidas sin mejorar el 1RM estimado más de 1 %. */
export function estancado(hist: Historial[]): boolean {
  const xs = hist.slice(-4).map((h) => h.mejorE1rm).filter((x): x is number => x != null)
  if (xs.length < 4) return false
  const ref = xs[0]
  return xs.slice(1).every((x) => x <= ref * 1.01)
}

/** Mejora real = las 2 últimas sesiones superan en >2 % a la mejor de las 3 anteriores (filtra el ruido de un día). */
export function mejoraReal(hist: Historial[]): boolean {
  const xs = hist.map((h) => h.mejorE1rm ?? 0)
  if (xs.length < 4) return false
  const ult2 = xs.slice(-2)
  const antes = Math.max(...xs.slice(-5, -2))
  return antes > 0 && ult2.every((x) => x > antes * 1.02)
}

export function record(hist: Historial[]): { kg: number; reps: number; fecha: string; e1rm: number } | null {
  let mejor: { kg: number; reps: number; fecha: string; e1rm: number } | null = null
  for (const h of hist) for (const s of h.series) {
    const v = e1rm(s.kg, s.reps, s.rir)
    if (v && (!mejor || v > mejor.e1rm)) mejor = { kg: s.kg, reps: s.reps, fecha: h.fecha, e1rm: v }
  }
  return mejor
}

export function volumenSesion(s: SesionHecha): number {
  return s.ejercicios.reduce((a, e) => a + e.series.reduce((b, x) => b + x.kg * x.reps + (x.parte2 ? x.parte2.kg * x.parte2.reps : 0), 0), 0)
}

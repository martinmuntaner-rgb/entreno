import type { Prescripcion, Semana, Sesion, Tecnica } from './types'

// Semana 1 aprobada como transición. Semanas 2+ son PROVISORIAS hasta aprobar el plan de 12 semanas:
// repiten la estructura, bajan el RIR a 1-2 y agregan 10+10 en la última serie de algunos aislados.

const p = (
  ejercicio: string, objetivo: string, series: number, repMin: number, repMax: number,
  rir: [number, number], descansoSeg: number, extra: Partial<Prescripcion> = {},
): Prescripcion => ({ ejercicio, objetivo, series, repMin, repMax, rir, descansoSeg, aproximacion: false, tecnica: 'ninguna', ...extra })

const R: [number, number] = [1, 2]

const base: Sesion[] = [
  { id: 'inf-a', nombre: 'Tren inferior A · cuádriceps', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('sentadilla-barra', 'Básico principal de cuádriceps', 3, 6, 8, R, 180, { aproximacion: true }),
    p('peso-muerto-rumano', 'Femorales en estiramiento', 3, 8, 10, R, 150),
    p('prensa', 'Volumen de cuádriceps', 2, 10, 12, R, 120),
    p('curl-femoral-sentado', 'Femorales (posición larga)', 3, 10, 12, R, 90),
    p('extension-cuadriceps', 'Aislamiento de cuádriceps', 2, 12, 15, R, 90),
    p('gemelos-pie', 'Gemelos', 3, 10, 15, R, 75),
  ] },
  { id: 'sup-a', nombre: 'Tren superior A', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('press-inclinado-mancuernas', 'Básico de pecho superior', 3, 6, 10, R, 150, { aproximacion: true }),
    p('remo-pecho-apoyado', 'Grosor de espalda', 3, 8, 12, R, 120),
    p('jalon-pecho', 'Dorsales', 2, 8, 12, R, 120),
    p('press-hombros', 'Hombro anterior', 2, 8, 12, R, 120),
    p('elevaciones-laterales', 'Hombro lateral', 3, 12, 15, R, 75),
    p('curl-inclinado', 'Bíceps en estiramiento', 2, 10, 12, R, 90),
    p('triceps-sobre-cabeza', 'Tríceps en estiramiento', 2, 10, 12, R, 90),
  ] },
  { id: 'carrera-mie', nombre: 'Carrera suave', tipo: 'carrera', pasos: 12000, prescripciones: [],
    carrera: { tipo: 'suave', kmMin: 6, kmMax: 8, nota: 'Zona 2: ritmo ~6:00-6:20/km, podés hablar en frases. Mejor a la mañana (24 h antes de piernas).' } },
  { id: 'inf-b', nombre: 'Tren inferior B · femorales y glúteos', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('sentadilla-hack', 'Básico de cuádriceps (variante)', 3, 8, 10, R, 150, { aproximacion: true }),
    p('curl-femoral-acostado', 'Femorales', 3, 8, 12, R, 90),
    p('sentadilla-bulgara', 'Unilateral', 2, 8, 10, R, 120, { porLado: true }),
    p('hip-thrust', 'Glúteos', 2, 10, 12, R, 120),
    p('extension-cuadriceps', 'Aislamiento de cuádriceps', 2, 12, 15, R, 90),
    p('gemelos-sentado', 'Gemelos (sóleo)', 3, 12, 15, R, 75),
    p('crunch-polea', 'Abdominales', 2, 10, 15, R, 60),
  ] },
  { id: 'sup-b', nombre: 'Tren superior B', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('press-plano', 'Básico de pecho', 3, 6, 8, R, 180, { aproximacion: true }),
    p('dominadas', 'Dorsales', 3, 6, 10, R, 150),
    p('remo-unilateral', 'Espalda', 2, 8, 12, R, 90),
    p('aperturas-polea', 'Pecho aislado', 2, 10, 15, R, 90),
    p('elevaciones-laterales', 'Hombro lateral', 3, 12, 20, R, 75),
    p('deltoide-posterior', 'Hombro posterior', 2, 12, 15, R, 60),
    p('curl-martillo', 'Bíceps y braquial', 2, 10, 12, R, 90),
    p('triceps-polea', 'Tríceps', 2, 10, 12, R, 90),
  ] },
  { id: 'carrera-sab', nombre: 'Carrera suave larga', tipo: 'carrera', pasos: 12000, prescripciones: [],
    carrera: { tipo: 'larga-suave', kmMin: 8, kmMax: 10, nota: 'Zona 2, mismo ritmo cómodo. Es por gusto: si las piernas están pesadas, acortá.' } },
  { id: 'descanso', nombre: 'Descanso', tipo: 'descanso', pasos: 12000, prescripciones: [] },
]

const DIAS = ['inf-a', 'sup-a', 'carrera-mie', 'inf-b', 'sup-b', 'carrera-sab', 'descanso']
const CON_10MAS10 = new Set(['extension-cuadriceps', 'curl-inclinado', 'curl-martillo', 'triceps-polea', 'triceps-sobre-cabeza'])

export const INICIO_PLAN = '2026-12-21'

export function sesionesDeSemana(n: number): Sesion[] {
  if (n <= 1) return base
  return base.map((s) => ({
    ...s,
    prescripciones: s.prescripciones.map((x) => ({
      ...x,
      rir: (CON_10MAS10.has(x.ejercicio) ? [0, 1] : [1, 2]) as [number, number],
      tecnica: (CON_10MAS10.has(x.ejercicio) ? '10+10' : 'ninguna') as Tecnica,
    })),
  }))
}

export function sesion(n: number, id: string): Sesion {
  const s = sesionesDeSemana(n).find((x) => x.id === id)
  if (!s) throw new Error(`Sesión desconocida: ${id}`)
  return s
}

function sumarDias(fecha: string, d: number): string {
  const t = new Date(fecha + 'T12:00:00')
  t.setDate(t.getDate() + d)
  return t.toISOString().slice(0, 10)
}

export const SEMANAS: Semana[] = Array.from({ length: 12 }, (_, i) => ({
  numero: i + 1,
  bloque: Math.floor(i / 4) + 1,
  inicio: sumarDias(INICIO_PLAN, i * 7),
  objetivo: i === 0
    ? 'Transición: fijar cargas con RIR 1-2, sin técnicas de intensidad.'
    : 'Provisoria: misma estructura con progresión doble; 10+10 en la última serie de aislados de cuádriceps, bíceps y tríceps.',
  provisoria: i > 0,
  dias: DIAS,
}))

export const TECNICAS: Record<Tecnica, string> = {
  ninguna: '',
  '10+10': '10+10 (solo la última serie): 10 reps pesadas a RIR 0-1 → bajá ~25-30 % el peso sin descanso (<15 s) → 10 reps más cerca del fallo. Cuenta como una sola serie. Si la técnica se rompe, cortás.',
}

export function semanaDeFecha(fecha: string): number {
  const ms = new Date(fecha + 'T12:00:00').getTime() - new Date(INICIO_PLAN + 'T12:00:00').getTime()
  return Math.min(12, Math.max(1, Math.floor(ms / (7 * 864e5)) + 1))
}

export function sesionDeFecha(fecha: string): string {
  const dow = (new Date(fecha + 'T12:00:00').getDay() + 6) % 7 // 0 = lunes
  return DIAS[dow]
}

export { sumarDias }

import { ejercicio } from './ejercicios.ts'
import type { Prescripcion, Semana, Sesion, Tecnica } from './types'

// Plan de 12 semanas aprobado el 21/12/2026 (ver 04-plan-12-semanas.md).
// Bloque 1 (1-4) base · Bloque 2 (5-8) más carga, 8 = liviana · Bloque 3 (9-12) pico, 12 = cierre.

const p = (
  ejercicio: string, objetivo: string, series: number, repMin: number, repMax: number, descansoSeg: number, extra: Partial<Prescripcion> = {},
): Prescripcion => ({ ejercicio, objetivo, series, repMin, repMax, rir: [1, 2], descansoSeg, aproximacion: false, tecnica: 'ninguna', ...extra })

const base: Sesion[] = [
  { id: 'inf-a', nombre: 'Tren inferior A · cuádriceps', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('sentadilla-barra', 'Básico principal de cuádriceps', 3, 6, 8, 180, { aproximacion: true }),
    p('peso-muerto-rumano', 'Femorales en estiramiento', 3, 8, 10, 150),
    p('prensa', 'Volumen de cuádriceps', 2, 10, 12, 120),
    p('curl-femoral-sentado', 'Femorales (posición larga)', 3, 10, 12, 90),
    p('extension-cuadriceps', 'Aislamiento de cuádriceps', 2, 12, 15, 90),
    p('gemelos-pie', 'Gemelos', 3, 10, 15, 75),
  ] },
  { id: 'sup-a', nombre: 'Tren superior A', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('press-inclinado-mancuernas', 'Básico de pecho superior', 3, 6, 10, 150, { aproximacion: true }),
    p('remo-pecho-apoyado', 'Grosor de espalda', 3, 8, 12, 120),
    p('jalon-pecho', 'Dorsales', 2, 8, 12, 120),
    p('press-hombros', 'Hombro anterior', 2, 8, 12, 120),
    p('elevaciones-laterales', 'Hombro lateral', 3, 12, 15, 75),
    p('curl-inclinado', 'Bíceps en estiramiento', 2, 10, 12, 90),
    p('triceps-sobre-cabeza', 'Tríceps en estiramiento', 2, 10, 12, 90),
  ] },
  { id: 'carrera-mie', nombre: 'Carrera suave', tipo: 'carrera', pasos: 12000, prescripciones: [],
    carrera: { tipo: 'suave', kmMin: 6, kmMax: 8, nota: 'Zona 2: ritmo ~6:00-6:20/km, podés hablar en frases. Mejor a la mañana (24 h antes de piernas).' } },
  { id: 'inf-b', nombre: 'Tren inferior B · femorales y glúteos', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('sentadilla-hack', 'Básico de cuádriceps (variante)', 3, 8, 10, 150, { aproximacion: true }),
    p('curl-femoral-acostado', 'Femorales', 3, 8, 12, 90),
    p('sentadilla-bulgara', 'Unilateral', 2, 8, 10, 120),
    p('hip-thrust', 'Glúteos', 2, 10, 12, 120),
    p('extension-cuadriceps', 'Aislamiento de cuádriceps', 2, 12, 15, 90),
    p('gemelos-sentado', 'Gemelos (sóleo)', 3, 12, 15, 75),
    p('crunch-polea', 'Abdominales', 2, 10, 15, 60),
  ] },
  { id: 'sup-b', nombre: 'Tren superior B', tipo: 'fuerza', pasos: 10000, prescripciones: [
    p('press-plano', 'Básico de pecho', 3, 6, 8, 180, { aproximacion: true }),
    p('dominadas', 'Dorsales', 3, 6, 10, 150),
    p('remo-unilateral', 'Espalda', 2, 8, 12, 90),
    p('aperturas-polea', 'Pecho aislado', 2, 10, 15, 90),
    p('elevaciones-laterales', 'Hombro lateral', 3, 12, 20, 75),
    p('deltoide-posterior', 'Hombro posterior', 2, 12, 15, 60),
    p('curl-martillo', 'Bíceps y braquial', 2, 10, 12, 90),
    p('triceps-polea', 'Tríceps', 2, 10, 12, 90),
  ] },
  { id: 'carrera-sab', nombre: 'Carrera suave larga', tipo: 'carrera', pasos: 12000, prescripciones: [],
    carrera: { tipo: 'larga-suave', kmMin: 8, kmMax: 10, nota: 'Zona 2, mismo ritmo cómodo. Es por gusto: si las piernas están pesadas, acortá.' } },
  { id: 'descanso', nombre: 'Descanso', tipo: 'descanso', pasos: 12000, prescripciones: [] },
]

const DIAS = ['inf-a', 'sup-a', 'carrera-mie', 'inf-b', 'sup-b', 'carrera-sab', 'descanso']
const ROTA_B2: Record<string, string> = { 'curl-inclinado': 'curl-predicador', 'remo-unilateral': 'remo-polea-baja', 'triceps-polea': 'press-frances' }
const ROTA_B3: Record<string, string> = { 'curl-martillo': 'curl-bayesiano', 'hip-thrust': 'hiperextension-45' }
const BASICOS = new Set(['sentadilla-barra', 'press-plano', 'press-inclinado-mancuernas', 'dominadas'])
const BRAZOS = new Set(['curl-inclinado', 'curl-martillo', 'triceps-sobre-cabeza', 'triceps-polea', 'curl-predicador', 'press-frances', 'curl-bayesiano'])
const CON_10MAS10 = new Set(['extension-cuadriceps', ...BRAZOS])

export const INICIO_PLAN = '2026-12-21'
const LIVIANAS = new Set([8])

// Semanas livianas anticipadas que confirmó el usuario en la revisión semanal (las setea el store).
let descargasExtra = new Set<number>()
export function configurarDescargas(xs: number[] | undefined) { descargasExtra = new Set(xs ?? []) }

export const bloqueDe = (n: number) => Math.min(3, Math.floor((n - 1) / 4) + 1)
export const esLiviana = (n: number) => LIVIANAS.has(n) || descargasExtra.has(n)

function prescribir(n: number, x: Prescripcion, sesionId: string): Prescripcion {
  const b = bloqueDe(n)
  let id = x.ejercicio
  if (b >= 2 && ROTA_B2[id]) id = ROTA_B2[id]
  if (b >= 3 && ROTA_B3[id]) id = ROTA_B3[id]
  const ej = ejercicio(id)
  const r: Prescripcion = { ...x, ejercicio: id }

  // Rangos de los básicos
  if (BASICOS.has(id)) {
    if (b === 2) { r.repMin = 5; r.repMax = 8 }
    if (b === 3) { r.repMin = 6; r.repMax = 10 }
  }
  // Series
  if (n >= 3 && (BRAZOS.has(id) || (id === 'elevaciones-laterales' && sesionId === 'sup-a'))) r.series = x.series + 1
  if (b >= 2 && id === 'aperturas-polea') r.series = 3
  if ((n === 10 || n === 11) && id === 'extension-cuadriceps') r.series = 3

  // Esfuerzo y técnicas
  const aislado = ej.tipo === 'aislado'
  if (n === 1) { r.rir = [1, 2]; r.tecnica = 'ninguna' }
  else {
    r.rir = aislado ? [0, 1] : [1, 2]
    r.tecnica = (CON_10MAS10.has(id) ? '10+10' : 'ninguna') as Tecnica
    if ((n === 10 || n === 11) && aislado && r.tecnica === 'ninguna') r.alFallo = true
  }

  // Semanas livianas
  if (n === 12) { r.series = Math.max(1, Math.round(r.series * 0.6)); r.rir = [2, 3]; r.tecnica = 'ninguna'; r.alFallo = false }
  if (esLiviana(n)) { r.series = Math.max(1, Math.ceil(r.series / 2)); r.rir = [3, 3]; r.tecnica = 'ninguna'; r.alFallo = false }
  return r
}

export function sesionesDeSemana(n: number): Sesion[] {
  const corta = n === 12 || esLiviana(n)
  return base.map((s) => ({
    ...s,
    prescripciones: s.prescripciones.map((x) => prescribir(n, x, s.id)),
    ...(s.id === 'carrera-sab' && corta ? { carrera: { ...s.carrera!, kmMin: 6, kmMax: 8, nota: 'Semana liviana: 6-8 km en zona 2.' } } : {}),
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

function objetivo(n: number): string {
  if (esLiviana(n)) return 'Semana liviana: mitad de series, RIR 3, sin 10+10, mismas cargas. Recuperar para el bloque siguiente.'
  if (n === 1) return 'Transición: fijar cargas con RIR 1-2, sin técnicas de intensidad.'
  if (n === 2) return 'Entra el 10+10 en la última serie de cuádriceps (extensión), bíceps y tríceps. En los ejercicios aislados terminás cada serie cuando te queda 1 repetición más, o ninguna.'
  if (n <= 4) return '+1 serie en los ejercicios de brazos y en laterales del martes. Progresión doble.'
  if (n <= 7) return 'Más carga: básicos en 5-8 reps. Rotan curl predicador, remo en polea baja y press francés.'
  if (n === 9) return 'Pico: básicos en 6-10 reps. Rotan curl bayesiano e hiperextensiones a 45°.'
  if (n <= 11) return 'Pico: +1 serie de extensión de cuádriceps; última serie de aislados de máquina o polea al fallo técnico.'
  return 'Cierre: −40 % de series, RIR 2-3. Medir cintura y fotos para armar el ciclo siguiente.'
}

export function semanas(): Semana[] {
  return Array.from({ length: 12 }, (_, i) => ({
    numero: i + 1, bloque: bloqueDe(i + 1), inicio: sumarDias(INICIO_PLAN, i * 7),
    objetivo: objetivo(i + 1), provisoria: false, dias: DIAS,
  }))
}
export const SEMANAS = semanas()

export const TECNICAS: Record<Tecnica, string> = {
  ninguna: '',
  '10+10': '10+10 va solo en la última serie de los ejercicios que lo indican: 10 repeticiones pesadas, bajás el peso 25-30 % y, sin descansar, 10 más. Son 20 repeticiones y cuentan como 1 serie. Ejemplo: «2 series: 1 de 10 a 12 + 1 de 10+10» = hacés 10 a 12, descansás, y después hacés 10 + 10. Si la técnica se rompe, cortás ahí.',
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

// Modelo de datos. Todo vive en el teléfono (localStorage). Fechas en formato YYYY-MM-DD.

export type Musculo =
  | 'cuadriceps' | 'femorales' | 'gluteos' | 'gemelos' | 'pecho' | 'espalda'
  | 'hombros' | 'deltoide-posterior' | 'biceps' | 'triceps' | 'abdominales'

export interface Video {
  titulo: string
  canal: string
  url: string
  idioma: string
  duracion: string | null
  publicado: string | null
  inicio_seg: number | null
  cues: string[]
  errores: string[]
  razon: string
  confianza: 'alta' | 'media' | 'baja'
  verificado_oembed: boolean
}

export interface Ejercicio {
  id: string
  nombre: string
  musculo: Musculo
  secundarios?: Musculo[]
  tipo: 'compuesto' | 'aislado'
  incremento: number // kg mínimos para subir carga
  cues: string[]
  errores: string[]
  lado?: 'brazo' | 'pierna' // se hace de a un lado: las repeticiones son por cada uno
  sustituto: string // id
  sustitutoDolor: string // id o texto libre
  variantes?: string[] // mismo movimiento con otro equipo, si no está la máquina
}

export type Tecnica = 'ninguna' | '10+10'

export interface Prescripcion {
  ejercicio: string // id
  objetivo: string // rol dentro de la sesión
  series: number
  repMin: number
  repMax: number
  rir: [number, number] // rango objetivo
  descansoSeg: number
  aproximacion: boolean
  tecnica: Tecnica
  alFallo?: boolean // última serie al fallo técnico
}

export type TipoDia = 'fuerza' | 'carrera' | 'descanso'

export interface Sesion {
  id: string // ej. 'inf-a'
  nombre: string
  tipo: TipoDia
  pasos: number
  prescripciones: Prescripcion[]
  carrera?: { tipo: 'suave' | 'larga-suave'; kmMin: number; kmMax: number; nota: string }
}

export interface Semana {
  numero: number
  bloque: number
  inicio: string // lunes
  objetivo: string
  provisoria: boolean
  dias: string[] // ids de sesión, lunes→domingo
}

// --- Registros del usuario ---

export interface SerieHecha {
  kg: number
  reps: number
  rir: number
  tecnicaOk: boolean
  dolor: number // 0-10
  parte2?: { kg: number; reps: number } // segunda parte del 10+10
  sinParte2?: boolean // era la serie de 10+10 pero solo se hizo la primera parte
}

export interface EjercicioHecho {
  ejercicio: string // id realmente hecho (puede ser sustituto)
  original: string // id prescripto
  series: SerieHecha[]
  nota?: string
}

export interface SesionHecha {
  id: string // uuid
  fecha: string
  semana: number
  sesion: string
  ejercicios: EjercicioHecho[]
  terminada: boolean
  duracionMin?: number
  nota?: string
}

export interface Carrera {
  id: string
  fecha: string
  km: number
  minutos: number
  tipo: 'suave' | 'moderada' | 'larga' | 'intervalos' | 'recuperacion'
  esfuerzo: number // 1-10
  piernasPesadas: boolean
  nota?: string
}

export interface Diario {
  fecha: string
  peso?: number
  cintura?: number
  pasos?: number
  sueñoHoras?: number
  sueñoCalidad?: number // 1-5
  hambre?: number // 1-5
  energia?: number // 1-5
  digestion?: number // 1-5
  comidasCumplidas?: number // de 4
  comidaLibre?: boolean
  proteina?: number
  calorias?: number
  nota?: string
}

export type Recomendacion =
  | 'mantener' | 'progresar' | 'repetir-semana' | 'reducir-carga' | 'reducir-volumen'
  | 'reorganizar-running' | 'revisar-alimentacion' | 'descargar' | 'consultar-profesional'

export interface Revision {
  id: string
  semana: number
  fecha: string
  respuestas: { fatiga: number; motivacion: number; dolorArticular: boolean; nota?: string }
  hallazgos: { pregunta: string; respuesta: string; datos: string }[]
  recomendacion: Recomendacion
  explicacion: string
  cambioPropuesto?: string
  confirmada: boolean | null
}

export interface Ajuste {
  id: string
  fecha: string
  variable: string
  anterior: string
  nuevo: string
  motivo: string
  evidencia: string
  confirmado: boolean
}

export interface Perfil {
  nombre: string
  edad: number
  sexo: string
  alturaCm: number
  objetivo: string
  dias: string
  equipamiento: string
  unidades: 'kg'
  tema: 'oscuro' | 'claro'
  inicioPlan: string
}

export interface ComidaDieta { comida: string; items: string[] }
export interface Dieta { origen: string; nota: string; comidas: ComidaDieta[]; indicaciones: string[] }

/** Archivo de inicio: datos personales que no van en el código público. */
export interface ArchivoInicio { tipo: 'entreno-inicio'; perfil?: Partial<Perfil>; dieta?: Dieta; referencias?: Record<string, number>; pesoInicial?: number }

export interface Estado {
  version: 1
  modo: 'real' | 'demo'
  perfil: Perfil
  dieta?: Dieta
  referencias?: Record<string, number>
  pesoInicial?: number
  semanasDescarga?: number[]
  sesiones: SesionHecha[]
  carreras: Carrera[]
  diario: Diario[]
  revisiones: Revision[]
  ajustes: Ajuste[]
}

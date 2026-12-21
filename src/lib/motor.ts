// Motor de revisión semanal: reglas fijas y transparentes. No diagnostica nada.
import type { Estado, Recomendacion } from '../data/types.ts'
import { cambioSemanalPct, historialEjercicio, promedio7, sumarDias } from './calculos.ts'

export interface EntradaRevision { fatiga: number; motivacion: number; dolorArticular: boolean }
export interface Hallazgo { pregunta: string; respuesta: string; datos: string }
export interface Resultado {
  hallazgos: Hallazgo[]
  recomendacion: Recomendacion
  explicacion: string
  cambioPropuesto?: string
  faltan: string[]
}

const PIERNAS = new Set(['sentadilla-barra', 'sentadilla-hack', 'prensa', 'peso-muerto-rumano', 'sentadilla-bulgara', 'hip-thrust', 'extension-cuadriceps', 'curl-femoral-sentado', 'curl-femoral-acostado'])
const f1 = (n: number) => n.toFixed(1).replace('.', ',')

/** `fin` = domingo de la semana revisada; `semana` = número de semana del plan. */
export function revisar(s: Estado, fin: string, semana: number, r: EntradaRevision): Resultado {
  const ini = sumarDias(fin, -6)
  const enSemana = <T extends { fecha: string }>(xs: T[]) => xs.filter((x) => x.fecha >= ini && x.fecha <= fin)
  const sesiones = enSemana(s.sesiones).filter((x) => x.terminada)
  const carreras = enSemana(s.carreras)
  const diario = enSemana(s.diario)
  const faltan: string[] = []
  const H: Hallazgo[] = []

  // 1. Rendimiento: compara el mejor 1RM estimado de cada ejercicio con su sesión anterior.
  let suben = 0, bajan = 0, igual = 0, piernasBajan = 0
  const hechos = new Set(sesiones.flatMap((x) => x.ejercicios.map((e) => e.ejercicio)))
  for (const id of hechos) {
    const h = historialEjercicio(s.sesiones, id).filter((x) => x.fecha <= fin)
    const ult = h[h.length - 1], prev = h[h.length - 2]
    if (!ult?.mejorE1rm || !prev?.mejorE1rm || ult.fecha < ini) continue
    const d = (ult.mejorE1rm - prev.mejorE1rm) / prev.mejorE1rm
    if (d > 0.01) suben++
    else if (d < -0.02) { bajan++; if (PIERNAS.has(id)) piernasBajan++ }
    else igual++
  }
  const comparables = suben + bajan + igual
  H.push({ pregunta: '¿Progreso en rendimiento?', respuesta: comparables === 0 ? 'Sin datos comparables todavía' : suben >= bajan ? 'Sí' : 'Baja',
    datos: `${suben} ejercicios suben, ${igual} iguales, ${bajan} bajan (1RM estimado vs. sesión anterior)` })
  if (comparables === 0) faltan.push('Al menos 2 sesiones del mismo ejercicio para comparar')

  // 2. Peso
  const p7 = promedio7(s.diario, fin)
  const cambio = cambioSemanalPct(s.diario, fin)
  H.push({ pregunta: '¿Cómo se mueve el promedio de peso?', respuesta: p7 == null ? 'Faltan pesadas' : cambio == null ? `${f1(p7)} kg (sin semana previa)` : `${f1(p7)} kg (${cambio >= 0 ? '+' : ''}${cambio.toFixed(2).replace('.', ',')} %/semana)`,
    datos: `${diario.filter((d) => d.peso).length} pesadas esta semana (mínimo 4)` })
  if (p7 == null) faltan.push('Pesarte al menos 4 días por semana')

  // 3. Cintura
  const cint = s.diario.filter((d) => d.cintura && d.fecha <= fin).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const cU = cint[cint.length - 1], cP = cint[cint.length - 2]
  const dC = cU && cP ? cU.cintura! - cP.cintura! : null
  H.push({ pregunta: '¿Cómo se mueve la cintura?', respuesta: dC == null ? 'Falta una segunda medición' : `${dC > 0 ? '+' : ''}${f1(dC)} cm`, datos: cU ? `Última: ${f1(cU.cintura!)} cm (${cU.fecha})` : 'Sin mediciones' })
  if (dC == null) faltan.push('Medir la cintura 1 vez por semana')

  // 4. Recuperación
  const sueño = promedio7(s.diario, fin, 'sueñoHoras', 3)
  const energia = promedio7(s.diario, fin, 'energia', 3)
  const dolorSeries = sesiones.flatMap((x) => x.ejercicios.flatMap((e) => e.series.filter((y) => y.dolor >= 4).map(() => e.ejercicio)))
  H.push({ pregunta: '¿Cómo está la recuperación?', respuesta: r.fatiga >= 8 || (sueño != null && sueño < 6.5) ? 'Comprometida' : 'Aceptable',
    datos: `Fatiga ${r.fatiga}/10 · sueño ${sueño == null ? 's/d' : f1(sueño) + ' h'} · energía ${energia == null ? 's/d' : f1(energia) + '/5'} · series con dolor ≥4: ${dolorSeries.length}` })

  // 5. Adherencia
  const comidas = diario.filter((d) => d.comidasCumplidas != null)
  const pctComidas = comidas.length ? (comidas.reduce((a, d) => a + d.comidasCumplidas!, 0) / (comidas.length * 4)) * 100 : null
  const libres = diario.filter((d) => d.comidaLibre).length
  const pasosOk = diario.filter((d) => d.pasos != null).length
  H.push({ pregunta: '¿Cómo está la adherencia?', respuesta: sesiones.length >= 4 && (pctComidas == null || pctComidas >= 80) ? 'Buena' : 'Mejorable',
    datos: `${sesiones.length}/4 sesiones · comidas ${pctComidas == null ? 's/d' : Math.round(pctComidas) + ' %'} · ${libres} comidas libres (pauta: 1-2) · pasos cargados ${pasosOk}/7 días` })

  // 6. Running
  const km = carreras.reduce((a, c) => a + c.km, 0)
  const pesadas = carreras.filter((c) => c.piernasPesadas).length
  const interfiere = pesadas > 0 && piernasBajan > 0
  H.push({ pregunta: '¿El running interfiere?', respuesta: interfiere ? 'Posible' : 'No se ve', datos: `${f1(km)} km en ${carreras.length} salidas · piernas pesadas en ${pesadas} · ejercicios de piernas que bajan: ${piernasBajan}` })

  // 7. Decisión: una sola recomendación principal, en orden de prioridad.
  let rec: Recomendacion = 'mantener'
  let exp = 'Sin señales para cambiar: seguí con el plan y la progresión doble.'
  let cambio_: string | undefined
  const rendimientoBaja = comparables > 0 && bajan > suben
  const dolorRepetido = new Set(dolorSeries).size > 0 && s.revisiones.slice(-1)[0]?.respuestas.dolorArticular

  if (dolorRepetido || (r.dolorArticular && dolorSeries.length >= 3)) {
    rec = 'consultar-profesional'; exp = 'Dolor articular que se repite. Antes de seguir subiendo carga conviene que lo evalúe un kinesiólogo o médico.'
    cambio_ = 'Usar el sustituto en los ejercicios con dolor hasta la consulta.'
  } else if (r.dolorArticular || dolorSeries.length > 0) {
    rec = 'reducir-carga'; exp = 'Marcaste dolor. Bajá la carga o usá el sustituto en esos ejercicios; si sigue la semana que viene, la recomendación pasa a consulta profesional.'
    cambio_ = `Ejercicios con dolor: ${[...new Set(dolorSeries)].join(', ') || 'según tu marca'}.`
  } else if (r.fatiga >= 8 && (rendimientoBaja || (sueño != null && sueño < 6.5))) {
    rec = semana >= 4 ? 'descargar' : 'reducir-volumen'
    exp = semana >= 4 ? 'Fatiga alta + rendimiento o sueño en baja: toca una semana de descarga.' : 'Fatiga alta con rendimiento o sueño en baja: bajá una serie por ejercicio esta semana.'
    cambio_ = semana >= 4 ? 'Semana de descarga: mitad de series, RIR 3, sin 10+10.' : 'Una serie menos por ejercicio, mismo RIR.'
  } else if (interfiere) {
    rec = 'reorganizar-running'; exp = 'Piernas pesadas después de correr y caída en ejercicios de piernas.'
    cambio_ = 'Correr el miércoles a la mañana y bajar 1-2 km, siempre en zona 2.'
  } else if (sesiones.length < 3) {
    rec = 'repetir-semana'; exp = 'Menos de 3 sesiones: repetí la semana antes de progresar.'
  } else if (semana >= 3 && cambio != null && dC != null && cambio > 0.5 && dC > 0.5) {
    rec = 'revisar-alimentacion'; exp = 'El peso sube más de 0,5 %/semana y la cintura también.'
    cambio_ = 'Propuesta: bajar ~150 kcal (p. ej. 30 g de arroz crudo menos por día). Evaluar 2 semanas.'
  } else if (semana >= 3 && cambio != null && cambio < -0.5 && rendimientoBaja) {
    rec = 'revisar-alimentacion'; exp = 'El peso baja más de 0,5 %/semana y el rendimiento cae.'
    cambio_ = 'Propuesta: subir ~150-200 kcal (p. ej. 40-50 g de arroz crudo más por día). Evaluar 2 semanas.'
  } else if (r.motivacion <= 3 && rendimientoBaja) {
    rec = 'reducir-volumen'; exp = 'Motivación baja y rendimiento en baja.'
    cambio_ = 'Una serie menos por ejercicio durante 1 semana.'
  } else if (suben > 0 && suben >= bajan) {
    rec = 'progresar'; exp = 'Hay progreso y la recuperación acompaña: seguí subiendo según la regla de cada ejercicio.'
  }
  if (semana < 3 && rec === 'mantener') exp += ' Semanas 1-2 = observación: no se tocan calorías.'

  return { hallazgos: H, recomendacion: rec, explicacion: exp, cambioPropuesto: cambio_, faltan }
}

export const NOMBRE_REC: Record<Recomendacion, string> = {
  mantener: 'Mantener', progresar: 'Progresar', 'repetir-semana': 'Repetir la semana', 'reducir-carga': 'Reducir carga',
  'reducir-volumen': 'Reducir volumen', 'reorganizar-running': 'Reorganizar running', 'revisar-alimentacion': 'Revisar alimentación',
  descargar: 'Descargar', 'consultar-profesional': 'Consultar a un profesional',
}

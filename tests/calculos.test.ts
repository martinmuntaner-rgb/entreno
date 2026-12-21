import { test } from 'node:test'
import assert from 'node:assert/strict'
import { e1rm, promedio7, cambioSemanalPct, sugerirCarga, estancado, mejoraReal, type Historial } from '../src/lib/calculos.ts'
import { revisar } from '../src/lib/motor.ts'
import type { Prescripcion, Estado } from '../src/data/types.ts'

const pr: Prescripcion = { ejercicio: 'x', objetivo: '', series: 3, repMin: 6, repMax: 8, rir: [1, 2], descansoSeg: 120, aproximacion: false, tecnica: 'ninguna' }
const serie = (kg: number, reps: number, rir = 2, extra = {}) => ({ kg, reps, rir, tecnicaOk: true, dolor: 0, ...extra })
const h = (series: ReturnType<typeof serie>[], fecha = '2026-12-21'): Historial => ({ fecha, series, mejorE1rm: Math.max(...series.map((s) => e1rm(s.kg, s.reps, s.rir) ?? 0)) })

test('e1rm Epley con RIR y tope de 15', () => {
  assert.equal(e1rm(100, 8, 2), 100 * (1 + 10 / 30))
  assert.equal(e1rm(100, 14, 2), null)
  assert.equal(e1rm(0, 5), null)
})

test('promedio de 7 días exige 4 pesadas', () => {
  const d = ['2026-12-15', '2026-12-16', '2026-12-17'].map((fecha, i) => ({ fecha, peso: 88 + i }))
  assert.equal(promedio7(d, '2026-12-21'), null)
  d.push({ fecha: '2026-12-21', peso: 90 })
  assert.equal(promedio7(d, '2026-12-21'), (88 + 89 + 90 + 90) / 4)
})

test('cambio semanal en %', () => {
  const d = []
  for (let i = 0; i < 14; i++) d.push({ fecha: `2026-12-${String(8 + i).padStart(2, '0')}`, peso: i < 7 ? 88 : 88.88 })
  assert.ok(Math.abs(cambioSemanalPct(d, '2026-12-21')! - 1) < 1e-9)
})

test('progresión: sube solo con rango completo, RIR previsto y técnica', () => {
  assert.equal(sugerirCarga(pr, 2.5, []).accion, 'elegir')
  const sube = sugerirCarga(pr, 2.5, [h([serie(100, 8), serie(100, 8), serie(100, 8, 1)])])
  assert.equal(sube.accion, 'subir'); assert.equal(sube.kg, 102.5)
  assert.equal(sugerirCarga(pr, 2.5, [h([serie(100, 8, 0), serie(100, 8), serie(100, 8)])]).accion, 'mantener') // RIR 0 < previsto
  assert.equal(sugerirCarga(pr, 2.5, [h([serie(100, 8), serie(100, 8, 2, { tecnicaOk: false }), serie(100, 8)])]).accion, 'mantener')
  assert.equal(sugerirCarga(pr, 2.5, [h([serie(100, 8), serie(100, 8, 2, { dolor: 5 }), serie(100, 8)])]).accion, 'revisar-dolor')
  const baja = sugerirCarga(pr, 2.5, [h([serie(100, 5), serie(100, 5), serie(100, 4)])])
  assert.equal(baja.accion, 'bajar'); assert.equal(baja.kg, 95)
  assert.equal(sugerirCarga(pr, 2.5, [h([serie(100, 7), serie(100, 7), serie(100, 6)])]).accion, 'mantener')
})

test('estancado y mejora real', () => {
  const plano = [100, 100, 100.5, 99].map((kg, i) => h([serie(kg, 8)], `2026-12-0${i + 1}`))
  assert.equal(estancado(plano), true)
  const sube = [100, 100, 100, 104, 105].map((kg, i) => h([serie(kg, 8)], `2026-12-0${i + 1}`))
  assert.equal(mejoraReal(sube), true)
  assert.equal(estancado(sube), false)
})

test('motor: dolor manda sobre todo y nunca oculta los datos', () => {
  const st = { version: 1, modo: 'demo', perfil: {} as never, sesiones: [], carreras: [], diario: [], revisiones: [], ajustes: [] } as Estado
  const r = revisar(st, '2026-12-27', 1, { fatiga: 5, motivacion: 7, dolorArticular: true })
  assert.equal(r.recomendacion, 'reducir-carga')
  assert.equal(r.hallazgos.length, 6)
  assert.ok(r.faltan.length > 0)
  const r2 = revisar(st, '2026-12-27', 1, { fatiga: 5, motivacion: 7, dolorArticular: false })
  assert.equal(r2.recomendacion, 'repetir-semana') // 0 sesiones
})

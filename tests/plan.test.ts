import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sesionesDeSemana, configurarDescargas, esLiviana } from '../src/data/plan.ts'
import { ejercicio } from '../src/data/ejercicios.ts'

// Series directas por músculo principal, como en la sección 7 del plan.
function series(n: number) {
  const t: Record<string, number> = {}
  for (const s of sesionesDeSemana(n)) for (const p of s.prescripciones) {
    const m = ejercicio(p.ejercicio).musculo
    t[m] = (t[m] ?? 0) + p.series
  }
  return t
}

test('volumen por bloque coincide con el plan aprobado', () => {
  const s1 = series(1), s3 = series(3), s5 = series(5), s10 = series(10)
  assert.equal(s1.cuadriceps, 14); assert.equal(s1.femorales, 9); assert.equal(s1.pecho, 8); assert.equal(s1.espalda, 10)
  assert.equal(s1.biceps, 4); assert.equal(s1.triceps, 4); assert.equal(s1.hombros, 8) // 6 laterales + 2 press
  assert.equal(s3.biceps, 6); assert.equal(s3.triceps, 6); assert.equal(s3.hombros, 9)
  assert.equal(s5.pecho, 9); assert.equal(s5.biceps, 6); assert.equal(s5.espalda, 10)
  assert.equal(s10.cuadriceps, 16)
})

test('técnicas: sin 10+10 en semana 1, sí desde la 2, nunca en livianas', () => {
  const tec = (n: number) => sesionesDeSemana(n).flatMap((s) => s.prescripciones).filter((p) => p.tecnica === '10+10').length
  assert.equal(tec(1), 0); assert.ok(tec(2) > 0); assert.equal(tec(8), 0); assert.equal(tec(12), 0)
  assert.ok(sesionesDeSemana(10).flatMap((s) => s.prescripciones).some((p) => p.alFallo))
  assert.ok(!sesionesDeSemana(9).flatMap((s) => s.prescripciones).some((p) => p.alFallo))
})

test('rotaciones y rangos por bloque', () => {
  const ids = (n: number) => sesionesDeSemana(n).flatMap((s) => s.prescripciones.map((p) => p.ejercicio))
  assert.ok(ids(4).includes('curl-inclinado') && !ids(5).includes('curl-inclinado') && ids(5).includes('curl-predicador'))
  assert.ok(ids(9).includes('curl-bayesiano') && ids(9).includes('hiperextension-45'))
  const sent = (n: number) => sesionesDeSemana(n)[0].prescripciones[0]
  assert.deepEqual([sent(5).repMin, sent(5).repMax], [5, 8])
  assert.deepEqual([sent(9).repMin, sent(9).repMax], [6, 10])
})

test('semana liviana: mitad de series, RIR 3, carrera corta; descarga anticipada', () => {
  const l = sesionesDeSemana(8)
  assert.equal(l[0].prescripciones[0].series, 2); assert.deepEqual(l[0].prescripciones[0].rir, [3, 3])
  assert.equal(l[5].carrera!.kmMax, 8)
  assert.equal(esLiviana(6), false)
  configurarDescargas([6]); assert.equal(esLiviana(6), true); configurarDescargas([])
})

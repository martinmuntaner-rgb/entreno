import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EJERCICIOS, ejercicio } from '../src/data/ejercicios.ts'
import { PASOS } from '../src/data/pasos.ts'
import { sesionesDeSemana } from '../src/data/plan.ts'
import { detalleSeries, pesoParte1, pesoParte2, resumen } from '../src/lib/explicar.ts'
import { sugerirCarga } from '../src/lib/calculos.ts'

const pr = (n: number, id: string) => sesionesDeSemana(n).flatMap((s) => s.prescripciones).find((p) => p.ejercicio === id)!

test('todos los ejercicios tienen paso a paso', () => {
  for (const e of EJERCICIOS) assert.ok((PASOS[e.id]?.length ?? 0) >= 3, e.id)
  assert.equal(Object.keys(PASOS).length, EJERCICIOS.length)
})

test('el resumen dice cuántas series son normales y cuál es 10+10', () => {
  const ej = ejercicio('curl-inclinado')
  assert.equal(resumen(pr(1, ej.id), ej), '2 series de 10 a 12 repeticiones')
  assert.equal(resumen(pr(2, ej.id), ej), '2 series: 1 de 10 a 12 repeticiones + 1 de 10+10')
  assert.equal(resumen(pr(3, ej.id), ej), '3 series: 2 de 10 a 12 repeticiones + 1 de 10+10')
  assert.equal(resumen(pr(2, 'sentadilla-bulgara'), ejercicio('sentadilla-bulgara')), '2 series de 8 a 10 repeticiones con cada pierna')
})

test('las 12 semanas: tantas instrucciones como series, y 10+10 solo en la última', () => {
  for (let n = 1; n <= 12; n++) for (const p of sesionesDeSemana(n).flatMap((s) => s.prescripciones)) {
    const d = detalleSeries(p, ejercicio(p.ejercicio))
    assert.equal(d.length, p.series)
    assert.ok(d.slice(0, -1).every((x) => x.tipo === 'normal'))
    assert.equal(d[d.length - 1].tipo === '10+10', p.tecnica === '10+10')
  }
})

test('sin 10+10 si se sustituye por un compuesto', () => {
  assert.ok(detalleSeries(pr(2, 'extension-cuadriceps'), ejercicio('sentadilla-hack')).every((x) => x.tipo === 'normal'))
})

test('pesos del 10+10', () => {
  const ext = ejercicio('extension-cuadriceps'), curl = ejercicio('curl-inclinado')
  assert.equal(pesoParte1(60, pr(2, ext.id), ext), 65)
  assert.equal(pesoParte1(14, pr(2, curl.id), curl), 14)
  assert.equal(pesoParte2(14, curl), 10)
})

test('la serie de 10+10 no frena ni baja la progresión', () => {
  const p = pr(2, 'extension-cuadriceps')
  const base = { rir: 1, tecnicaOk: true, dolor: 0 }
  const h = (reps: number) => [{ fecha: '2026-12-31', mejorE1rm: null, series: [{ ...base, kg: 60, reps }, { ...base, kg: 65, reps: 10, parte2: { kg: 47.5, reps: 10 } }] }]
  const sube = sugerirCarga(p, 2.5, h(15))
  assert.equal(sube.accion, 'subir'); assert.equal(sube.kg, 62.5)
  const cortada = h(13); cortada[0].series[1] = { ...base, kg: 65, reps: 10, sinParte2: true } as never
  assert.equal(sugerirCarga(p, 2.5, cortada).kg, 60)
  const igual = sugerirCarga(p, 2.5, h(13))
  assert.equal(igual.accion, 'mantener'); assert.equal(igual.kg, 60)
})

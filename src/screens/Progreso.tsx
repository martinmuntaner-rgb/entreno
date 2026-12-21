import { useState } from 'preact/hooks'
import { EJERCICIOS } from '../data/ejercicios'
import { historialEjercicio, promedio7, record, sumarDias, volumenSesion } from '../lib/calculos'
import { hoy, useEstado } from '../lib/store'
import { Card, Linea, fechaCorta, num } from '../ui/comp'

export function Progreso({ irA }: { irA: (r: string) => void }) {
  const s = useEstado()
  const [rango, setRango] = useState<28 | 84>(28)
  const fin = hoy()
  const desde = sumarDias(fin, -rango + 1)
  const diario = s.diario.filter((d) => d.fecha >= desde).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const pesos = diario.filter((d) => d.peso).map((d) => [d.fecha, d.peso!] as [string, number])
  const prom = diario.map((d) => [d.fecha, promedio7(s.diario, d.fecha)] as [string, number | null]).filter((x): x is [string, number] => x[1] != null)
  const cint = diario.filter((d) => d.cintura).map((d) => [d.fecha, d.cintura!] as [string, number])

  // Semanas (lunes a domingo)
  const semanas: { ini: string; ses: number; km: number; vol: number; pasos: number | null; comidas: number | null; libres: number }[] = []
  const dow = (new Date(fin + 'T12:00:00').getDay() + 6) % 7
  let lunes = sumarDias(fin, -dow)
  for (let i = 0; i < rango / 7; i++) {
    const dom = sumarDias(lunes, 6)
    const en = <T extends { fecha: string }>(xs: T[]) => xs.filter((x) => x.fecha >= lunes && x.fecha <= dom)
    const ses = en(s.sesiones).filter((x) => x.terminada)
    const ds = en(s.diario)
    const pasos = ds.filter((d) => d.pasos)
    const com = ds.filter((d) => d.comidasCumplidas != null)
    semanas.unshift({
      ini: lunes, ses: ses.length, km: en(s.carreras).reduce((a, c) => a + c.km, 0), vol: ses.reduce((a, x) => a + volumenSesion(x), 0),
      pasos: pasos.length ? pasos.reduce((a, d) => a + d.pasos!, 0) / pasos.length : null,
      comidas: com.length ? (com.reduce((a, d) => a + d.comidasCumplidas!, 0) / (com.length * 4)) * 100 : null,
      libres: ds.filter((d) => d.comidaLibre).length,
    })
    lunes = sumarDias(lunes, -7)
  }

  const records = EJERCICIOS.map((e) => ({ e, r: record(historialEjercicio(s.sesiones, e.id)) })).filter((x) => x.r)

  return (
    <div>
      <h1>Progreso</h1>
      <div class="row">
        <button class={'chip' + (rango === 28 ? ' on' : '')} onClick={() => setRango(28)}>4 semanas</button>
        <button class={'chip' + (rango === 84 ? ' on' : '')} onClick={() => setRango(84)}>12 semanas</button>
      </div>
      <div class="sep" />
      <Card>
        <h2>Peso</h2>
        <p class="muted small">Puntos = pesadas diarias · línea punteada = promedio de 7 días (el que cuenta)</p>
        <Linea series={[{ nombre: 'Peso diario', color: 'var(--muted)', puntos: pesos }, { nombre: 'Promedio 7 días', color: 'var(--accent)', puntos: prom, punteada: true }]} />
      </Card>
      <Card>
        <h2>Cintura</h2>
        <Linea series={[{ nombre: 'Cintura', color: 'var(--info)', puntos: cint }]} sufijo="" />
      </Card>
      <Card>
        <h2>Semana a semana</h2>
        <ul class="limpia">
          {semanas.map((w) => (
            <li>
              <b>Semana del {fechaCorta(w.ini)}</b>
              <p class="small muted">{w.ses}/4 sesiones · {num(w.km)} km · volumen {Math.round(w.vol).toLocaleString('es-AR')} kg · pasos {w.pasos ? Math.round(w.pasos).toLocaleString('es-AR') : '—'}/día · comidas {w.comidas == null ? '—' : Math.round(w.comidas) + ' %'} · libres {w.libres}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2>Récords (1RM estimado)</h2>
        {records.length === 0 ? <p class="muted">Aparecen cuando registres sesiones.</p> : (
          <ul class="limpia">
            {records.map(({ e, r }) => (
              <li class="row between">
                <button class="ghost" style="padding: 0; min-height: 0; text-align: left" onClick={() => irA('ejercicio/' + e.id)}>{e.nombre}</button>
                <span><b>{num(r!.e1rm)}</b> <span class="muted small">({num(r!.kg, r!.kg % 1 ? 1 : 0)}×{r!.reps})</span></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

import { useState } from 'preact/hooks'
import { ejercicio } from '../data/ejercicios'
import { TECNICAS, semanas, sesion, semanaDeFecha } from '../data/plan'
import { hoy, useEstado } from '../lib/store'
import { Card, fechaCorta } from '../ui/comp'

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const BLOQUES = [
  'Bloque 1 (sem. 1-4) · Base: fijar cargas y sumar volumen de a poco.',
  'Bloque 2 (sem. 5-8) · Más carga: básicos más pesados, más brazos y pecho. Semana 8 liviana.',
  'Bloque 3 (sem. 9-12) · Pico y cierre: el estímulo más alto y después medir.',
]

export function Plan({ irA }: { irA: (r: string) => void }) {
  const s = useEstado()
  const actual = semanaDeFecha(hoy())
  const [n, setN] = useState(actual)
  const sem = semanas()[n - 1]
  const [abierta, setAbierta] = useState<string | null>(null)

  return (
    <div>
      <h1>Plan</h1>
      <div class="row between">
        <button onClick={() => setN(Math.max(1, n - 1))} disabled={n === 1} aria-label="Semana anterior">←</button>
        <div style="text-align: center">
          <b>Semana {n}{n === actual ? ' (actual)' : ''}</b>
          <p class="muted small">desde {fechaCorta(sem.inicio)} · bloque {sem.bloque}</p>
        </div>
        <button onClick={() => setN(Math.min(12, n + 1))} disabled={n === 12} aria-label="Semana siguiente">→</button>
      </div>
      <div class="aviso ok">{sem.objetivo}</div>
      <p class="small muted">{BLOQUES[sem.bloque - 1]}</p>

      {sem.dias.map((id, i) => {
        const x = sesion(n, id)
        return (
          <Card>
            <div class="row between">
              <div><span class="tag">{DIAS[i]}</span> <b>{x.nombre}</b></div>
              {x.tipo === 'fuerza' && <button class="chip" aria-expanded={abierta === id + i} onClick={() => setAbierta(abierta === id + i ? null : id + i)}>{abierta === id + i ? 'Cerrar' : 'Ver'}</button>}
            </div>
            <p class="muted small">{x.carrera ? `${x.carrera.kmMin}-${x.carrera.kmMax} km · ${x.carrera.nota}` : x.tipo === 'descanso' ? 'Descanso activo: caminar.' : `${x.prescripciones.length} ejercicios`} · pasos {x.pasos.toLocaleString('es-AR')}</p>
            {abierta === id + i && (
              <ul class="limpia" style="margin-top: 6px">
                {x.prescripciones.map((p) => (
                  <li>
                    <button class="ghost" style="padding: 0; min-height: 0; text-align: left" onClick={() => irA('ejercicio/' + p.ejercicio)}><b>{ejercicio(p.ejercicio).nombre}</b></button>
                    <p class="muted small">{p.series}×{p.repMin}-{p.repMax}{p.porLado ? ' por lado' : ''} · RIR {p.rir.join('-')} · {Math.round(p.descansoSeg / 60 * 10) / 10} min{p.tecnica !== 'ninguna' ? ' · 10+10 en la última' : ''}{p.alFallo ? ' · última al fallo' : ''}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )
      })}

      <Card>
        <h2>Técnicas de intensidad</h2>
        <p class="small">{TECNICAS['10+10']}</p>
        <p class="small muted">Origen: reconstruida de tu planificación anterior (cuádriceps, bíceps, tríceps). Se usa con un fin: estímulo extra en aislados seguros sin sumar series.</p>
      </Card>

      <Card>
        <h2>Ajustes realizados</h2>
        {s.ajustes.length === 0 ? <p class="muted">Ninguno todavía.</p> : (
          <ul class="limpia">
            {s.ajustes.slice().reverse().map((a) => (
              <li>
                <b>{fechaCorta(a.fecha)} · {a.variable}</b>
                <p class="small">{a.anterior} → {a.nuevo}</p>
                <p class="small muted">Motivo: {a.motivo} · Evidencia: {a.evidencia} · {a.confirmado ? 'confirmado' : 'no confirmado'}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

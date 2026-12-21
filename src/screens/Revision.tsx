import { useState } from 'preact/hooks'
import { semanaDeFecha } from '../data/plan'
import type { Revision as Rev } from '../data/types'
import { sumarDias } from '../lib/calculos'
import { NOMBRE_REC, revisar, type Resultado } from '../lib/motor'
import { actualizar, hoy, uid, useEstado } from '../lib/store'
import { Card, Chips, fechaCorta } from '../ui/comp'

export function Revision() {
  const s = useEstado()
  const f = hoy()
  const dow = (new Date(f + 'T12:00:00').getDay() + 6) % 7
  const domingo = sumarDias(f, 6 - dow)
  const semana = semanaDeFecha(f)
  const [fatiga, setFatiga] = useState(5)
  const [motivacion, setMotivacion] = useState(7)
  const [dolor, setDolor] = useState(false)
  const [nota, setNota] = useState('')
  const [res, setRes] = useState<Resultado | null>(null)

  function analizar() { setRes(revisar(s, domingo, semana, { fatiga, motivacion, dolorArticular: dolor })) }

  function cerrar(confirmada: boolean) {
    if (!res) return
    const r: Rev = { id: uid(), semana, fecha: f, respuestas: { fatiga, motivacion, dolorArticular: dolor, nota }, hallazgos: res.hallazgos,
      recomendacion: res.recomendacion, explicacion: res.explicacion, cambioPropuesto: res.cambioPropuesto, confirmada: res.cambioPropuesto ? confirmada : null }
    actualizar((st) => ({
      ...st,
      revisiones: [...st.revisiones, r],
      semanasDescarga: res.recomendacion === 'descargar' && confirmada && semana < 12 ? [...new Set([...(st.semanasDescarga ?? []), semana + 1])] : st.semanasDescarga,
      ajustes: res.cambioPropuesto && confirmada
        ? [...st.ajustes, { id: uid(), fecha: f, variable: NOMBRE_REC[res.recomendacion], anterior: 'Plan vigente', nuevo: res.cambioPropuesto, motivo: res.explicacion,
            evidencia: res.hallazgos.map((h) => `${h.pregunta} ${h.respuesta}`).join(' | '), confirmado: true }]
        : st.ajustes,
    }))
    setRes(null)
  }

  return (
    <div>
      <h1>Revisión semanal</h1>
      <p class="muted">Semana {semana} · hasta el {fechaCorta(domingo)}. Hacela el domingo.</p>
      <Card>
        <Chips etiqueta="Fatiga general (1 = fresco, 10 = destruido)" opciones={[2, 3, 4, 5, 6, 7, 8, 9].map((v) => ({ v, t: String(v) }))} valor={fatiga} onCambio={setFatiga} />
        <Chips etiqueta="Ganas de entrenar (1-10)" opciones={[2, 3, 4, 5, 6, 7, 8, 9].map((v) => ({ v, t: String(v) }))} valor={motivacion} onCambio={setMotivacion} />
        <div class="row wrap" style="margin-top: 8px">
          <button class={'chip' + (dolor ? ' on' : '')} aria-pressed={dolor} onClick={() => setDolor(!dolor)}>Tuve dolor articular</button>
        </div>
        <label for="nota-rev">Algo más (opcional)</label>
        <textarea id="nota-rev" rows={2} value={nota} onInput={(e) => setNota((e.target as HTMLTextAreaElement).value)} />
        <button class="primary full" style="margin-top: 10px" onClick={analizar}>Analizar la semana</button>
      </Card>

      {res && (
        <div>
          <Card destacada>
            <p class="muted small">Recomendación</p>
            <h2>{NOMBRE_REC[res.recomendacion]}</h2>
            <p>{res.explicacion}</p>
            {res.cambioPropuesto && <div class="aviso"><b>Cambio propuesto:</b> {res.cambioPropuesto}</div>}
            {res.recomendacion === 'consultar-profesional' && <div class="aviso bad">Esto no es un diagnóstico. Ante dolor que persiste, consultá a un médico o kinesiólogo.</div>}
            <div class="row" style="margin-top: 10px">
              {res.cambioPropuesto
                ? <><button onClick={() => cerrar(false)}>No aplicar</button><button class="primary" style="flex: 1" onClick={() => cerrar(true)}>Confirmar cambio</button></>
                : <button class="primary full" onClick={() => cerrar(false)}>Guardar revisión</button>}
            </div>
          </Card>
          <Card>
            <h2>Qué datos usé</h2>
            <ul class="limpia">{res.hallazgos.map((h) => <li><b>{h.pregunta}</b> {h.respuesta}<p class="small muted">{h.datos}</p></li>)}</ul>
            {res.faltan.length > 0 && <><h3 style="margin-top: 8px">Qué dato falta</h3><ul>{res.faltan.map((x) => <li class="small">{x}</li>)}</ul></>}
          </Card>
        </div>
      )}

      <Card>
        <h2>Revisiones anteriores</h2>
        {s.revisiones.length === 0 ? <p class="muted">Ninguna todavía.</p> : (
          <ul class="limpia">{s.revisiones.slice().reverse().map((r) => (
            <li><b>Semana {r.semana} · {NOMBRE_REC[r.recomendacion]}</b><p class="small muted">{fechaCorta(r.fecha)} · {r.explicacion}{r.cambioPropuesto ? ` · cambio ${r.confirmada ? 'confirmado' : 'no aplicado'}` : ''}</p></li>
          ))}</ul>
        )}
      </Card>
    </div>
  )
}

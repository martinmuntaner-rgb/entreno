import { useState } from 'preact/hooks'
import { semanas, sesion, sesionDeFecha, semanaDeFecha, sumarDias } from '../data/plan'
import type { Diario } from '../data/types'
import { promedio7 } from '../lib/calculos'
import { actualizar, hoy, useEstado } from '../lib/store'
import { Card, Chips, Stepper, fechaLarga, num } from '../ui/comp'

export function Inicio({ irA }: { irA: (r: string) => void }) {
  const s = useEstado()
  const fecha = hoy()
  const semana = semanaDeFecha(fecha)
  const ses = sesion(semana, sesionDeFecha(fecha))
  const antesDelPlan = fecha < semanas()[0].inicio
  const d = s.diario.find((x) => x.fecha === fecha)
  const pesos = s.diario.filter((x) => x.peso).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const ultPeso = pesos[pesos.length - 1]
  const p7 = promedio7(s.diario, fecha)
  const hechaHoy = s.sesiones.some((x) => x.fecha === fecha && x.terminada) || s.carreras.some((c) => c.fecha === fecha)

  // Próxima carrera
  let proxCarrera = ''
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(fecha, i)
    const x = sesion(semanaDeFecha(f), sesionDeFecha(f))
    if (x.tipo === 'carrera' && !(i === 0 && s.carreras.some((c) => c.fecha === f))) { proxCarrera = `${i === 0 ? 'Hoy' : fechaLarga(f)} · ${x.carrera!.kmMin}-${x.carrera!.kmMax} km suaves`; break }
  }

  // Acciones pendientes
  const pend: { t: string; r?: string }[] = []
  if (!d?.peso) pend.push({ t: 'Pesarte en ayunas (después del baño)' })
  const dow = (new Date(fecha + 'T12:00:00').getDay() + 6) % 7
  const cintSemana = s.diario.some((x) => x.cintura && x.fecha >= sumarDias(fecha, -dow))
  if (!cintSemana) pend.push({ t: 'Medir la cintura (1 vez por semana, a la altura del ombligo)' })
  if (dow === 6 && !antesDelPlan && !s.revisiones.some((r) => r.fecha === fecha)) pend.push({ t: 'Hacer la revisión semanal', r: 'revision' })
  const ultimoBackup = localStorage.getItem('entreno.ultimoBackup')
  if (s.sesiones.length > 0 && (!ultimoBackup || ultimoBackup < sumarDias(fecha, -7))) pend.push({ t: 'Exportar una copia de seguridad', r: 'ajustes' })

  return (
    <div>
      <p class="muted" style="text-transform: capitalize">{fechaLarga(fecha)}</p>
      <h1>Hoy</h1>
      {s.modo === 'demo' && <div class="aviso">Modo demostración: estos datos no son los tuyos. Cambiá a datos reales en Ajustes.</div>}
      {s.modo === 'real' && !s.dieta && <div class="aviso">Primer uso: cargá tu archivo de inicio en Más → Ajustes («Importar copia o archivo de inicio»).</div>}
      {antesDelPlan && <div class="aviso ok">El plan arranca el lunes 21/12. Hoy podés cargar tu peso para tener la línea de base.</div>}

      <Card destacada>
        <p class="muted small">Semana {semana} · bloque {semanas()[semana - 1].bloque}{semanas()[semana - 1].provisoria ? ' · provisoria' : ''}</p>
        <h2>{ses.nombre}</h2>
        {ses.tipo === 'fuerza' && <p class="muted">{ses.prescripciones.length} ejercicios · {ses.prescripciones.reduce((a, p) => a + p.series, 0)} series</p>}
        {ses.carrera && <p class="muted">{ses.carrera.kmMin}-{ses.carrera.kmMax} km · {ses.carrera.nota}</p>}
        <p class="muted small">Meta de pasos: {ses.pasos.toLocaleString('es-AR')}</p>
        {ses.tipo !== 'descanso' && <button class="primary full" style="margin-top: 10px" onClick={() => irA('entrenar')}>{hechaHoy ? 'Ver lo de hoy' : ses.tipo === 'carrera' ? 'Registrar carrera' : 'Ir a entrenar'}</button>}
      </Card>

      <div class="grid2">
        <div class="stat"><span class="muted small">Último peso</span><b>{ultPeso ? `${num(ultPeso.peso)} kg` : '—'}</b></div>
        <div class="stat"><span class="muted small">Promedio 7 días</span><b>{p7 ? `${num(p7)} kg` : '—'}</b></div>
      </div>
      <div class="stat" style="margin: 8px 0 12px"><span class="muted small">Próxima carrera</span><b style="font-size: 1rem">{proxCarrera || '—'}</b></div>

      {pend.length > 0 && (
        <Card>
          <h2>Pendientes</h2>
          <ul class="limpia">{pend.map((p) => <li class="row between"><span>{p.t}</span>{p.r && <button class="chip" onClick={() => irA(p.r!)}>Ir</button>}</li>)}</ul>
        </Card>
      )}

      <RegistroDiario fecha={fecha} pasosMeta={ses.pasos} />
    </div>
  )
}

export function RegistroDiario({ fecha, pasosMeta }: { fecha: string; pasosMeta: number }) {
  const s = useEstado()
  const d: Diario = s.diario.find((x) => x.fecha === fecha) ?? { fecha }
  const ultimo = s.diario.filter((x) => x.peso && x.fecha < fecha).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
  const [abierto, setAbierto] = useState(!d.peso)
  const set = (campo: keyof Diario, v: unknown) =>
    actualizar((st) => {
      const otro = st.diario.filter((x) => x.fecha !== fecha)
      return { ...st, diario: [...otro, { ...d, ...(st.diario.find((x) => x.fecha === fecha) ?? {}), [campo]: v }] }
    })
  const escala = (campo: keyof Diario, etiqueta: string, textos: string[]) => (
    <Chips etiqueta={etiqueta} opciones={textos.map((t, i) => ({ v: i + 1, t }))} valor={d[campo] as number | undefined} onCambio={(v) => set(campo, v)} />
  )

  return (
    <Card>
      <div class="row between">
        <h2>Registro del día</h2>
        <button class="chip" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>{abierto ? 'Cerrar' : 'Editar'}</button>
      </div>
      {!abierto ? (
        <p class="muted small">Peso {num(d.peso)} · pasos {d.pasos?.toLocaleString('es-AR') ?? '—'} · sueño {num(d.sueñoHoras)} h · comidas {d.comidasCumplidas ?? '—'}/4{d.comidaLibre ? ' · comida libre' : ''}</p>
      ) : (
        <div>
          <div class="grid2">
            <Stepper etiqueta="Peso (kg)" valor={d.peso ?? ultimo?.peso ?? s.pesoInicial ?? 80} paso={0.1} onCambio={(v) => set('peso', v)} />
            <Stepper etiqueta="Cintura (cm)" valor={d.cintura ?? 0} paso={0.5} onCambio={(v) => set('cintura', v || undefined)} />
          </div>
          {d.peso == null && <button class="full" style="margin-top: 8px" onClick={() => set('peso', ultimo?.peso ?? s.pesoInicial ?? 80)}>Confirmar peso {num(ultimo?.peso ?? s.pesoInicial ?? 80)} kg</button>}
          <div class="grid2">
            <Stepper etiqueta={`Pasos (meta ${pasosMeta / 1000}k)`} valor={d.pasos ?? 0} paso={500} onCambio={(v) => set('pasos', v)} />
            <Stepper etiqueta="Sueño (h)" valor={d.sueñoHoras ?? 7} paso={0.5} onCambio={(v) => set('sueñoHoras', v)} />
          </div>
          <Chips etiqueta="Comidas del plan cumplidas" opciones={[0, 1, 2, 3, 4].map((v) => ({ v, t: `${v}/4` }))} valor={d.comidasCumplidas} onCambio={(v) => set('comidasCumplidas', v)} />
          <div class="row wrap" style="margin-top: 8px">
            <button class={'chip' + (d.comidaLibre ? ' on' : '')} aria-pressed={!!d.comidaLibre} onClick={() => set('comidaLibre', !d.comidaLibre)}>Comida libre hoy</button>
          </div>
          {escala('energia', 'Energía', ['Muy baja', 'Baja', 'Normal', 'Buena', 'Muy buena'])}
          {escala('hambre', 'Hambre', ['Nada', 'Poca', 'Normal', 'Bastante', 'Mucha'])}
          <details>
            <summary>Más (sueño, digestión, macros)</summary>
            {escala('sueñoCalidad', 'Calidad de sueño', ['Mala', 'Regular', 'Normal', 'Buena', 'Excelente'])}
            {escala('digestion', 'Digestión', ['Mala', 'Regular', 'Normal', 'Buena', 'Excelente'])}
            <div class="grid2">
              <Stepper etiqueta="Proteína (g, opcional)" valor={d.proteina ?? 0} paso={10} onCambio={(v) => set('proteina', v || undefined)} />
              <Stepper etiqueta="Calorías (opcional)" valor={d.calorias ?? 0} paso={50} onCambio={(v) => set('calorias', v || undefined)} />
            </div>
            <label for="nota-dia">Nota</label>
            <textarea id="nota-dia" rows={2} value={d.nota ?? ''} onChange={(e) => set('nota', (e.target as HTMLTextAreaElement).value)} />
          </details>
          <p class="small muted">Se guarda solo, en este teléfono.</p>
        </div>
      )}
    </Card>
  )
}

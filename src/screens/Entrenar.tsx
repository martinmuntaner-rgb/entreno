import { useState } from 'preact/hooks'
import { EJERCICIOS, ejercicio } from '../data/ejercicios'
import { PASOS } from '../data/pasos'
import { sesion, sesionDeFecha, semanaDeFecha } from '../data/plan'
import type { Carrera, EjercicioHecho, Prescripcion, SerieHecha, SesionHecha } from '../data/types'
import { historialEjercicio, sugerirCarga } from '../lib/calculos'
import { descanso, lleva10mas10, llevaFallo, pesoParte1, pesoParte2, prepararBajada, resumen } from '../lib/explicar'
import { SeriesDetalle } from '../ui/SeriesDetalle'
import { actualizar, hoy, uid, useEstado } from '../lib/store'
import { Card, Chips, Stepper, fechaLarga, iniciarDescanso, num } from '../ui/comp'
import { videoDe } from '../data/videos'

export function Entrenar({ irA }: { irA: (r: string) => void }) {
  const s = useEstado()
  const fecha = hoy()
  const semana = semanaDeFecha(fecha)
  const [elegida, setElegida] = useState<string>(sesionDeFecha(fecha))
  const ses = sesion(semana, elegida)
  const opciones = [
    { v: 'inf-a', t: 'Inferior A' }, { v: 'sup-a', t: 'Superior A' }, { v: 'inf-b', t: 'Inferior B' }, { v: 'sup-b', t: 'Superior B' },
    { v: 'carrera-mie', t: 'Carrera' },
  ]

  const enCurso = s.sesiones.find((x) => !x.terminada && x.sesion === elegida && x.fecha === fecha)

  function empezar() {
    const nueva: SesionHecha = {
      id: uid(), fecha, semana, sesion: elegida, terminada: false,
      ejercicios: ses.prescripciones.map((p) => ({ ejercicio: p.ejercicio, original: p.ejercicio, series: [] })),
    }
    actualizar((st) => ({ ...st, sesiones: [...st.sesiones, nueva] }))
  }

  return (
    <div>
      <h1>Entrenar</h1>
      <p class="muted" style="text-transform: capitalize">{fechaLarga(fecha)} · semana {semana}</p>
      <Chips etiqueta="Sesión" opciones={opciones} valor={ses.tipo === 'carrera' ? 'carrera-mie' : elegida} onCambio={(v) => setElegida(v)} />
      <div class="sep" />
      {ses.tipo === 'carrera' || ses.tipo === 'descanso'
        ? <RegistroCarrera fecha={fecha} nota={ses.carrera?.nota} km={ses.carrera?.kmMin} />
        : !enCurso
          ? <Card destacada>
              <h2>{ses.nombre}</h2>
              <p class="muted">{ses.prescripciones.length} ejercicios · {ses.prescripciones.reduce((a, p) => a + p.series, 0)} series efectivas · meta de pasos {ses.pasos.toLocaleString('es-AR')}</p>
              <ul class="limpia" style="margin: 10px 0">
                {ses.prescripciones.map((p) => <li><b>{ejercicio(p.ejercicio).nombre}</b><p class="muted small">{resumen(p, ejercicio(p.ejercicio))} · descanso {descanso(p.descansoSeg)}</p></li>)}
              </ul>
              <button class="primary full" onClick={empezar}>Empezar sesión</button>
            </Card>
          : <SesionEnCurso sh={enCurso} prescripciones={ses.prescripciones} irA={irA} />}
    </div>
  )
}

function SesionEnCurso({ sh, prescripciones, irA }: { sh: SesionHecha; prescripciones: Prescripcion[]; irA: (r: string) => void }) {
  const [nota, setNota] = useState(sh.nota ?? '')
  const hechas = sh.ejercicios.reduce((a, e) => a + e.series.length, 0)
  const total = prescripciones.reduce((a, p) => a + p.series, 0)
  const activo = prescripciones.findIndex((p, i) => (sh.ejercicios[i]?.series.length ?? 0) < p.series)

  function terminar() {
    actualizar((st) => ({ ...st, sesiones: st.sesiones.map((x) => (x.id === sh.id ? { ...x, terminada: true, nota } : x)) }))
  }
  function descartar() {
    if (!confirm('¿Descartar la sesión en curso? Se pierden las series cargadas.')) return
    actualizar((st) => ({ ...st, sesiones: st.sesiones.filter((x) => x.id !== sh.id) }))
  }

  return (
    <div>
      <p class="muted">{hechas}/{total} series cargadas</p>
      {prescripciones.map((p, i) => <TarjetaEjercicio sh={sh} idx={i} pr={p} irA={irA} activo={i === activo} />)}
      <Card>
        <label for="nota-ses">Nota de la sesión (opcional)</label>
        <textarea id="nota-ses" rows={2} value={nota} onInput={(e) => setNota((e.target as HTMLTextAreaElement).value)} />
        <div class="row" style="margin-top: 10px">
          <button class="ghost" onClick={descartar}>Descartar</button>
          <button class="primary" style="flex: 1" onClick={terminar} disabled={hechas === 0}>Terminar sesión</button>
        </div>
      </Card>
    </div>
  )
}

function TarjetaEjercicio({ sh, idx, pr, irA, activo }: { sh: SesionHecha; idx: number; pr: Prescripcion; irA: (r: string) => void; activo: boolean }) {
  const s = useEstado()
  const eh = sh.ejercicios[idx]
  const ej = ejercicio(eh.ejercicio)
  const hist = historialEjercicio(s.sesiones, ej.id)
  const sug = sugerirCarga(pr, ej.incremento, hist)
  const ult = hist[hist.length - 1]
  const ultimaSerie = eh.series[eh.series.length - 1]
  const esUltima = eh.series.length === pr.series - 1
  const con10 = lleva10mas10(pr, ej) && esUltima
  const kgBase = ultimaSerie?.kg ?? sug.kg ?? ult?.series[0]?.kg ?? s.referencias?.[ej.id] ?? 20
  const [kg, setKg] = useState<number>(con10 ? pesoParte1(kgBase, pr, ej) : kgBase)
  const [reps, setReps] = useState<number>(con10 ? 10 : ultimaSerie?.reps ?? pr.repMax)
  const [rir, setRir] = useState<number>(pr.rir[1])
  const [tecnicaOk, setTecnicaOk] = useState(true)
  const [dolor, setDolor] = useState(0)
  const [p2manual, setP2kg] = useState<number | null>(null)
  const p2kg = p2manual ?? pesoParte2(kg, ej)
  const [p2reps, setP2reps] = useState(10)
  const [sinParte2, setSinParte2] = useState(false)
  const [manual, setAbierto] = useState<boolean | null>(null)
  const abierto = manual ?? activo
  const [verSust, setVerSust] = useState(false)
  const video = videoDe(ej.id)

  function guardar(cambio: (e: EjercicioHecho) => EjercicioHecho) {
    actualizar((st) => ({ ...st, sesiones: st.sesiones.map((x) => x.id !== sh.id ? x : { ...x, ejercicios: x.ejercicios.map((e, i) => (i === idx ? cambio(e) : e)) }) }))
  }
  function cargarSerie() {
    const serie: SerieHecha = { kg, reps, rir, tecnicaOk, dolor, ...(!con10 ? {} : sinParte2 ? { sinParte2: true } : { parte2: { kg: p2kg, reps: p2reps } }) }
    guardar((e) => ({ ...e, series: [...e.series, serie] }))
    setTecnicaOk(true)
    if (lleva10mas10(pr, ej) && eh.series.length + 1 === pr.series - 1) { setKg(pesoParte1(kg, pr, ej)); setReps(10); setP2kg(null); setP2reps(10); setSinParte2(false) }
    if (eh.series.length + 1 < pr.series) iniciarDescanso(pr.descansoSeg)
    else setAbierto(null)
  }
  function borrarUltima() {
    if (ultimaSerie) { setKg(ultimaSerie.kg); setReps(ultimaSerie.reps); setP2kg(ultimaSerie.parte2?.kg ?? null) }
    guardar((e) => ({ ...e, series: e.series.slice(0, -1) }))
  }
  function sustituir(id: string) { guardar((e) => ({ ...e, ejercicio: id, series: [] })); setP2kg(null); setVerSust(false) }

  const colorSug = { subir: 'ok', mantener: 'info', bajar: 'warn', elegir: 'info', 'revisar-dolor': 'bad' }[sug.accion]

  return (
    <Card destacada={abierto}>
      <div class="row between">
        <div>
          <h3>{idx + 1}. {ej.nombre}{eh.ejercicio !== eh.original && <span class="tag warn" style="margin-left: 6px">{(ejercicio(eh.original).variantes ?? []).includes(eh.ejercicio) ? 'variante' : 'sustituto'}</span>}</h3>
          <p class="small"><b>{resumen(pr, ej)}</b></p>
        </div>
        <span class="tag" style="white-space: nowrap">{eh.series.length} de {pr.series}</span>
      </div>
      {abierto && <SeriesDetalle pr={pr} ej={ej} hechas={eh.series.length} />}
      {abierto && (
        <details open={eh.series.length === 0}>
          <summary>Cómo se hace, paso a paso</summary>
          <ol class="pasos">{(PASOS[ej.id] ?? ej.cues).map((c) => <li>{c}</li>)}</ol>
        </details>
      )}

      {(ejercicio(eh.original).variantes ?? []).length > 0 && eh.series.length === 0 && (
        <div class="row wrap" style="margin-top: 6px; gap: 6px; align-items: center">
          <span class="small muted">{eh.ejercicio === eh.original ? '¿No está la máquina? Hacé:' : 'Volver a:'}</span>
          {[eh.original, ...(ejercicio(eh.original).variantes ?? [])].filter((x) => x !== eh.ejercicio).map((id) => (
            <button class="chip" onClick={() => sustituir(id)}>{ejercicio(id).nombre}</button>
          ))}
        </div>
      )}
      <p class="small" style="margin-top: 6px">
        <b>Anterior:</b> {ult ? ult.series.map((x) => `${num(x.kg, x.kg % 1 ? 1 : 0)}×${x.reps}@${x.rir}`).join(' · ') : 'sin registro'}
      </p>
      <p class="small"><span class={'tag ' + colorSug}>{sug.accion === 'subir' ? 'Subir' : sug.accion === 'bajar' ? 'Bajar' : sug.accion === 'revisar-dolor' ? 'Dolor' : sug.accion === 'elegir' ? 'Elegir carga' : 'Mantener'}{sug.kg != null ? ` · ${num(sug.kg, sug.kg % 1 ? 1 : 0)} kg` : ''}</span> <span class="muted">{sug.motivo}</span></p>
      {pr.aproximacion && eh.series.length === 0 && <p class="small muted">Antes de la serie 1, calentá con 3 series cortas que no cuentan ni se anotan: 8 repeticiones con la mitad del peso, 4 con el 70 % y 2 con el 85 %.</p>}

      {eh.series.length > 0 && (
        <div style="margin-top: 8px">
          {eh.series.map((x, i) => (
            <div class="serie">
              <b>{i + 1}</b>
              <span>{num(x.kg, x.kg % 1 ? 1 : 0)} kg × {x.reps} · RIR {x.rir}{x.parte2 ? ` + ${num(x.parte2.kg, 0)} kg × ${x.parte2.reps}` : ''}{!x.tecnicaOk ? ' · técnica rota' : ''}{x.dolor ? ` · dolor ${x.dolor}` : ''}</span>
              {i === eh.series.length - 1 ? <button class="ghost" style="min-height: 36px; padding: 4px 10px" onClick={borrarUltima} aria-label="Borrar última serie">✕</button> : <span />}
            </div>
          ))}
        </div>
      )}

      {abierto ? (
        <div>
          {con10 && (
            <div class="aviso">
              <b>Esta serie es 10 + 10:</b>
              <ol class="pasos">
                <li>10 repeticiones con {num(kg, kg % 1 ? 1 : 0)} kg. Tienen que costar: que te quede 1 más, o ninguna.</li>
                <li>Bajá a {num(p2kg, p2kg % 1 ? 1 : 0)} kg, sin descansar (menos de 15 segundos).</li>
                <li>10 repeticiones más. Si la técnica se rompe, cortá ahí.</li>
              </ol>
              {ej.lado && <p>Hacé los 3 pasos con un {ej.lado} y después con el otro.</p>}
              <p>{prepararBajada(ej)}</p>
            </div>
          )}
          {llevaFallo(pr, ej) && esUltima && <div class="aviso">Última serie al fallo técnico: seguí hasta que no salga una repetición limpia más.</div>}
          <div class="grid2">
            <Stepper etiqueta={con10 ? 'Kg · primeras 10' : 'Kg'} valor={kg} paso={ej.incremento} onCambio={setKg} />
            <Stepper etiqueta={con10 ? 'Reps · primeras 10' : 'Repeticiones'} valor={reps} paso={1} onCambio={setReps} />
          </div>
          {con10 && !sinParte2 && (
            <div class="grid2">
              <Stepper etiqueta="Kg · otras 10" valor={p2kg} paso={ej.incremento} onCambio={setP2kg} />
              <Stepper etiqueta="Reps · otras 10" valor={p2reps} paso={1} onCambio={setP2reps} />
            </div>
          )}
          {con10 && <button class={'chip' + (sinParte2 ? ' on' : '')} style="margin-top: 8px" aria-pressed={sinParte2} onClick={() => setSinParte2(!sinParte2)}>No hice las otras 10</button>}
          <Chips etiqueta={con10 ? '¿Cuántas más podrías haber hecho al terminar las primeras 10? (RIR)' : '¿Cuántas más podrías haber hecho? (RIR)'} opciones={[0, 1, 2, 3, 4].map((v) => ({ v, t: v === 4 ? '4+' : String(v) }))} valor={rir} onCambio={setRir} />
          <details>
            <summary>Técnica y dolor {(!tecnicaOk || dolor > 0) && '•'}</summary>
            <div class="row wrap">
              <button class={'chip' + (!tecnicaOk ? ' on' : '')} onClick={() => setTecnicaOk(!tecnicaOk)} aria-pressed={!tecnicaOk}>Técnica rota</button>
            </div>
            <Chips etiqueta="Dolor articular (0 = nada)" opciones={[0, 2, 4, 6, 8].map((v) => ({ v, t: String(v) }))} valor={dolor} onCambio={setDolor} />
            {dolor >= 4 && <div class="aviso bad">Frená esta serie, usá el sustituto para dolor ({labelSust(ej.sustitutoDolor)}). Si el dolor se repite, consultá a un profesional.</div>}
          </details>
          <button class="primary full" style="margin-top: 10px" onClick={cargarSerie}>Serie {eh.series.length + 1} hecha</button>
        </div>
      ) : (
        <button class="full ghost" style="margin-top: 8px" onClick={() => setAbierto(true)}>{eh.series.length >= pr.series ? 'Agregar serie extra' : 'Seguir'}</button>
      )}

      <div class="row wrap" style="margin-top: 8px">
        {video && <a class="btn" href={video.url + (video.inicio_seg ? `${video.url.includes('?') ? '&' : '?'}t=${video.inicio_seg}s` : '')} target="_blank" rel="noopener">▶ Video</a>}
        <button onClick={() => irA('ejercicio/' + ej.id)}>Ficha</button>
        <button onClick={() => setVerSust(!verSust)} aria-expanded={verSust}>Sustituir</button>
      </div>
      {verSust && (
        <div style="margin-top: 8px">
          <p class="small muted">Principal: {labelSust(ej.sustituto)} · Si hay dolor: {labelSust(ej.sustitutoDolor)}</p>
          <div class="row wrap">
            {[...new Set([ejercicio(eh.original).sustituto, ejercicio(eh.original).sustitutoDolor, eh.original])].filter((x) => x !== eh.ejercicio && EJERCICIOS.some((e) => e.id === x)).map((id) => (
              <button class="chip" onClick={() => sustituir(id)}>{ejercicio(id).nombre}</button>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

const labelSust = (id: string) => EJERCICIOS.find((e) => e.id === id)?.nombre ?? id

function RegistroCarrera({ fecha, nota, km: kmPlan }: { fecha: string; nota?: string; km?: number }) {
  const s = useEstado()
  const hechas = s.carreras.filter((c) => c.fecha === fecha)
  const [km, setKm] = useState(kmPlan ?? 7)
  const [min, setMin] = useState(Math.round((kmPlan ?? 7) * 6.1))
  const [tipo, setTipo] = useState<Carrera['tipo']>('suave')
  const [esf, setEsf] = useState(4)
  const [pesadas, setPesadas] = useState(false)
  const ritmo = km > 0 ? min / km : 0
  function guardar() {
    const c: Carrera = { id: uid(), fecha, km, minutos: min, tipo, esfuerzo: esf, piernasPesadas: pesadas }
    actualizar((st) => ({ ...st, carreras: [...st.carreras, c] }))
  }
  return (
    <Card destacada>
      <h2>Carrera</h2>
      {nota && <p class="muted small">{nota}</p>}
      {hechas.map((c) => <p class="aviso ok">Registrada: {num(c.km)} km en {c.minutos} min ({num(c.minutos / c.km, 2).replace(',', ':').slice(0, 4)}/km aprox.) · esfuerzo {c.esfuerzo}/10</p>)}
      <div class="grid2">
        <Stepper etiqueta="Km" valor={km} paso={0.5} onCambio={setKm} />
        <Stepper etiqueta="Minutos" valor={min} paso={1} onCambio={setMin} />
      </div>
      <p class="small muted">Ritmo: {Math.floor(ritmo)}:{String(Math.round((ritmo % 1) * 60)).padStart(2, '0')} /km</p>
      <Chips etiqueta="Tipo" opciones={[{ v: 'suave', t: 'Suave' }, { v: 'larga', t: 'Larga suave' }, { v: 'moderada', t: 'Moderada' }, { v: 'recuperacion', t: 'Recuperación' }, { v: 'intervalos', t: 'Intervalos' }] as { v: Carrera['tipo']; t: string }[]} valor={tipo} onCambio={setTipo} />
      <Chips etiqueta="Esfuerzo (1-10)" opciones={[2, 3, 4, 5, 6, 7, 8].map((v) => ({ v, t: String(v) }))} valor={esf} onCambio={setEsf} />
      <div class="row wrap" style="margin-top: 8px">
        <button class={'chip' + (pesadas ? ' on' : '')} aria-pressed={pesadas} onClick={() => setPesadas(!pesadas)}>Piernas pesadas</button>
      </div>
      <button class="primary full" style="margin-top: 10px" onClick={guardar}>Guardar carrera</button>
    </Card>
  )
}

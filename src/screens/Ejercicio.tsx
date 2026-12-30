import { useState } from 'preact/hooks'
import { ejercicio } from '../data/ejercicios'
import { PASOS } from '../data/pasos'
import { sesionesDeSemana, semanaDeFecha } from '../data/plan'
import { videoDe, youtubeId } from '../data/videos'
import { estancado, historialEjercicio, mejoraReal, record, sugerirCarga } from '../lib/calculos'
import { resumen } from '../lib/explicar'
import { SeriesDetalle } from '../ui/SeriesDetalle'
import { hoy, useEstado } from '../lib/store'
import { Card, Linea, fechaCorta, num } from '../ui/comp'

export function Ejercicio({ id, volver }: { id: string; volver: () => void }) {
  const s = useEstado()
  const ej = ejercicio(id)
  const v = videoDe(id)
  const [verVideo, setVerVideo] = useState(false)
  const hist = historialEjercicio(s.sesiones, id)
  const rec = record(hist)
  const pr = sesionesDeSemana(semanaDeFecha(hoy())).flatMap((x) => x.prescripciones).find((p) => p.ejercicio === id)
  const sug = pr ? sugerirCarga(pr, ej.incremento, hist) : null
  const yt = v ? youtubeId(v.url) : null

  return (
    <div>
      <button class="ghost" onClick={volver}>← Volver</button>
      <h1>{ej.nombre}</h1>
      <p class="muted">Músculo principal: {ej.musculo}{ej.secundarios?.length ? ` · también ${ej.secundarios.join(', ')}` : ''}</p>

      {pr && <Card destacada><h2>Esta semana</h2><SeriesDetalle pr={pr} ej={ej} /></Card>}

      <Card>
        <h2>Cómo se hace, paso a paso</h2>
        <ol>{(PASOS[ej.id] ?? ej.cues).map((c) => <li>{c}</li>)}</ol>
      </Card>

      <Card>
        <h2>Video técnico</h2>
        {v ? (
          <div>
            <p><b>{v.titulo}</b></p>
            <p class="muted small">{v.canal} · {v.idioma}{v.duracion ? ` · ${v.duracion}` : ''}{v.publicado ? ` · ${v.publicado}` : ''} · confianza {v.confianza}</p>
            {verVideo && yt
              ? <div class="video"><iframe src={`https://www.youtube-nocookie.com/embed/${yt}${v.inicio_seg ? `?start=${v.inicio_seg}` : ''}`} title={v.titulo} allow="encrypted-media; picture-in-picture" allowFullScreen /></div>
              : <div class="row wrap" style="margin-top: 8px">
                  {yt && <button class="primary" onClick={() => setVerVideo(true)}>▶ Ver acá</button>}
                  <a class="btn" href={v.url} target="_blank" rel="noopener">Abrir en YouTube</a>
                </div>}
            <p class="small muted" style="margin-top: 8px">Por qué este video: {v.razon}</p>
          </div>
        ) : <p class="muted">Todavía sin video verificado.</p>}
      </Card>

      <Card>
        <h2>Claves técnicas</h2>
        <ul>{(v?.cues?.length ? v.cues : ej.cues).map((c) => <li>{c}</li>)}</ul>
        <h3>Errores frecuentes</h3>
        <ul>{(v?.errores?.length ? v.errores : ej.errores).map((c) => <li>{c}</li>)}</ul>
        <p class="small muted">Cortá la serie si la técnica se rompe o aparece dolor articular punzante.</p>
      </Card>

      {sug && pr && (
        <Card destacada>
          <h2>Próxima vez</h2>
          <p>{sug.kg != null ? <b>{num(sug.kg, sug.kg % 1 ? 1 : 0)} kg · </b> : null}{resumen(pr, ej)}</p>
          <p class="muted small">{sug.motivo}</p>
          {estancado(hist) && <div class="aviso">Tres sesiones sin mejorar: revisá sueño y comida; si sigue, cambiá de rango de reps o de variante en el próximo bloque.</div>}
          {mejoraReal(hist) && <div class="aviso ok">Mejora real: las 2 últimas sesiones superan con claridad a las anteriores.</div>}
        </Card>
      )}

      <Card>
        <h2>Rendimiento</h2>
        {rec && <p>Récord (1RM estimado): <b>{num(rec.e1rm)} kg</b> <span class="muted small">· {num(rec.kg, rec.kg % 1 ? 1 : 0)} kg × {rec.reps} el {fechaCorta(rec.fecha)}</span></p>}
        <Linea sufijo="" series={[{ nombre: '1RM estimado', color: 'var(--accent)', puntos: hist.filter((h) => h.mejorE1rm).map((h) => [h.fecha, h.mejorE1rm!]) }]} />
        <p class="small muted">1RM estimado = carga × (1 + (reps + RIR) / 30). Sirve para comparar tus sesiones entre sí, no como máximo real.</p>
      </Card>

      <Card>
        <h2>Historial</h2>
        {hist.length === 0 ? <p class="muted">Sin registros todavía.</p> : (
          <ul class="limpia">
            {hist.slice().reverse().map((h) => (
              <li><b>{fechaCorta(h.fecha)}</b> <span class="muted small">{h.series.map((x) => `${num(x.kg, x.kg % 1 ? 1 : 0)}×${x.reps}@${x.rir}${x.parte2 ? `+${num(x.parte2.kg, 0)}×${x.parte2.reps}` : ''}`).join(' · ')}</span></li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2>Sustituciones</h2>
        {(ej.variantes ?? []).length > 0 && <p>Si no está la máquina: {(ej.variantes ?? []).map(ejercicioNombre).join(' · ')}</p>}
        <p>Principal: {ejercicioNombre(ej.sustituto)}</p>
        <p>Con dolor o sin equipo: {ejercicioNombre(ej.sustitutoDolor)}</p>
      </Card>
    </div>
  )
}

function ejercicioNombre(id: string) {
  try { return ejercicio(id).nombre } catch { return id }
}

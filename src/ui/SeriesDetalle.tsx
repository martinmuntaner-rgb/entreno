import type { Ejercicio, Prescripcion } from '../data/types'
import { comoAnotarPeso, descanso, detalleSeries } from '../lib/explicar'

/** Lista serie por serie. `hechas` marca las que ya se cargaron. */
export function SeriesDetalle({ pr, ej, hechas = 0 }: { pr: Prescripcion; ej: Ejercicio; hechas?: number }) {
  return (
    <div class="detalle">
      {detalleSeries(pr, ej).map((x) => (
        <div class={'paso-serie' + (x.n <= hechas ? ' hecha' : '')}>
          <span class="tag">Serie {x.n}{x.n <= hechas ? ' ✓' : ''}</span>
          <div><b>{x.titulo}</b><p class="muted small">{x.detalle}</p></div>
        </div>
      ))}
      <p class="small">Descanso entre series: <b>{descanso(pr.descansoSeg)}</b>{ej.lado ? `, después de hacer los dos lados. Los dos lados juntos son 1 serie.` : '.'}</p>
      <p class="small muted">{comoAnotarPeso(ej)}</p>
    </div>
  )
}

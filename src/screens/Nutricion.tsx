import { promedio7, sumarDias } from '../lib/calculos'
import { hoy, useEstado } from '../lib/store'
import { Card, num } from '../ui/comp'

const EQUIVALENCIAS = [
  'Arroz crudo 100 g ≈ fideos secos 100 g ≈ papa 450 g ≈ batata 400 g ≈ arroz precocido de microondas ~300 g cocido.',
  'Vegetales: congelados en bolsa (5 min de microondas), ensalada lista o tomates cherry. Con 150-200 g alcanza.',
  'Pollo ↔ carne magra ↔ cerdo magro ↔ pescado: mismo peso en crudo.',
  'Cocinar 2 veces por semana (domingo y miércoles) pollo y carbohidrato para 3 días.',
]

export function Nutricion() {
  const s = useEstado()
  const fin = hoy()
  const sem = s.diario.filter((d) => d.fecha > sumarDias(fin, -7) && d.fecha <= fin)
  const com = sem.filter((d) => d.comidasCumplidas != null)
  const pct = com.length ? (com.reduce((a, d) => a + d.comidasCumplidas!, 0) / (com.length * 4)) * 100 : null
  const libres = sem.filter((d) => d.comidaLibre).length
  const hambre = promedio7(s.diario, fin, 'hambre', 3)
  const energia = promedio7(s.diario, fin, 'energia', 3)

  return (
    <div>
      <h1>Nutrición</h1>
      <div class="grid2">
        <div class="stat"><span class="muted small">Cumplimiento 7 días</span><b>{pct == null ? '—' : Math.round(pct) + ' %'}</b></div>
        <div class="stat"><span class="muted small">Comidas libres (pauta 1-2)</span><b>{libres}</b></div>
        <div class="stat"><span class="muted small">Hambre media</span><b>{num(hambre)}/5</b></div>
        <div class="stat"><span class="muted small">Energía media</span><b>{num(energia)}/5</b></div>
      </div>
      <p class="small muted" style="margin: 8px 0 12px">Se cargan en «Registro del día» en Hoy.</p>

      <Card>
        <h2>Plan original</h2>
        {!s.dieta ? <p class="muted">Todavía no cargaste tu dieta. Más → Ajustes → «Importar copia o archivo de inicio».</p> : <>
        <p class="muted small">{s.dieta.origen}. {s.dieta.nota}</p>
        {s.dieta.comidas.map((c) => (
          <div style="margin-top: 8px">
            <h3>{c.comida}</h3>
            <ul class="limpia">{c.items.map((i) => <li class="small">{i}</li>)}</ul>
          </div>
        ))}
        <ul style="margin-top: 8px">{s.dieta.indicaciones.map((x) => <li class="small muted">{x}</li>)}</ul>
        </>}
      </Card>

      <Card destacada>
        <h2>Equivalencias para cocinar menos</h2>
        <p class="small muted">Mismas calorías y proteína. Propuesto el 20/12, a evaluar 2 semanas.</p>
        <ul>{EQUIVALENCIAS.map((e) => <li class="small">{e}</li>)}</ul>
      </Card>

      <Card>
        <h2>Cómo se decide un cambio</h2>
        <p class="small">Semanas 1-2: observación, no se tocan las calorías. Después, solo si el promedio de peso y la cintura lo justifican, de a un cambio por vez (±150-200 kcal) y evaluando 2 semanas. La revisión semanal te lo propone y vos confirmás.</p>
      </Card>
    </div>
  )
}

import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'

export function Stepper({ valor, paso, onCambio, etiqueta, min = 0 }: { valor: number; paso: number; onCambio: (n: number) => void; etiqueta: string; min?: number }) {
  const fix = (n: number) => Math.max(min, Math.round(n * 100) / 100)
  return (
    <div>
      <label>{etiqueta}</label>
      <div class="stepper">
        <button type="button" aria-label={`Restar ${paso} a ${etiqueta}`} onClick={() => onCambio(fix(valor - paso))}>−</button>
        <input type="number" inputMode="decimal" aria-label={etiqueta} value={valor}
          onInput={(e) => { const n = parseFloat((e.target as HTMLInputElement).value.replace(',', '.')); if (!isNaN(n)) onCambio(fix(n)) }} />
        <button type="button" aria-label={`Sumar ${paso} a ${etiqueta}`} onClick={() => onCambio(fix(valor + paso))}>+</button>
      </div>
    </div>
  )
}

export function Chips<T extends string | number>({ opciones, valor, onCambio, etiqueta }: { opciones: { v: T; t: string }[]; valor: T | undefined; onCambio: (v: T) => void; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta}>
      <label>{etiqueta}</label>
      <div class="row wrap">
        {opciones.map((o) => (
          <button type="button" role="radio" aria-checked={valor === o.v} class={'chip' + (valor === o.v ? ' on' : '')} onClick={() => onCambio(o.v)}>{o.t}</button>
        ))}
      </div>
    </div>
  )
}

export const Card = ({ children, destacada }: { children: ComponentChildren; destacada?: boolean }) => <div class={'card' + (destacada ? ' destacada' : '')}>{children}</div>

/** Gráfico de línea mínimo en SVG. series: [{ puntos: [x(fecha), y], color, punteada }] */
export function Linea({ series, alto = 140, sufijo = '' }: { series: { nombre: string; puntos: [string, number][]; color: string; punteada?: boolean }[]; alto?: number; sufijo?: string }) {
  const todos = series.flatMap((s) => s.puntos)
  if (todos.length < 2) return <p class="muted small">Faltan datos para el gráfico (mínimo 2 registros).</p>
  const fechas = [...new Set(todos.map((p) => p[0]))].sort()
  const ys = todos.map((p) => p[1])
  let min = Math.min(...ys), max = Math.max(...ys)
  if (max - min < 1e-6) { min -= 1; max += 1 }
  const pad = (max - min) * 0.1; min -= pad; max += pad
  const W = 320, H = alto, L = 34, B = 18
  const x = (f: string) => L + (fechas.indexOf(f) / Math.max(1, fechas.length - 1)) * (W - L - 6)
  const y = (v: number) => 6 + (1 - (v - min) / (max - min)) * (H - B - 6)
  const fmt = (v: number) => (Math.abs(max) >= 100 ? v.toFixed(0) : v.toFixed(1)).replace('.', ',')
  return (
    <svg class="chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={series.map((s) => s.nombre).join(' y ')}>
      {[min + pad, (min + max) / 2, max - pad].map((v) => (
        <g><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={2} y={y(v) + 3}>{fmt(v)}{sufijo}</text></g>
      ))}
      <text x={L} y={H - 4}>{fechas[0].slice(5).split('-').reverse().join('/')}</text>
      <text x={W - 34} y={H - 4}>{fechas[fechas.length - 1].slice(5).split('-').reverse().join('/')}</text>
      {series.map((s) => s.puntos.length > 0 && (
        <g>
          <polyline fill="none" stroke={s.color} stroke-width="2.5" stroke-dasharray={s.punteada ? '5 4' : undefined}
            points={s.puntos.slice().sort((a, b) => a[0].localeCompare(b[0])).map((p) => `${x(p[0])},${y(p[1])}`).join(' ')} />
          {!s.punteada && s.puntos.map((p) => <circle cx={x(p[0])} cy={y(p[1])} r="3" fill={s.color} />)}
        </g>
      ))}
    </svg>
  )
}

// --- Temporizador de descanso global (sobrevive al cambio de pantalla) ---
let finTimer: number | null = null
let totalTimer = 0
const subsT = new Set<() => void>()
export function iniciarDescanso(seg: number) { finTimer = Date.now() + seg * 1000; totalTimer = seg; subsT.forEach((f) => f()) }
export function cortarDescanso() { finTimer = null; subsT.forEach((f) => f()) }

export function Temporizador() {
  const [, set] = useState(0)
  useEffect(() => {
    const f = () => set((n) => n + 1)
    subsT.add(f)
    const iv = setInterval(() => {
      if (finTimer && Date.now() >= finTimer) {
        finTimer = null
        try { navigator.vibrate?.([300, 150, 300]) } catch { /* no soportado */ }
      }
      f()
    }, 500)
    return () => { subsT.delete(f); clearInterval(iv) }
  }, [])
  if (!finTimer) return null
  const rest = Math.max(0, Math.ceil((finTimer - Date.now()) / 1000))
  return (
    <div class="timer" role="timer" aria-live="off">
      <span>Descanso <span class="t">{Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}</span> <span class="small">/ {Math.round(totalTimer / 60 * 10) / 10} min</span></span>
      <span class="row">
        <button onClick={() => { finTimer = (finTimer ?? Date.now()) + 30000; totalTimer += 30 }} aria-label="Sumar 30 segundos">+30 s</button>
        <button onClick={cortarDescanso}>Listo</button>
      </span>
    </div>
  )
}

export const fechaLarga = (f: string) => new Date(f + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
export const fechaCorta = (f: string) => f.slice(5).split('-').reverse().join('/')
export const num = (n: number | null | undefined, d = 1) => (n == null ? '—' : n.toFixed(d).replace('.', ','))

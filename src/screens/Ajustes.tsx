import { useState } from 'preact/hooks'
import type { ArchivoInicio, Estado } from '../data/types'
import { generarDemo } from '../lib/demo'
import { actualizar, borrarModoActual, cambiarModo, hoy, reemplazar, useEstado } from '../lib/store'
import { Card } from '../ui/comp'

export function Ajustes() {
  const s = useEstado()
  const [msg, setMsg] = useState('')
  const p = s.perfil
  const setP = (campo: keyof Estado['perfil'], v: string | number) => actualizar((st) => ({ ...st, perfil: { ...st.perfil, [campo]: v } }))

  function exportar() {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `entreno-${s.modo}-${hoy()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    if (s.modo === 'real') localStorage.setItem('entreno.ultimoBackup', hoy())
    setMsg('Copia descargada. Guardala en Drive o en Archivos.')
  }
  function exportarCSV() {
    const filas = [['fecha', 'sesion', 'ejercicio', 'serie', 'kg', 'reps', 'rir', 'kg2', 'reps2', 'tecnica_ok', 'dolor']]
    for (const x of s.sesiones) for (const e of x.ejercicios) e.series.forEach((y, i) =>
      filas.push([x.fecha, x.sesion, e.ejercicio, String(i + 1), String(y.kg), String(y.reps), String(y.rir), String(y.parte2?.kg ?? ''), String(y.parte2?.reps ?? ''), y.tecnicaOk ? '1' : '0', String(y.dolor)]))
    const blob = new Blob([filas.map((f) => f.join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `entreno-series-${hoy()}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }
  function importar(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0]
    if (!file) return
    file.text().then((t) => {
      try {
        const j = JSON.parse(t) as Estado | ArchivoInicio
        if ((j as ArchivoInicio).tipo === 'entreno-inicio') {
          const a = j as ArchivoInicio
          actualizar((st) => ({ ...st, perfil: { ...st.perfil, ...(a.perfil ?? {}) }, dieta: a.dieta ?? st.dieta, referencias: { ...(st.referencias ?? {}), ...(a.referencias ?? {}) }, pesoInicial: a.pesoInicial ?? st.pesoInicial }))
          setMsg('Archivo de inicio cargado: perfil, dieta y cargas de referencia. Tus registros no se tocaron.')
          return
        }
        const d = j as Estado
        if (d.version !== 1 || !Array.isArray(d.sesiones)) throw new Error('formato')
        if (d.modo !== s.modo && !confirm(`El archivo es de modo «${d.modo}» y estás en «${s.modo}». ¿Importarlo igual acá?`)) return
        if (!confirm('Esto reemplaza los datos actuales de este modo. ¿Seguir?')) return
        reemplazar(d); setMsg('Datos importados.')
      } catch { setMsg('El archivo no es una copia válida de Entreno.') }
    })
  }

  return (
    <div>
      <h1>Ajustes</h1>
      <Card>
        <h2>Datos personales</h2>
        <div class="grid3">
          <div><label for="edad">Edad</label><input id="edad" type="number" value={p.edad} onChange={(e) => setP('edad', +(e.target as HTMLInputElement).value)} /></div>
          <div><label for="alt">Altura (cm)</label><input id="alt" type="number" value={p.alturaCm} onChange={(e) => setP('alturaCm', +(e.target as HTMLInputElement).value)} /></div>
          <div><label for="sexo">Sexo</label><input id="sexo" value={p.sexo} onChange={(e) => setP('sexo', (e.target as HTMLInputElement).value)} /></div>
        </div>
        <label for="obj">Objetivo</label>
        <textarea id="obj" rows={2} value={p.objetivo} onChange={(e) => setP('objetivo', (e.target as HTMLTextAreaElement).value)} />
        <label for="dias">Días disponibles</label>
        <input id="dias" value={p.dias} onChange={(e) => setP('dias', (e.target as HTMLInputElement).value)} />
        <label for="eq">Equipamiento</label>
        <input id="eq" value={p.equipamiento} onChange={(e) => setP('equipamiento', (e.target as HTMLInputElement).value)} />
        <p class="small muted" style="margin-top: 8px">Unidades: kg · km.</p>
      </Card>

      <Card>
        <h2>Apariencia</h2>
        <div class="row">
          <button class={'chip' + (p.tema === 'oscuro' ? ' on' : '')} onClick={() => setP('tema', 'oscuro')}>Oscuro</button>
          <button class={'chip' + (p.tema === 'claro' ? ' on' : '')} onClick={() => setP('tema', 'claro')}>Claro</button>
        </div>
      </Card>

      <Card>
        <h2>Copia de seguridad</h2>
        <p class="small muted">El archivo de inicio (perfil, dieta y cargas de referencia) se carga con el mismo botón y no borra tus registros. </p>
        <p class="small muted">Tus datos viven solo en este teléfono. Si borrás el navegador o cambiás de teléfono, se pierden sin una copia. Exportá una por semana.</p>
        <div class="row wrap" style="margin-top: 8px">
          <button class="primary" onClick={exportar}>Exportar copia (JSON)</button>
          <button onClick={exportarCSV}>Series en CSV</button>
          <label class="btn" style="margin: 0; color: var(--text)">Importar copia o archivo de inicio<input type="file" accept="application/json" class="sr" onChange={importar} /></label>
        </div>
        {msg && <p class="aviso ok">{msg}</p>}
      </Card>

      <Card>
        <h2>Modo</h2>
        <p class="small muted">Los datos de demostración se guardan aparte y nunca se mezclan con los reales.</p>
        <div class="row wrap" style="margin-top: 8px">
          <button class={'chip' + (s.modo === 'real' ? ' on' : '')} onClick={() => cambiarModo('real')}>Mis datos</button>
          <button class={'chip' + (s.modo === 'demo' ? ' on' : '')} onClick={() => { cambiarModo('demo'); if (!localStorage.getItem('entreno.demo.v1')) reemplazar(generarDemo()) }}>Demostración</button>
        </div>
        {s.modo === 'demo' && <button style="margin-top: 8px" onClick={() => reemplazar(generarDemo())}>Regenerar datos de demostración</button>}
      </Card>

      <Card>
        <h2>Privacidad</h2>
        <ul class="small">
          <li>Sin cuentas, sin servidores propios, sin claves de API.</li>
          <li>Nada se sube a internet. Lo único externo es YouTube cuando abrís un video (modo sin cookies).</li>
          <li>Fotos: no se guardan en la app en esta versión; usá la galería del teléfono.</li>
        </ul>
        <button class="ghost" style="margin-top: 8px; color: var(--bad)" onClick={() => { if (confirm(`¿Borrar TODOS los datos del modo «${s.modo}»? No se puede deshacer.`)) borrarModoActual() }}>Borrar datos de este modo</button>
      </Card>
      <p class="small muted">Esta app no reemplaza a un médico, nutricionista, kinesiólogo o entrenador presencial.</p>
    </div>
  )
}

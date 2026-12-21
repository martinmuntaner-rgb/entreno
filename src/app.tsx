import { useEffect, useState } from 'preact/hooks'
import { useEstado } from './lib/store'
import { Ajustes } from './screens/Ajustes'
import { Ejercicio } from './screens/Ejercicio'
import { Entrenar } from './screens/Entrenar'
import { Inicio } from './screens/Inicio'
import { Nutricion } from './screens/Nutricion'
import { Plan } from './screens/Plan'
import { Progreso } from './screens/Progreso'
import { Revision } from './screens/Revision'
import { Card, Temporizador } from './ui/comp'

const leerRuta = () => location.hash.replace(/^#\/?/, '') || 'inicio'

const ICONOS: Record<string, string> = {
  inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  entrenar: 'M2 10h3v4H2zM19 10h3v4h-3zM5 7h3v10H5zM16 7h3v10h-3zM8 11h8v2H8z',
  plan: 'M4 5h16v15H4zM4 9h16M9 3v4M15 3v4',
  progreso: 'M4 19V5M4 19h16M7 15l4-4 3 3 5-6',
  mas: 'M5 12h.01M12 12h.01M19 12h.01',
}

export function App() {
  const s = useEstado()
  const [ruta, setRuta] = useState(leerRuta())
  useEffect(() => {
    const f = () => { setRuta(leerRuta()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { document.documentElement.dataset.tema = s.perfil.tema }, [s.perfil.tema])
  const irA = (r: string) => { location.hash = '/' + r }
  const [base, param] = ruta.split('/')
  const tab = ['nutricion', 'revision', 'ajustes', 'mas'].includes(base) ? 'mas' : base === 'ejercicio' ? 'entrenar' : base

  let pantalla
  switch (base) {
    case 'entrenar': pantalla = <Entrenar irA={irA} />; break
    case 'ejercicio': pantalla = <Ejercicio id={param} volver={() => history.back()} />; break
    case 'plan': pantalla = <Plan irA={irA} />; break
    case 'progreso': pantalla = <Progreso irA={irA} />; break
    case 'nutricion': pantalla = <Nutricion />; break
    case 'revision': pantalla = <Revision />; break
    case 'ajustes': pantalla = <Ajustes />; break
    case 'mas': pantalla = (
      <div>
        <h1>Más</h1>
        {[['nutricion', 'Nutrición', 'Dieta, equivalencias y cumplimiento'], ['revision', 'Revisión semanal', 'Análisis del domingo y ajustes'], ['ajustes', 'Ajustes', 'Perfil, copia de seguridad y privacidad']].map(([r, t, d]) => (
          <Card><button class="ghost full" style="justify-content: space-between; padding: 0; min-height: 0" onClick={() => irA(r)}><span style="text-align: left"><b>{t}</b><br /><span class="muted small">{d}</span></span><span aria-hidden="true">›</span></button></Card>
        ))}
      </div>
    ); break
    default: pantalla = <Inicio irA={irA} />
  }

  return (
    <>
      <main>{pantalla}</main>
      <Temporizador />
      <nav class="nav" aria-label="Navegación principal">
        <div>
          {[['inicio', 'Hoy'], ['entrenar', 'Entrenar'], ['plan', 'Plan'], ['progreso', 'Progreso'], ['mas', 'Más']].map(([r, t]) => (
            <button class={tab === r ? 'on' : ''} aria-current={tab === r ? 'page' : undefined} onClick={() => irA(r)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={r === 'mas' ? 4 : 2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={ICONOS[r]} /></svg>
              {t}
            </button>
          ))}
        </div>
      </nav>
    </>
  )
}

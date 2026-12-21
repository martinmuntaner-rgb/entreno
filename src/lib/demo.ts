import { sesion, sesionDeFecha } from '../data/plan'
import type { Estado, SesionHecha } from '../data/types'
import { sumarDias } from './calculos'
import { estadoVacio, hoy } from './store'

// Datos inventados para probar la app. Solo se guardan en la clave de demostración.
export function generarDemo(): Estado {
  const s = estadoVacio('demo')
  s.perfil.nombre = 'Demo'
  const fin = sumarDias(hoy(), -1)
  let rnd = 7
  const r = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280 }
  const cargas: Record<string, number> = {}
  for (let i = 27; i >= 0; i--) {
    const f = sumarDias(fin, -i)
    const sem = Math.floor((27 - i) / 7) + 1
    s.diario.push({ fecha: f, peso: Math.round((82 - (27 - i) * 0.02 + (r() - 0.5) * 0.8) * 10) / 10, pasos: 9000 + Math.round(r() * 5000), sueñoHoras: 6.5 + Math.round(r() * 3) / 2,
      energia: 3 + Math.round(r()), hambre: 2 + Math.round(r() * 2), comidasCumplidas: r() > 0.2 ? 4 : 3, comidaLibre: r() > 0.85,
      ...(i % 7 === 0 ? { cintura: Math.round((86 - (27 - i) * 0.03) * 10) / 10 } : {}) })
    const ses = sesion(sem, sesionDeFecha(f))
    if (ses.tipo === 'carrera') s.carreras.push({ id: 'c' + i, fecha: f, km: ses.carrera!.kmMin + 1, minutos: Math.round((ses.carrera!.kmMin + 1) * 6.1), tipo: 'suave', esfuerzo: 4, piernasPesadas: false })
    if (ses.tipo === 'fuerza') {
      const sh: SesionHecha = { id: 's' + i, fecha: f, semana: sem, sesion: ses.id, terminada: true, ejercicios: ses.prescripciones.map((p) => {
        const base = cargas[p.ejercicio] ?? (p.ejercicio.includes('sentadilla') ? 120 : p.ejercicio.includes('press') ? 30 : 25)
        const reps = Math.min(p.repMax, p.repMin + Math.round(r() * (p.repMax - p.repMin + 1)))
        cargas[p.ejercicio] = reps >= p.repMax ? base + 2.5 : base
        return { ejercicio: p.ejercicio, original: p.ejercicio, series: Array.from({ length: p.series }, (_, k) => ({ kg: base, reps: Math.max(p.repMin, reps - k), rir: 2, tecnicaOk: true, dolor: 0 })) }
      }) }
      s.sesiones.push(sh)
    }
  }
  return s
}

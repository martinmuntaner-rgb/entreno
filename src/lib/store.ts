import { useEffect, useState } from 'preact/hooks'
import type { Estado } from '../data/types'
import { INICIO_PLAN, configurarDescargas } from '../data/plan'

// Datos reales y de demostración se guardan en claves distintas: nunca se mezclan.
const CLAVE = { real: 'entreno.real.v1', demo: 'entreno.demo.v1' } as const
const CLAVE_MODO = 'entreno.modo'

export function estadoVacio(modo: Estado['modo']): Estado {
  return {
    version: 1,
    modo,
    perfil: {
      nombre: '', edad: 0, sexo: '', alturaCm: 0,
      objetivo: '',
      dias: 'Gym lun/mar/jue/vie · carrera mié/sáb · descanso dom',
      equipamiento: '', unidades: 'kg', tema: 'oscuro', inicioPlan: INICIO_PLAN,
    },
    sesiones: [], carreras: [], diario: [], revisiones: [], ajustes: [],
  }
}

function leer(modo: Estado['modo']): Estado {
  try {
    const raw = localStorage.getItem(CLAVE[modo])
    if (raw) {
      const s = JSON.parse(raw) as Estado
      if (s.version === 1) return { ...estadoVacio(modo), ...s, modo }
    }
  } catch { /* datos corruptos: se arranca vacío, el respaldo está en exportar */ }
  return estadoVacio(modo)
}

let modo: Estado['modo'] = (localStorage.getItem(CLAVE_MODO) as Estado['modo']) || 'real'
let estado: Estado = leer(modo)
configurarDescargas(estado.semanasDescarga)
const subs = new Set<() => void>()

export const getEstado = () => estado

export function actualizar(fn: (s: Estado) => Estado) {
  estado = fn(estado)
  configurarDescargas(estado.semanasDescarga)
  localStorage.setItem(CLAVE[estado.modo], JSON.stringify(estado))
  subs.forEach((f) => f())
}

export function cambiarModo(m: Estado['modo']) {
  modo = m
  localStorage.setItem(CLAVE_MODO, m)
  estado = leer(m)
  configurarDescargas(estado.semanasDescarga)
  subs.forEach((f) => f())
}

export function reemplazar(s: Estado) {
  actualizar(() => ({ ...estadoVacio(estado.modo), ...s, modo: estado.modo }))
}

export function borrarModoActual() {
  localStorage.removeItem(CLAVE[estado.modo])
  estado = estadoVacio(estado.modo)
  configurarDescargas([])
  subs.forEach((f) => f())
}

export function useEstado(): Estado {
  const [, set] = useState(0)
  useEffect(() => {
    const f = () => set((n) => n + 1)
    subs.add(f)
    return () => { subs.delete(f) }
  }, [])
  return estado
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2))

export const hoy = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
}

export async function pedirPersistencia() {
  try { if (navigator.storage?.persist) await navigator.storage.persist() } catch { /* opcional */ }
}

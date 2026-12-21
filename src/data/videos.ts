import type { Video } from './types'
import datos from './videos.json'

type Fila = Video & { id: string; url: string | null }
const lista = datos as unknown as Fila[]

export function videoDe(id: string): Video | null {
  const v = lista.find((x) => x.id === id)
  return v && v.url && v.verificado_oembed ? v : null
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

import { render } from 'preact'
import './index.css'
import { App } from './app.tsx'
import { pedirPersistencia } from './lib/store'

render(<App />, document.getElementById('app')!)

pedirPersistencia()
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sin modo offline */ })
}

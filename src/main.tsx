import '@fontsource-variable/grenze-gotisch'
import '@fontsource-variable/sofia-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { trazerDoEnderecoAntigo } from './mudanca'
import './styles/app.css'

await trazerDoEnderecoAntigo().catch(() => {})
const [{ App }, { Protecao }] = await Promise.all([import('./App'), import('./ui/Protecao')])
createRoot(document.getElementById('root')!).render(<StrictMode><Protecao><App /></Protecao></StrictMode>)

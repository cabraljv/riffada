import '@fontsource-variable/grenze-gotisch'
import '@fontsource-variable/sofia-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles/app.css'
import { Protecao } from './ui/Protecao'

createRoot(document.getElementById('root')!).render(<StrictMode><Protecao><App /></Protecao></StrictMode>)

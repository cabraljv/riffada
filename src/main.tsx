import '@fontsource-variable/grenze-gotisch'
import '@fontsource-variable/sofia-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles/app.css'
import './styles/treino.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

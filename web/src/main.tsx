import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './styles/componentes.css'
import './styles/paginas.css'
import App from './App.tsx'
import RequiereSesion from './auth/RequiereSesion.tsx'
import SesionProvider from './auth/SesionProvider.tsx'
import { aplicarTemaInicial } from './utils/tema.ts'

aplicarTemaInicial() // antes de pintar, para no ver un destello del otro tema

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SesionProvider>
      <RequiereSesion>
        <App />
      </RequiereSesion>
    </SesionProvider>
  </StrictMode>,
)

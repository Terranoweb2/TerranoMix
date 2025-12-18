import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { FullscreenOutput } from './components/fullscreen/FullscreenOutput.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/fullscreen" element={<FullscreenOutput />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)

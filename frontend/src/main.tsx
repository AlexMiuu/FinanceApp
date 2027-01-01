import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted, so the first paint does not wait on a third-party font request.
// Both are variable fonts: one file covers Big Shoulders 700-900 and Geist 400-700.
import '@fontsource-variable/big-shoulders-display'
import '@fontsource-variable/geist'
// Zilla Slab is for the public pages' headlines only; 600 and 700, with Romanian diacritics.
import '@fontsource/zilla-slab/latin-600.css'
import '@fontsource/zilla-slab/latin-700.css'
import '@fontsource/zilla-slab/latin-ext-600.css'
import '@fontsource/zilla-slab/latin-ext-700.css'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from '@/app/ThemeProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
)

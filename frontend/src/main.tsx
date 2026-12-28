import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted, so the first paint does not wait on a third-party font request.
// Both are variable fonts: one file covers Big Shoulders 700-900 and Geist 400-700.
import '@fontsource-variable/big-shoulders-display'
import '@fontsource-variable/geist'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from '@/app/ThemeProvider'
import { ToastProvider } from '@/components/Toast'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
)

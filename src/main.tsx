import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { I18nProvider } from "@/context/LangContext"
import "./i18n"

async function enableMocking() {
  if (!import.meta.env.DEV) return
  const { worker } = await import('./mocks/browser')
  const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
  await worker.start({
    serviceWorker: { url: '/mockServiceWorker.js' },
    onUnhandledFrame: ({ frame, defaults }: any) => {
      const url = (frame as any)?.data?.request?.url ?? (frame as any)?.request?.url ?? ''
      if (url.startsWith(apiUrl) && apiUrl) throw new Error(`[MSW] Unhandled API request: ${url}`)
    },
  })
}

enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </React.StrictMode>,
  )
})

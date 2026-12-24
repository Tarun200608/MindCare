import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import './index.css'
import App from './App.jsx'
import './PatientMobile.css'
import './Welcome.css'
import './PatientActivities.css'
import './PatientLauncher.css'
import './ActivityWorkspace.css'
import './components/SelfCare.css'
import { API_URL } from './api'
import { watchSession } from './watchSession'

const restoreFetch = watchSession(window, API_URL)
if (import.meta.hot) import.meta.hot.dispose(restoreFetch)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)


if ((import.meta.env.DEV || Capacitor.isNativePlatform()) && 'serviceWorker' in navigator) {
  // Vite and the native bundle already serve their own current assets.
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => registration.unregister())
  })
} else if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('MindCare service worker registration failed:', error);
    });
  });
}

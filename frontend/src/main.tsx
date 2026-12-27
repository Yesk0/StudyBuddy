import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app'
import { applyTheme } from '@/shared/lib'

// Set the theme before the first paint so dark mode does not flash white.
applyTheme()

// Pages load in chunks named by content hash. After a deploy, a tab opened earlier asks for chunks
// that no longer exist: reload once to get the new version instead of showing an error screen.
const RELOADED_AT_KEY = 'studybuddy.chunkReloadAt'
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_AT_KEY) ?? 0)
    // A chunk that is still missing right after a reload is a real failure: let it surface.
    if (Date.now() - last < 10_000) return
    sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()))
  } catch {
    // Without storage there is no loop guard; a single reload is still the better outcome.
  }
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import '@fontsource-variable/grenze-gotisch'
import '@fontsource-variable/sofia-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { preferredLanguage, setLanguage } from './i18n'
import { bringFromOldAddress } from './old-address'
import './styles/app.css'
import { takeOldData } from './take-old-data'

// The texts come first: everything after this may have something to say.
await setLanguage(preferredLanguage(), false)
// A failure here leaves the old copy where it was, to be tried again next time.
await takeOldData().catch((e: unknown) => console.error('Could not move the old data', e))
await bringFromOldAddress().catch(() => {})
const [{ Root }, { ErrorBoundary }] = await Promise.all([import('./App'), import('./ui/ErrorBoundary')])
createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><Root /></ErrorBoundary></StrictMode>)

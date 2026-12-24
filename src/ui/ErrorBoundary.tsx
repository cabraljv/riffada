import { Component, type ReactNode } from 'react'
import { t } from '../i18n'

/** An error on a screen must not become a blank page: the practice is saved, reloading is enough. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="bare">
        <div className="lesson-single" role="alert">
          <h1>{t.errors.crash.title}</h1>
          <p>{t.errors.crash.text}</p>
          <button className="btn" onClick={() => { location.hash = ''; location.reload() }}>{t.errors.crash.back}</button>
        </div>
      </main>
    )
  }
}

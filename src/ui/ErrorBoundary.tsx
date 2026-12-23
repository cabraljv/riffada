import { Component, type ReactNode } from 'react'

/** Um erro de tela não pode virar página em branco: o treino está guardado, basta recarregar. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { brokeStreak: boolean }> {
  state = { brokeStreak: false }
  static getDerivedStateFromError = () => ({ brokeStreak: true })
  render() {
    if (!this.state.brokeStreak) return this.props.children
    return (
      <main className="bare">
        <div className="lesson-single" role="alert">
          <h1>A corda arrebentou</h1>
          <p>Algo falhou nesta tela. Seu treino está guardado.</p>
          <button className="btn" onClick={() => { location.hash = ''; location.reload() }}>Voltar para a turnê</button>
        </div>
      </main>
    )
  }
}

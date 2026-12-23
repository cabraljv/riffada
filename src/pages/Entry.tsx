import { useCallback, useEffect, useMemo, useState } from 'react'
import { previousAccount, continueAsGuest, hasServer } from '../account/account'
import { useStore } from '../state/store'
import { AccountForm } from '../ui/AccountForm'
import { chordMarks, Guitar3D } from '../ui/Guitar3D'

/** A porta do app: entrar, criar conta ou seguir como convidado. O convidado nunca depende da rede. */
export function Entry() {
  const [previous] = useState(previousAccount)
  const hasPracticed = useStore((s) => s.started)
  const [mode, setMode] = useState<'signIn' | 'create'>(previous ? 'signIn' : 'create')
  // Começa supondo que há servidor: quem tem rede não vê a tela mudar.
  const [server, setServer] = useState(true)
  const lookForServer = useCallback(() => void hasServer().then(setServer), [])
  useEffect(lookForServer, [lookForServer])
  const marks = useMemo(() => chordMarks('Em'), [])
  return (
    <div className="intro">
      <div className="intro-guitar"><Guitar3D marks={marks} spot="cover" guides={false} label="Guitarra vermelha em V, com o acorde Mi menor marcado" /></div>
      <div className="intro-text">
        <h1>Da garagem ao festival</h1>
        <p>Aprenda guitarra de rock e metal. Cada coisa que você aprende vira um patch no seu colete.</p>
        <section className="door" aria-label="Conta">
          {server ? (
            <>
              <div className="segmented" role="radiogroup" aria-label="O que fazer">
                <button role="radio" aria-checked={mode === 'create'} onClick={() => setMode('create')}>Criar conta</button>
                <button role="radio" aria-checked={mode === 'signIn'} onClick={() => setMode('signIn')}>Já tenho conta</button>
              </div>
              <AccountForm key={mode} mode={mode} initialName={mode === 'signIn' ? previous ?? '' : ''} />
            </>
          ) : (
            <p role="status">Sem conexão com o servidor. Continue como convidado e crie a conta depois. <button className="link" onClick={lookForServer}>Tentar de novo</button></p>
          )}
          <div className="door-guest">
            <button className="btn btn-line" onClick={continueAsGuest}>Continuar como convidado</button>
            <small className="muted">{hasPracticed ? 'O treino que já está neste navegador continua aqui, e só aqui.' : 'Seu treino fica só neste navegador. Dá para criar a conta depois, no Colete.'}</small>
          </div>
        </section>
      </div>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { contaAnterior, continuarConvidado, temServidor } from '../conta/conta'
import { useStore } from '../state/store'
import { FormularioConta } from '../ui/FormularioConta'
import { chordMarks, Guitar3D } from '../ui/Guitar3D'

/** A porta do app: entrar, criar conta ou seguir como convidado. O convidado nunca depende da rede. */
export function Entrada() {
  const [antes] = useState(contaAnterior)
  const jaTreinou = useStore((s) => s.comecou)
  const [modo, setModo] = useState<'entrar' | 'criar'>(antes ? 'entrar' : 'criar')
  // Começa supondo que há servidor: quem tem rede não vê a tela mudar.
  const [servidor, setServidor] = useState(true)
  const procura = useCallback(() => void temServidor().then(setServidor), [])
  useEffect(procura, [procura])
  const marks = useMemo(() => chordMarks('Em'), [])
  return (
    <div className="intro">
      <div className="intro-guitar"><Guitar3D marks={marks} spot="capa" guides={false} label="Guitarra vermelha em V, com o acorde Mi menor marcado" /></div>
      <div className="intro-text">
        <h1>Da garagem ao festival</h1>
        <p>Aprenda guitarra de rock e metal. Cada coisa que você aprende vira um patch no seu colete.</p>
        <section className="porta" aria-label="Conta">
          {servidor ? (
            <>
              <div className="segmented" role="radiogroup" aria-label="O que fazer">
                <button role="radio" aria-checked={modo === 'criar'} onClick={() => setModo('criar')}>Criar conta</button>
                <button role="radio" aria-checked={modo === 'entrar'} onClick={() => setModo('entrar')}>Já tenho conta</button>
              </div>
              <FormularioConta key={modo} modo={modo} nomeInicial={modo === 'entrar' ? antes ?? '' : ''} />
            </>
          ) : (
            <p role="status">Sem conexão com o servidor. Continue como convidado e crie a conta depois. <button className="link" onClick={procura}>Tentar de novo</button></p>
          )}
          <div className="porta-convidado">
            <button className="btn btn-line" onClick={continuarConvidado}>Continuar como convidado</button>
            <small className="muted">{jaTreinou ? 'O treino que já está neste navegador continua aqui, e só aqui.' : 'Seu treino fica só neste navegador. Dá para criar a conta depois, no Colete.'}</small>
          </div>
        </section>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { apagarConta, criarConta, donoDiferente, entrar, ErroDaApi } from '../conta/conta'

export type Pedido = 'criar' | 'entrar' | 'apagar'
const ACAO: Record<Pedido, string> = { criar: 'Criar conta', entrar: 'Entrar', apagar: 'Apagar a conta' }

/** Usuário e senha, para a tela de entrada e para o Colete. Apagar pede só a senha. */
export function FormularioConta({ modo, nomeInicial = '', onPronto }: { modo: Pedido; nomeInicial?: string; onPronto?: () => void }) {
  const [nome, setNome] = useState(nomeInicial)
  const [senha, setSenha] = useState('')
  const [mostra, setMostra] = useState(false)
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const outro = modo !== 'apagar' && nome.trim().length > 2 ? donoDiferente(nome) : null
  const enviar = async () => {
    setErro('')
    setIndo(true)
    try {
      await (modo === 'criar' ? criarConta({ nome, senha }) : modo === 'entrar' ? entrar({ nome, senha }) : apagarConta(senha))
      onPronto?.()
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : 'Algo falhou aqui no app. Recarregue a página e tente de novo.')
      setIndo(false)
    }
  }
  return (
    <form className="account-form" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      {modo === 'apagar' && <p>Sua conta e seu treino saem do servidor na hora, sem volta. As cópias de segurança são apagadas em até 30 dias. O treino deste navegador continua aqui.</p>}
      {modo !== 'apagar' && (
        <label>Usuário
          <input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} required minLength={3} maxLength={32} value={nome} onChange={(e) => setNome(e.target.value)} />
          {modo === 'criar' && <small className="muted">De 3 a 32 letras ou números, sem espaço nem acento.</small>}
        </label>
      )}
      <label>Senha
        <input name="password" type={mostra ? 'text' : 'password'} autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} />
        {modo === 'criar' && <small className="muted">Pelo menos 8 caracteres. Não há e-mail para recuperar, então guarde bem.</small>}
      </label>
      <label className="switch"><input type="checkbox" checked={mostra} onChange={(e) => setMostra(e.target.checked)} /> Mostrar a senha</label>
      {outro && <p className="tip">{modo === 'criar' ? `O treino que está neste navegador, de ${outro}, vai junto para a conta nova.` : `Este navegador guarda o treino de ${outro}. Entrar com outro nome troca pelo desta conta. O de ${outro} continua no servidor até onde já foi enviado.`}</p>}
      {erro && <p className="error" role="alert">{erro}</p>}
      <button className="btn" disabled={indo}>{indo ? 'Um instante…' : ACAO[modo]}</button>
    </form>
  )
}

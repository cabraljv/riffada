import { useState } from 'react'
import { deleteAccount, createAccount, otherOwner, signIn, ApiError } from '../account/account'

export type Request = 'create' | 'signIn' | 'delete'
const ACTION: Record<Request, string> = { create: 'Criar conta', signIn: 'Entrar', delete: 'Apagar a conta' }

/** Usuário e senha, para a tela de entrada e para o Colete. Apagar pede só a senha. */
export function AccountForm({ mode, initialName = '', onReady }: { mode: Request; initialName?: string; onReady?: () => void }) {
  const [name, setName] = useState(initialName)
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [error, setError] = useState('')
  const [going, setGoing] = useState(false)
  const other = mode !== 'delete' && name.trim().length > 2 ? otherOwner(name) : null
  const submit = async () => {
    setError('')
    setGoing(true)
    try {
      await (mode === 'create' ? createAccount({ name, password }) : mode === 'signIn' ? signIn({ name, password }) : deleteAccount(password))
      onReady?.()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Algo falhou aqui no app. Recarregue a página e tente de novo.')
      setGoing(false)
    }
  }
  return (
    <form className="account-form" onSubmit={(e) => { e.preventDefault(); void submit() }}>
      {mode === 'delete' && <p>Sua conta e seu treino saem do servidor na hora, sem volta. As cópias de segurança são apagadas em até 30 dias. O treino deste navegador continua aqui.</p>}
      {mode !== 'delete' && (
        <label>Usuário
          <input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} required minLength={3} maxLength={32} value={name} onChange={(e) => setName(e.target.value)} />
          {mode === 'create' && <small className="muted">De 3 a 32 letras ou números, sem espaço nem acento.</small>}
        </label>
      )}
      <label>Senha
        <input name="password" type={shown ? 'text' : 'password'} autoComplete={mode === 'create' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        {mode === 'create' && <small className="muted">Pelo menos 8 caracteres. Não há e-mail para recuperar, então guarde bem.</small>}
      </label>
      <label className="switch"><input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} /> Mostrar a senha</label>
      {other && <p className="tip">{mode === 'create' ? `O treino que está neste navegador, de ${other}, vai junto para a conta nova.` : `Este navegador guarda o treino de ${other}. Entrar com outro nome troca pelo desta conta. O de ${other} continua no servidor até onde já foi enviado.`}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={going}>{going ? 'Um instante…' : ACTION[mode]}</button>
    </form>
  )
}

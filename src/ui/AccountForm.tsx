import { useState } from 'react'
import { deleteAccount, createAccount, otherOwner, signIn } from '../account/account'
import { t } from '../i18n'
import { accountError } from './account-error'

export type Request = 'create' | 'signIn' | 'delete'

/** Username and password, for the entry screen and for the vest. Deleting only asks for the password. */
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
      setError(accountError(e))
      setGoing(false)
    }
  }
  const x = t.home.account
  return (
    <form className="account-form" onSubmit={(e) => { e.preventDefault(); void submit() }}>
      {mode === 'delete' && <p>{x.deleteText}</p>}
      {mode !== 'delete' && (
        <label>{x.username}
          <input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} required minLength={3} maxLength={32} value={name} onChange={(e) => setName(e.target.value)} />
          {mode === 'create' && <small className="muted">{x.usernameHint}</small>}
        </label>
      )}
      <label>{x.password}
        <input name="password" type={shown ? 'text' : 'password'} autoComplete={mode === 'create' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        {mode === 'create' && <small className="muted">{x.passwordHint}</small>}
      </label>
      <label className="switch"><input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} /> {x.showPassword}</label>
      {other && <p className="tip">{mode === 'create' ? x.takesAlong(other) : x.swaps(other)}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={going}>{going ? x.wait : x[mode]}</button>
    </form>
  )
}

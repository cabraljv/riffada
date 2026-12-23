import { useEffect, useState } from 'react'
import { previousAccount, signOut, sync, hasServer, useAccount } from '../account/account'
import { AccountForm, type Request } from './AccountForm'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

const STATE_TEXT = { out: '', syncing: 'Sincronizando…', ok: 'Tudo guardado no servidor.', waiting: 'Sem conexão. Tento de novo sozinho.', filled: 'O servidor não tem mais espaço para o seu treino. Ele continua guardado aqui: baixe um backup.' }

/** Conta opcional: guarda o treino no servidor e leva para outros aparelhos. */
export function AccountPanel() {
  const { name, state, remaining } = useAccount()
  const [available, setAvailable] = useState(!!name)
  const [notice, setNotice] = useState('')
  const [mode, setMode] = useState<Request | null>(null)
  useEffect(() => {
    if (!name) void hasServer().then(setAvailable)
  }, [name])
  if (!available && !name) return null
  const previous = previousAccount()
  return (
    <section className="account">
      <Icon name="ticket" size={96} />
      <div>
        {name ? (
          <>
            <h2>Conta de {name}</h2>
            <p role="status">{STATE_TEXT[state]}{remaining > 0 && ` Faltam ${remaining.toLocaleString('pt-BR')} registros.`}</p>
            <div className="row">
              <button className="btn btn-line" onClick={() => void sync()}>Sincronizar agora</button>
              <a className="btn btn-line" href="./api/export" download>Baixar do servidor</a>
              <button className="link" onClick={() => { setNotice(''); signOut().catch((e: Error) => setNotice(e.message)) }}>Sair</button>
              <button className="link danger" onClick={() => setMode('delete')}>Apagar a conta</button>
            </div>
            {notice && <p className="error" role="alert">{notice}</p>}
          </>
        ) : (
          <>
            <h2>{previous ? `Entre de novo, ${previous}` : 'Não perca seu treino'}</h2>
            <p>{previous ? 'Você está fora da conta neste endereço. Entre para continuar sincronizando de onde parou.' : <>Com uma conta, o progresso e cada nota tocada ficam guardados no servidor e aparecem em qualquer aparelho. Sem conta, tudo continua só aqui.</>}</p>
            <div className="row">
              <button className="btn" onClick={() => setMode('create')}>Criar conta</button>
              <button className="btn btn-line" onClick={() => setMode('signIn')}>Já tenho conta</button>
            </div>
          </>
        )}
      </div>
      {mode && <AccountSheet mode={mode} onClose={() => setMode(null)} />}
    </section>
  )
}

const TITLE = { create: 'Criar conta', signIn: 'Entrar', delete: 'Apagar a conta?' }
function AccountSheet({ mode, onClose }: { mode: Request; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={TITLE[mode]}>
      <h2 className="account-title">{TITLE[mode]}</h2>
      <AccountForm mode={mode} initialName={mode === 'signIn' ? previousAccount() ?? '' : ''} onReady={onClose} />
    </Sheet>
  )
}

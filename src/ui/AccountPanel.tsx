import { useEffect, useState } from 'react'
import { previousAccount, signOut, sync, hasServer, useAccount } from '../account/account'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { accountError } from './account-error'
import { AccountForm, type Request } from './AccountForm'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

/** Optional account: keeps the practice on the server and takes it to other devices. */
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
  const x = t.home.account
  return (
    <section className="account">
      <Icon name="ticket" size={96} />
      <div>
        {name ? (
          <>
            <h2>{x.of(name)}</h2>
            <p role="status">{x.state[state]}{remaining > 0 && ` ${x.remaining(remaining, say.number(remaining))}`}</p>
            <div className="row">
              <button className="btn btn-line" onClick={() => void sync()}>{x.sync}</button>
              <a className="btn btn-line" href="./api/export" download>{x.download}</a>
              <button className="link" onClick={() => { setNotice(''); signOut().catch((e: unknown) => setNotice(accountError(e))) }}>{x.signOut}</button>
              <button className="link danger" onClick={() => setMode('delete')}>{x.delete}</button>
            </div>
            {notice && <p className="error" role="alert">{notice}</p>}
          </>
        ) : (
          <>
            <h2>{previous ? x.again(previous) : x.invite}</h2>
            <p>{previous ? x.againText : x.inviteText}</p>
            <div className="row">
              <button className="btn" onClick={() => setMode('create')}>{x.create}</button>
              <button className="btn btn-line" onClick={() => setMode('signIn')}>{x.haveOne}</button>
            </div>
          </>
        )}
      </div>
      {mode && <AccountSheet mode={mode} onClose={() => setMode(null)} />}
    </section>
  )
}

function AccountSheet({ mode, onClose }: { mode: Request; onClose: () => void }) {
  const x = t.home.account
  const title = mode === 'delete' ? x.deleteTitle : x[mode]
  return (
    <Sheet onClose={onClose} label={title}>
      <h2 className="account-title">{title}</h2>
      <AccountForm mode={mode} initialName={mode === 'signIn' ? previousAccount() ?? '' : ''} onReady={onClose} />
    </Sheet>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { previousAccount, continueAsGuest, hasServer } from '../account/account'
import { t } from '../i18n'
import { useStore } from '../state/store'
import { AccountForm } from '../ui/AccountForm'
import { chordMarks, Guitar3D } from '../ui/Guitar3D'
import { LanguagePicker } from '../ui/LanguagePicker'

/** The door of the app: log in, create an account or go on as a guest. The guest never depends on the network. */
export function Entry() {
  const [previous] = useState(previousAccount)
  const hasPracticed = useStore((s) => s.started)
  const [mode, setMode] = useState<'signIn' | 'create'>(previous ? 'signIn' : 'create')
  // Starts by assuming there is a server: whoever is online does not see the screen change.
  const [server, setServer] = useState(true)
  const lookForServer = useCallback(() => void hasServer().then(setServer), [])
  useEffect(lookForServer, [lookForServer])
  const marks = useMemo(() => chordMarks('Em'), [])
  const x = t.home.entry
  return (
    <div className="intro">
      <div className="intro-guitar"><Guitar3D marks={marks} spot="cover" guides={false} label={x.guitar} /></div>
      <div className="intro-text">
        <h1>{x.title}</h1>
        <p>{x.text}</p>
        <section className="door" aria-label={x.account}>
          {server ? (
            <>
              <div className="segmented" role="radiogroup" aria-label={x.what}>
                <button role="radio" aria-checked={mode === 'create'} onClick={() => setMode('create')}>{t.home.account.create}</button>
                <button role="radio" aria-checked={mode === 'signIn'} onClick={() => setMode('signIn')}>{t.home.account.haveOne}</button>
              </div>
              <AccountForm key={mode} mode={mode} initialName={mode === 'signIn' ? previous ?? '' : ''} />
            </>
          ) : (
            <p role="status">{x.offline} <button className="link" onClick={lookForServer}>{t.common.tryAgain}</button></p>
          )}
          <div className="door-guest">
            <button className="btn btn-line" onClick={continueAsGuest}>{x.guest}</button>
            <small className="muted">{hasPracticed ? x.guestKeeps : x.guestNew}</small>
          </div>
        </section>
      </div>
      {/* Top corner of the last column, over the guitar: the form already fills the height of the screen. */}
      <div className="row" style={{ gridArea: '1 / -2', placeSelf: 'start end', zIndex: 1 }}><LanguagePicker /></div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { apagarConta, contaAnterior, criarConta, donoDiferente, entrar, ErroDaApi, sair, sincronizar, temServidor, useConta } from '../conta/conta'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

const ESTADO = { fora: '', sincronizando: 'Sincronizando…', ok: 'Tudo guardado no servidor.', esperando: 'Sem conexão. Tento de novo sozinho.', cheio: 'O servidor não tem mais espaço para o seu treino. Ele continua guardado aqui: baixe um backup.' }

/** Conta opcional: guarda o treino no servidor e leva para outros aparelhos. */
export function ContaPainel() {
  const { nome, estado, faltam } = useConta()
  const [ha, setHa] = useState(!!nome)
  const [aviso, setAviso] = useState('')
  const [modo, setModo] = useState<'criar' | 'entrar' | 'apagar' | null>(null)
  useEffect(() => {
    if (!nome) void temServidor().then(setHa)
  }, [nome])
  if (!ha && !nome) return null
  const antes = contaAnterior()
  return (
    <section className="account">
      <Icon name="ingresso" size={96} />
      <div>
        {nome ? (
          <>
            <h2>Conta de {nome}</h2>
            <p role="status">{ESTADO[estado]}{faltam > 0 && ` Faltam ${faltam.toLocaleString('pt-BR')} registros.`}</p>
            <div className="row">
              <button className="btn btn-line" onClick={() => void sincronizar()}>Sincronizar agora</button>
              <a className="btn btn-line" href="./api/exportar" download>Baixar do servidor</a>
              <button className="link" onClick={() => { setAviso(''); sair().catch((e: Error) => setAviso(e.message)) }}>Sair</button>
              <button className="link danger" onClick={() => setModo('apagar')}>Apagar a conta</button>
            </div>
            {aviso && <p className="error" role="alert">{aviso}</p>}
          </>
        ) : (
          <>
            <h2>{antes ? `Entre de novo, ${antes}` : 'Não perca seu treino'}</h2>
            <p>{antes ? 'Você está fora da conta neste endereço. Entre para continuar sincronizando de onde parou.' : <>Com uma conta, o progresso e cada nota tocada ficam guardados no servidor e aparecem em qualquer aparelho. Sem conta, tudo continua só aqui.</>}</p>
            <div className="row">
              <button className="btn" onClick={() => setModo('criar')}>Criar conta</button>
              <button className="btn btn-line" onClick={() => setModo('entrar')}>Já tenho conta</button>
            </div>
          </>
        )}
      </div>
      {modo && <Formulario modo={modo} onClose={() => setModo(null)} />}
    </section>
  )
}

const TITULO = { criar: 'Criar conta', entrar: 'Entrar', apagar: 'Apagar a conta?' }
function Formulario({ modo, onClose }: { modo: 'criar' | 'entrar' | 'apagar'; onClose: () => void }) {
  const [nome, setNome] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const outro = modo !== 'apagar' && nome.trim().length > 2 ? donoDiferente(nome) : null
  const enviar = async () => {
    setErro('')
    setIndo(true)
    try {
      await (modo === 'criar' ? criarConta({ nome, senha }) : modo === 'entrar' ? entrar({ nome, senha }) : apagarConta(senha))
      onClose()
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : 'Algo falhou aqui no app. Recarregue a página e tente de novo.')
      setIndo(false)
    }
  }
  return (
    <Sheet onClose={onClose} label={TITULO[modo]}>
      <form className="account-form" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
        <h2>{TITULO[modo]}</h2>
        {modo === 'apagar' && <p>Sua conta e seu treino saem do servidor na hora, sem volta. As cópias de segurança são apagadas em até 30 dias. O treino deste navegador continua aqui.</p>}
        {modo === 'criar' && <p>Só um nome e uma senha. Não há e-mail para recuperar, então guarde a senha.</p>}
        {modo !== 'apagar' && <label>Nome<input autoComplete="username" autoCapitalize="off" spellCheck={false} required minLength={3} maxLength={32} value={nome} onChange={(e) => setNome(e.target.value)} /></label>}
        <label>Senha<input type="password" autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} /></label>
        {outro && <p className="tip">{modo === 'criar' ? `O treino que está neste navegador, de ${outro}, vai junto para a conta nova.` : `Este navegador guarda o treino de ${outro}. Entrar com outro nome troca pelo desta conta. O de ${outro} continua no servidor até onde já foi enviado.`}</p>}
        {erro && <p className="error" role="alert">{erro}</p>}
        <button className="btn" disabled={indo}>{indo ? 'Um instante…' : modo === 'apagar' ? 'Apagar a conta' : TITULO[modo]}</button>
      </form>
    </Sheet>
  )
}

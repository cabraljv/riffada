import { useEffect, useState } from 'react'
import { contaAnterior, sair, sincronizar, temServidor, useConta } from '../conta/conta'
import { FormularioConta, type Pedido } from './FormularioConta'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

const ESTADO = { fora: '', sincronizando: 'Sincronizando…', ok: 'Tudo guardado no servidor.', esperando: 'Sem conexão. Tento de novo sozinho.', cheio: 'O servidor não tem mais espaço para o seu treino. Ele continua guardado aqui: baixe um backup.' }

/** Conta opcional: guarda o treino no servidor e leva para outros aparelhos. */
export function ContaPainel() {
  const { nome, estado, faltam } = useConta()
  const [ha, setHa] = useState(!!nome)
  const [aviso, setAviso] = useState('')
  const [modo, setModo] = useState<Pedido | null>(null)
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
      {modo && <Janela modo={modo} onClose={() => setModo(null)} />}
    </section>
  )
}

const TITULO = { criar: 'Criar conta', entrar: 'Entrar', apagar: 'Apagar a conta?' }
function Janela({ modo, onClose }: { modo: Pedido; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={TITULO[modo]}>
      <h2 className="account-title">{TITULO[modo]}</h2>
      <FormularioConta modo={modo} nomeInicial={modo === 'entrar' ? contaAnterior() ?? '' : ''} onPronto={onClose} />
    </Sheet>
  )
}

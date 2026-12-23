import type { Habilidade, Registro } from './log/eventos'
import { CONTA, SALVO } from './state/chaves'

const ANTIGO = 'https://guitar.cabraljv.dev'
const NOVO = 'https://riffada.cabraljv.dev'
/** O que public/levar.js manda. */
type Bagagem = { save: string | null; conta: string | null; eventos: [number, Registro][]; habilidades: Habilidade[] }

const pedir = () =>
  new Promise<Bagagem | null>((pronto) => {
    const quadro = Object.assign(document.createElement('iframe'), { src: `${ANTIGO}/levar.html`, hidden: true })
    const fim = (b: Bagagem | null) => {
      clearTimeout(limite)
      removeEventListener('message', chegou)
      quadro.remove()
      pronto(b)
    }
    const chegou = (e: MessageEvent<Bagagem>) => e.origin === ANTIGO && e.source === quadro.contentWindow && fim(e.data)
    // Sem resposta, o app abre normalmente: ninguém fica preso numa tela em branco.
    const limite = setTimeout(() => fim(null), 5000)
    addEventListener('message', chegou)
    document.body.append(quadro)
  })

/**
 * O navegador guarda o treino por endereço. Na primeira visita ao endereço novo, busca o que ficou no antigo.
 * Precisa rodar antes de carregar o app, que lê o progresso assim que é importado.
 */
export async function trazerDoEnderecoAntigo() {
  if (location.origin !== NOVO || localStorage.getItem(SALVO)) return
  const b = await pedir()
  if (!b?.save) return
  const { log } = await import('./log/log')
  await log.receber(b.eventos, b.habilidades)
  if (b.conta) localStorage.setItem(CONTA, b.conta)
  localStorage.setItem(SALVO, b.save)
}

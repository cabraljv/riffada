import { completar, juntar } from './conta/juntar'
import type { Habilidade, Registro } from './log/eventos'
import { CONTA, MUDOU, SALVO } from './state/chaves'
import { EMPTY } from './state/progress'
import type { Save } from './tipos/salvo'

const ANTIGO = 'https://guitar.cabraljv.dev'
const NOVO = 'https://riffada.cabraljv.dev'
/** O que public/levar.js manda. `completo` é falso quando o registro de notas não pôde ser lido inteiro. */
type Bagagem = { tipo: 'bagagem'; completo: boolean; save: string | null; conta: string | null; eventos: [number, Registro][]; habilidades: Habilidade[] }

const pedir = () =>
  new Promise<Bagagem | null>((pronto) => {
    const quadro = Object.assign(document.createElement('iframe'), { src: `${ANTIGO}/levar.html`, hidden: true })
    const fim = (b: Bagagem | null) => {
      clearTimeout(limite)
      removeEventListener('message', chegou)
      quadro.remove()
      pronto(b)
    }
    const chegou = (e: MessageEvent<Bagagem | { tipo: 'oi' }>) => {
      if (e.origin !== ANTIGO || e.source !== quadro.contentWindow) return
      if (e.data.tipo === 'bagagem') return fim(e.data)
      // Respondeu: ler um histórico grande num celular pode demorar, então espera mais.
      clearTimeout(limite)
      limite = window.setTimeout(() => fim(null), 60_000)
    }
    let limite = window.setTimeout(() => fim(null), 8000)
    addEventListener('message', chegou)
    document.body.append(quadro)
  })

/** O endereço antigo não respondeu. Devolve true para tentar de novo e false para abrir sem ele. */
const perguntar = () =>
  new Promise<boolean>((escolheu) => {
    const caixa = Object.assign(document.createElement('main'), { className: 'bare' })
    caixa.innerHTML = '<div class="lesson-single" role="alert"><h1>Falta buscar seu treino</h1><p>O app mudou de endereço e o antigo não respondeu. Se você já treinava por lá, tente de novo.</p><div class="row"><button class="btn">Tentar de novo</button><button class="btn btn-line">Abrir assim mesmo</button></div></div>'
    caixa.querySelectorAll('button').forEach((b, i) => {
      b.onclick = () => {
        caixa.remove()
        escolheu(i === 0)
      }
    })
    document.body.append(caixa)
  })

type Guardado = { state: Partial<Save>; version: number }
const ler = (texto: string | null) => (texto ? (JSON.parse(texto) as Guardado) : null)

async function guardar(b: Bagagem) {
  const { log } = await import('./log/log')
  // Lido só agora: outra aba pode ter começado a treinar enquanto o antigo respondia.
  const daqui = ler(localStorage.getItem(SALVO))
  const inteiro = (await log.receber(b.eventos, b.habilidades, !daqui)) && b.completo
  if (b.conta && !localStorage.getItem(CONTA)) {
    const v = JSON.parse(b.conta) as Record<string, unknown>
    // Sem as mesmas posições, reenvia tudo: o servidor ignora o que já tem.
    if (!inteiro || daqui) v.enviado = 0
    if (daqui) Object.assign(v, { versao: 0, base: null, pendente: null })
    localStorage.setItem(CONTA, JSON.stringify(v))
  }
  const antigo = ler(b.save)
  if (!antigo) return
  const novo: Guardado = daqui ? { ...daqui, state: juntar(null, { ...EMPTY, ...daqui.state }, completar(antigo.state)) } : antigo
  localStorage.setItem(SALVO, JSON.stringify(novo))
}

/**
 * O navegador guarda o treino por endereço. Busca o que ficou no antigo e só para de tentar depois que ele responder,
 * nem que seja "não tenho nada". Precisa rodar antes de carregar o app, que lê o progresso assim que é importado.
 */
export async function trazerDoEnderecoAntigo() {
  if (location.origin !== NOVO || localStorage.getItem(MUDOU)) return
  for (;;) {
    const b = await pedir()
    if (b) {
      await guardar(b)
      return localStorage.setItem(MUDOU, new Date().toISOString())
    }
    if (!(await perguntar())) return
  }
}

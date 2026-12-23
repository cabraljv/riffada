import { musicaDoArquivo } from './arquivo'
import { TAXA } from './sinal'

type Resposta = { ok: boolean; pontos: number; ligacao: { cobre: number; tom: number }; erro?: string }
const botao = document.getElementById('vai') as HTMLButtonElement
const conta = document.getElementById('conta')!

botao.onclick = async () => {
  botao.disabled = true
  const lista = (await (await fetch('/gravacoes/_lista')).json()) as string[]
  const corpo = document.getElementById('t')!
  corpo.replaceChildren()
  const linhas = lista.map((f) => { const l = corpo.appendChild(document.createElement('tr')); for (const t of [f, musicaDoArquivo(f)?.titulo ?? '', '', '', '', '']) l.appendChild(document.createElement('td')).textContent = t; return [...l.children] as HTMLElement[] })
  let prox = 0, feitas = 0, ligadas = 0
  const mesa = async () => {
    const w = new Worker(new URL('./trabalho.ts', import.meta.url), { type: 'module' })
    while (prox < lista.length) {
      const i = prox++
      const c = linhas[i]
      const m = musicaDoArquivo(lista[i])
      const diz = (t: string, sim: boolean) => { c[2].textContent = t; c[2].className = sim ? 'sim' : 'nao' }
      try {
        if (!m) { diz('Não reconheci pelo nome', false); continue }
        const b = await new OfflineAudioContext(1, 1, TAXA).decodeAudioData(await (await fetch(`/gravacoes/_origem/${i}`)).arrayBuffer())
        const mono = new Float32Array(b.length)
        for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let j = 0; j < d.length; j++) mono[j] += d[j] / b.numberOfChannels }
        const r = await new Promise<Resposta>((ok) => { w.onmessage = (e) => ok(e.data); w.postMessage({ id: m.id, mono }, [mono.buffer]) })
        if (r.erro) throw new Error(r.erro)
        c[3].textContent = `${Math.round(r.ligacao.cobre * 100)}%`
        c[4].textContent = r.pontos.toFixed(2)
        c[5].textContent = String(r.ligacao.tom)
        const s = await fetch(`/gravacoes/_liga/${m.id}`, r.ok ? { method: 'PUT', body: JSON.stringify({ ...r.ligacao, origem: lista[i] }) } : { method: 'DELETE' })
        if (!s.ok) throw new Error(`não gravou (${s.status})`)
        if (r.ok) ligadas++
        diz(r.ok ? 'Ligada' : 'O som não bate com a cifra', r.ok)
      } catch (e) {
        diz(String(e), false)
      } finally {
        conta.textContent = `${++feitas} de ${lista.length}, ${ligadas} ligadas`
      }
    }
    w.terminate()
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(5, navigator.hardwareConcurrency >> 1)) }, mesa))
  conta.textContent += '. Pronto.'
  botao.disabled = false
}

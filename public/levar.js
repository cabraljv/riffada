// Aberto por dentro de https://riffada.cabraljv.dev para entregar o treino que ficou no endereço antigo (src/mudanca.ts).
// Só esse endereço recebe a mensagem, e o nginx só deixa ele abrir esta página. Nada é apagado aqui.
const NOVO = 'https://riffada.cabraljv.dev'
const nome = 'guitar-pratice-tracker'

/** Chaves e valores das duas lojas. null se o banco existe mas não pôde ser lido. */
const ler = () =>
  new Promise((pronto) => {
    let vazio = false
    const pedido = indexedDB.open(`${nome}-dados`)
    pedido.onupgradeneeded = () => {
      // Nunca houve banco aqui, e abrir não pode criar um.
      vazio = true
      pedido.transaction.abort()
    }
    pedido.onerror = pedido.onblocked = () => pronto(vazio ? { chaves: [], eventos: [], habilidades: [] } : null)
    pedido.onsuccess = () => {
      const t = pedido.result.transaction(['eventos', 'habilidades'])
      const [chaves, eventos, habilidades] = [t.objectStore('eventos').getAllKeys(), t.objectStore('eventos').getAll(), t.objectStore('habilidades').getAll()]
      t.oncomplete = () => pronto({ chaves: chaves.result, eventos: eventos.result, habilidades: habilidades.result })
      t.onerror = t.onabort = () => pronto(null)
    }
  })

if (parent !== window) {
  parent.postMessage({ tipo: 'oi' }, NOVO)
  ler().catch(() => null).then((r) => {
    const { chaves, eventos, habilidades } = r ?? { chaves: [], eventos: [], habilidades: [] }
    parent.postMessage(
      { tipo: 'bagagem', completo: !!r, save: localStorage.getItem(nome), conta: localStorage.getItem(`${nome}-conta`), eventos: eventos.map((e, i) => [chaves[i], e]), habilidades },
      NOVO,
    )
  })
}

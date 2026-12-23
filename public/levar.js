// Aberto por dentro de https://riffada.cabraljv.dev para entregar o treino que ficou no endereço antigo (src/mudanca.ts).
// Só esse endereço recebe a mensagem, e o nginx só deixa ele abrir esta página.
const NOVO = 'https://riffada.cabraljv.dev'
const nome = 'guitar-pratice-tracker'

const ler = (loja) =>
  new Promise((pronto) => {
    const pedido = indexedDB.open(`${nome}-dados`)
    // Sem banco aqui não há o que levar, e abrir não pode criar um vazio.
    pedido.onupgradeneeded = () => pedido.transaction.abort()
    pedido.onerror = () => pronto([[], []])
    pedido.onsuccess = () => {
      const s = pedido.result.transaction(loja).objectStore(loja)
      const [chaves, valores] = [s.getAllKeys(), s.getAll()]
      s.transaction.oncomplete = () => pronto([chaves.result, valores.result])
      s.transaction.onerror = () => pronto([[], []])
    }
  })

if (parent !== window) {
  Promise.all([ler('eventos'), ler('habilidades')]).then(([[chaves, eventos], [, habilidades]]) =>
    parent.postMessage(
      { save: localStorage.getItem(nome), conta: localStorage.getItem(`${nome}-conta`), eventos: eventos.map((e, i) => [chaves[i], e]), habilidades },
      NOVO,
    ),
  )
}

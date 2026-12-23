import type { Texts } from '..'

export const errors: Texts['errors'] = {
  disconnected: 'A entrada de áudio foi desconectada. Ligue o cabo e tente de novo.',
  blocked: 'O navegador bloqueou a entrada de áudio. Libere o acesso no cadeado ao lado do endereço e tente de novo.',
  noInput: 'Não achei nenhuma entrada de áudio. Conecte o microfone ou a pedaleira e tente de novo.',
  unplugged: (name) => `${name} não está conectado. Ligue o cabo ou escolha outra entrada.`,
  insecure: 'A entrada de áudio só funciona em endereço seguro (https ou localhost).',
  failed: 'A entrada de áudio não abriu. Feche outros programas que estejam usando ela e tente de novo.',
  recording: 'Não consegui abrir a gravação. Desligue o botão Gravação para tocar com a banda do app.',
  api: {
    offline: 'Sem conexão com o servidor. Seu treino continua guardado aqui.',
    internal: 'O servidor falhou. Tente de novo daqui a pouco.',
    name: 'O nome precisa ter de 3 a 32 letras ou números, sem espaço nem acento.',
    password: 'A senha precisa ter pelo menos 8 caracteres.',
    name_taken: 'Esse nome já tem dono. Se for você, use Entrar.',
    full_house: 'O servidor não aceita contas novas agora.',
    credentials: 'Nome ou senha não conferem.',
    login: 'Entre na sua conta.',
    slow_down: 'Muitas tentativas seguidas. Espere alguns minutos.',
    busy: 'O servidor está ocupado. Tente de novo daqui a pouco.',
    too_big: 'É dado demais de uma vez.',
    format: 'O servidor não entendeu o pedido.',
    outdated: 'O app foi atualizado. Recarregue a página para continuar sincronizando.',
    full: 'Sua conta chegou ao limite de espaço do servidor.',
  },
  unexpected: 'Algo falhou aqui no app. Recarregue a página e tente de novo.',
  crash: { title: 'A corda arrebentou', text: 'Algo falhou nesta tela. Seu treino está guardado.', back: 'Voltar para a turnê' },
  oldAddress: {
    title: 'Falta buscar seu treino', text: 'O app mudou de endereço e o antigo não respondeu. Se você já treinava por lá, tente de novo.',
    retry: 'Tentar de novo', skip: 'Abrir assim mesmo',
  },
}

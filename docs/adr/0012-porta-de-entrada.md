# 12. O app abre numa porta, e convidado sempre passa

Situação: aceita
Data: 2026-12-23

## Contexto

A conta existia, mas escondida no Colete: quase ninguém descobriria que o treino podia sair do navegador. O app precisa de login e cadastro à vista, sem perder a decisão 1 (funcionar sem servidor).

## Decisão

Antes de tudo vem uma tela com três caminhos: criar conta, entrar e continuar como convidado. A conta pede só usuário e senha. Quem já treinava aqui sem conta vê a tela uma vez, com o treino intacto.

- Convidado é uma escolha deste navegador (`riffada-convidado`), fora do `Save`: não sobe para a conta.
- `usePorta` diz se a pessoa passou, separado de estar logada. Sessão vencida no meio de uma música não tira ninguém da tela: a porta só volta na próxima abertura.
- Sair da conta fecha a porta na hora. Apagar a conta não fecha: o treino continua aqui e a pessoa vira convidada.
- Sem servidor, a tela diz isso e deixa o convidado passar.

## Consequências

- O treino do convidado vai junto quando ele cria conta ou entra numa.
- Sem e-mail não há como recuperar a senha. Quem esquece perde o acesso à conta; o que está no navegador continua lá.
- Teste de tela que abre o `App` inteiro precisa passar pela porta (`usePorta.setState({ passou: true })`).

# Glossário

O código fala português, e algumas palavras têm um sentido só daqui.

## Música

| Termo | Significa |
| --- | --- |
| **Chart** | Uma música ou riff pronto para tocar: eventos, compasso, andamento, bateria e timbre (`music/chart.ts`). |
| **Evento** (de chart) | Uma nota ou batida esperada. Não confundir com o evento do registro. |
| **Tempo**, `beat` | Posição na música, em batidas do compasso. Segundos aparecem como `at` ou `s`. |
| **Corda** | No código, índice de 0 (Mi grave) a 5 (Mi agudo). Para a pessoa, da 6ª à 1ª. |
| **Casa**, `fret` | 0 é corda solta. Em um acorde, menor que 0 é corda que não se toca. |
| **Afinação** | As seis notas das cordas soltas, em MIDI. `soa` é quanto cada corda foge da padrão. |
| **Versão** | `facil`, `power` ou `original`: o arranjo de uma cifra importada. |

> **Cuidado com as cordas no registro.** Em `nota`, `alvo.notas[].corda` é o índice de 0 a 5. Em `acorde` e `braco`, e em `Deslize`, `corda` é o número de 1 a 6. É assim no que já está gravado, então não dá para uniformizar sem aumentar `VERSAO`.

## Tocar e avaliar

| Termo | Significa |
| --- | --- |
| **Avaliar**, `Mode` | Como a pessoa é avaliada: `livre` (não é), `toque` (batendo no ritmo) ou `mic` (o app ouve). |
| **Juiz**, `Judge` | Quem compara o que soou com o chart. |
| **Outcome** | Resposta de uma nota: `otimo`, `bom` ou `erro`, com o motivo. |
| **Deslize** | Uma corda falhou numa batida que, no geral, estava certa. |
| **Esbarrão** | Som cedo demais que não era a nota: costuma ser o dedo saindo da corda. |
| **Lag** | Atraso do aparelho, aprendido enquanto a pessoa toca. |
| **Exata** | A altura foi medida com clareza, então a oitava é de confiança. Sem isso, só vale o nome da nota. |
| **Calado** | Até quando ignorar a entrada, porque o próprio app está soando. |
| **Cabo** | A guitarra chega por cabo ou USB: o app pode tocar sem se ouvir. |
| **Retorno** | O som da guitarra de volta no fone. |
| **Pedal**, `Pedais` | Um efeito do retorno e quanto dele, de 0 a 1 (`audio/pedais.ts`). Não muda o que o app ouve para avaliar. |
| **Pedaleira** | Em `data/pedaleiras.ts`, um amplificador e pedais já regulados. Nos textos sobre a entrada, é o aparelho da pessoa. |
| **Sessão**, `Sessao` | Quem conduz uma volta, do começar ao resultado (`tocar/sessao.ts`). No registro, `sessao` é outra coisa: um período de uso do app. |
| **Painel** | O que a sessão conta para a tela: se está tocando, a contagem, o placar, o resultado. |
| **Guia** | A guitarra que o app toca junto. |
| **Pista** | Onde as notas vêm. `sentido` é vertical ou horizontal (a deitada), e `acorde` diz se ele mostra as casas ou o nome. É escolha deste aparelho. |
| **Cheias** | Notas em cheio (`otimo`) seguidas. Uma quase no tempo já zera, ao contrário de `combo`. Com 10, a pista pega fogo. |

## Progresso

| Termo | Significa |
| --- | --- |
| **Turnê, palco** | O roadmap de lições e cada grupo dele. |
| **Colete, patch** | A tela de conquistas e o emblema de cada lição. |
| **Palhetas** | Nota de 1 a 3 de uma lição ou música. |
| **Fãs** | Os pontos. Sobem de nível e liberam guitarras. |
| **Setlist** | O treino sugerido para o dia. O plano fica fixo até virar o dia. |
| **Tentativa** | Uma volta de um exercício, no histórico. No registro, cada vez que se aperta Tocar; o `tid` liga as notas a ela. |
| **Ritmos** | Tempo médio para responder cada carta. Não tem a ver com batida. |
| **Habilidade** | Contagem de acertos de uma coisa só: `acorde:F`, `troca:C>F`, `casa:5/2`. |
| **Registro**, `log` | Banco com tudo que foi tocado. |
| **Vínculo** | Qual conta está ligada a este navegador e até onde sincronizou. |

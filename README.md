# Guitar Pratice Tracker

App de navegador para aprender guitarra com cara de rock e metal. O roadmap é uma turnê, da garagem ao festival, e cada lição aprendida vira um patch no seu colete.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # teoria, conteúdo, áudio e progresso
npm run build    # gera dist/, que roda em qualquer servidor estático
```

O microfone só funciona em `https` ou `localhost`, por regra dos navegadores.

## O que tem

- **Turnê**: 35 lições em 6 palcos. Na primeira visita você marca o que já sabe, e dá para mudar depois em cada lição.
- **Guitarra 3D** (three.js): mostra onde vai cada dedo, toca quando você passa a mão nas cordas, tem visão de quem toca e modo canhoto.
- **Treino**: setlist do dia, afinador, metrônomo, troca de acordes com recorde e aviso de acordes "enferrujando".
- **Músicas**: 13 prontas. Para uma música nova, cole a cifra ou a tablatura: o app acha o tom mais fácil para os acordes que você já sabe, com ou sem capotraste, ou passa tudo para power chords.
- **Avaliação**: pelo microfone, batendo no ritmo ou por nota própria.
- **Progresso**: fãs, níveis, dias seguidos, troféus e guitarras novas. Fica guardado só no navegador; baixe um backup na página Colete.

## Onde mexer

| Quero | Arquivo |
| --- | --- |
| Criar ou editar lições | `src/data/curriculum.ts` |
| Adicionar músicas prontas | `src/data/songs.ts` |
| Mudar guitarras, níveis e troféus | `src/data/rewards.ts` |
| Acordes e posições | `src/music/chords.ts` |
| Modelo 3D da guitarra | `src/three/guitar-model.ts` |
| Ícones 3D animados | `src/three/icons.ts` |
| Som, bateria e amplificador | `src/audio/engine.ts` |

Riffs usam um texto curto, `corda:casa*tempos`. Por exemplo, `6:0. 6:3*1 5:2+4:2*2` é Mi grave abafado, casa 3 por um tempo e duas notas juntas por dois tempos. Os testes conferem se todo acorde soa como o nome dele e se nenhuma lição usa acorde que ainda não foi ensinado.

Com `npm run dev` ligado, `/dev/icones.html?loop` mostra todos os ícones e `/dev/guitarra.html?a=F&f=mao` mostra um acorde no 3D.

As músicas de bandas trazem só a sequência de acordes simplificada, sem letra nem solo. As melodias são de domínio público ou originais.

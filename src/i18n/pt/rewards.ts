import type { Texts } from '..'

export const rewards: Texts['rewards'] = {
  ranks: ['Roadie', 'Banda de garagem', 'Atração do boteco', 'Banda de abertura', 'Nome no cartaz', 'Atração principal', 'Disco de ouro', 'Lenda do metal'],
  guitars: { sangria: 'Sangria', midnight: 'Meia-noite', thunder: 'Trovoada', venom: 'Peçonha', amethyst: 'Ametista', doubloon: 'Dobrão' },
  trophies: {
    first: { name: 'Plugou', how: 'Conclua a primeira lição' },
    streak3: { name: 'Três noites seguidas', how: 'Treine 3 dias seguidos' },
    streak7: { name: 'Semana de turnê', how: 'Treine 7 dias seguidos' },
    streak30: { name: 'Imortal', how: 'Treine 30 dias seguidos' },
    five: { name: 'Mão cheia', how: 'Aprenda 5 acordes' },
    ten: { name: 'Dicionário ambulante', how: 'Aprenda 10 acordes' },
    change30: { name: 'Dedos soltos', how: 'Faça 30 trocas em um minuto' },
    change60: { name: 'Dedos possuídos', how: 'Faça 60 trocas em um minuto' },
    flawless: { name: 'Três palhetas', how: 'Termine uma lição com nota máxima' },
    theory5: { name: 'Sabe o porquê', how: 'Conclua 5 lições de teoria' },
    theory: { name: 'Doutor do barulho', how: 'Conclua toda a teoria' },
    imported: { name: 'Pirata de fita', how: 'Adicione uma música sua' },
    hours: { name: 'Dez horas de estrada', how: 'Some 10 horas de treino' },
    vest: { name: 'Colete completo', how: 'Costure todos os patches' },
  },
  notices: {
    trophy: 'Troféu novo no colete.',
    level: 'Você subiu de nível.',
    guitar: 'Guitarra nova liberada no colete.',
    goal: 'Meta do dia batida',
    noSpace: { title: 'O navegador está sem espaço', text: 'O treino de agora não está sendo guardado aqui. Baixe um backup no Colete e apague músicas que não usa.' },
  },
}

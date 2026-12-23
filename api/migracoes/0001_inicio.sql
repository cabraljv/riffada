-- Dados de treino do Guitar Pratice Tracker.
--
-- Duas naturezas de dado:
--   * registro de treino (eventos, tentativas, notas): só cresce, nunca é reescrito, e é a base da análise;
--   * progresso: o estado atual do app (lições, recordes, músicas), um documento por conta.
--
-- O id de cada evento nasce no navegador. Reenviar o mesmo lote não duplica nada: a chave é (conta_id, id).

CREATE TABLE contas (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome        text        NOT NULL UNIQUE,
    senha_hash  text        NOT NULL,
    criada_em   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT contas_nome_formato CHECK (nome ~ '^[a-z0-9][a-z0-9._-]{2,31}$')
);

-- Um login por aparelho. Guarda só o hash do token: quem ler o banco não consegue entrar.
CREATE TABLE logins (
    token_hash  bytea       PRIMARY KEY,
    conta_id    uuid        NOT NULL REFERENCES contas ON DELETE CASCADE,
    aparelho    text        NOT NULL DEFAULT '',
    criado_em   timestamptz NOT NULL DEFAULT now(),
    visto_em    timestamptz NOT NULL DEFAULT now(),
    expira_em   timestamptz NOT NULL
);
CREATE INDEX logins_conta ON logins (conta_id);
CREATE INDEX logins_expira ON logins (expira_em);

-- O documento inteiro do app. `versao` sobe a cada gravação: quem grava informa a versão que leu, e uma
-- gravação em cima de versão velha é recusada para o app juntar as duas.
CREATE TABLE progresso (
    conta_id      uuid        PRIMARY KEY REFERENCES contas ON DELETE CASCADE,
    versao        bigint      NOT NULL DEFAULT 1,
    dados         jsonb       NOT NULL,
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

-- Tudo que não é nota: sessões, telas, lições, teoria, trocas, autoavaliação, músicas, ferramentas.
-- Os campos próprios de cada tipo ficam em `dados`, com o formato indicado por `versao`.
CREATE TABLE eventos (
    conta_id     uuid        NOT NULL REFERENCES contas ON DELETE CASCADE,
    id           text        NOT NULL,
    tipo         text        NOT NULL,
    versao       smallint    NOT NULL,
    t            timestamptz NOT NULL,
    recebido_em  timestamptz NOT NULL DEFAULT now(),
    sessao       text        NOT NULL,
    rota         text        NOT NULL,
    contexto     jsonb       NOT NULL DEFAULT '{}',
    dados        jsonb       NOT NULL,
    PRIMARY KEY (conta_id, id)
);
CREATE INDEX eventos_conta_tipo_t ON eventos (conta_id, tipo, t);

-- Cada vez que alguém aperta Tocar. Nasce do evento "tentativa" e é completada pelo "fim".
CREATE TABLE tentativas (
    conta_id     uuid        NOT NULL REFERENCES contas ON DELETE CASCADE,
    tid          text        NOT NULL,
    t            timestamptz NOT NULL,
    sessao       text        NOT NULL,
    rota         text        NOT NULL,
    contexto     jsonb       NOT NULL DEFAULT '{}',
    estilo       text        NOT NULL,
    modo         text        NOT NULL,
    bpm          real        NOT NULL,
    velocidade   real        NOT NULL,
    compassos    integer     NOT NULL,
    trecho_de    integer,
    trecho_ate   integer,
    cabo         boolean     NOT NULL DEFAULT false,
    entrada      text        NOT NULL DEFAULT '',
    latencia_ms  integer     NOT NULL DEFAULT 0,
    -- Preenchidos no fim; nulos enquanto não chegou
    completa     boolean,
    nota         real,
    otimo        integer,
    bom          integer,
    erro         integer,
    sequencia    integer,
    duracao_ms   integer,
    PRIMARY KEY (conta_id, tid)
);
CREATE INDEX tentativas_conta_rota_t ON tentativas (conta_id, rota, t);
CREATE INDEX tentativas_conta_t ON tentativas (conta_id, t);

-- Uma linha por nota ou acorde esperado. É o grosso do volume, por isso em colunas e não em jsonb.
CREATE TABLE notas (
    conta_id   uuid        NOT NULL REFERENCES contas ON DELETE CASCADE,
    id         text        NOT NULL,
    tid        text        NOT NULL,
    i          integer     NOT NULL,
    t          timestamptz NOT NULL,
    compasso   integer     NOT NULL,
    tempo      real        NOT NULL,
    -- O que era para tocar. cordas vai de 1 (Mi agudo) a 6 (Mi grave), na mesma ordem de casas e dedos
    acorde     text,
    anterior   text,
    cordas     smallint[]  NOT NULL,
    casas      smallint[]  NOT NULL,
    dedos      smallint[]  NOT NULL,
    tecnica    text,
    palhetada  text,
    -- O que aconteceu
    veredito   text        NOT NULL,
    motivo     text,
    soou       text,
    desvio_ms  integer,
    bpm        real        NOT NULL,
    modo       text        NOT NULL,
    ouvindo    boolean     NOT NULL,
    versao     smallint    NOT NULL,
    PRIMARY KEY (conta_id, id)
);
CREATE INDEX notas_conta_tid ON notas (conta_id, tid, i);
CREATE INDEX notas_conta_t ON notas (conta_id, t);
CREATE INDEX notas_conta_acorde_t ON notas (conta_id, acorde, t) WHERE acorde IS NOT NULL;

-- Cada nota conferida exercita algumas habilidades. Mesma regra do app (src/log/eventos.ts, golpes):
-- batida na tela só prova ritmo, e silêncio desde o começo é cabo solto, não erro.
CREATE VIEW golpes AS
SELECT n.conta_id, h.habilidade, n.t, n.veredito <> 'erro' AS ok, n.veredito = 'bom' AS quase, n.motivo, n.soou, n.desvio_ms, n.bpm
FROM notas n
CROSS JOIN LATERAL (
    VALUES
        (CASE n.modo WHEN 'mic' THEN 'ritmo:guitarra' ELSE 'ritmo:toque' END),
        (CASE WHEN n.modo = 'mic' AND n.acorde IS NOT NULL THEN 'acorde:' || n.acorde END),
        (CASE WHEN n.modo = 'mic' AND n.acorde IS NOT NULL AND n.anterior IS NOT NULL AND n.anterior <> n.acorde THEN 'troca:' || n.anterior || '>' || n.acorde END),
        (CASE WHEN n.modo = 'mic' AND n.acorde IS NULL AND cardinality(n.cordas) = 1 THEN 'casa:' || n.cordas[1] || '/' || n.casas[1] END),
        (CASE WHEN n.modo = 'mic' AND n.tecnica IS NOT NULL THEN 'tecnica:' || n.tecnica END)
) AS h (habilidade)
WHERE n.ouvindo AND h.habilidade IS NOT NULL
UNION ALL
SELECT conta_id, 'teoria:' || (dados ->> 'habilidade'), t, (dados ->> 'certa')::boolean, false, NULL, NULL, NULL, NULL
FROM eventos WHERE tipo = 'teoria'
UNION ALL
SELECT conta_id, 'acorde:' || (dados ->> 'acorde'), t, (dados ->> 'ok')::boolean, false, NULL, dados ->> 'soou', NULL, NULL
FROM eventos WHERE tipo = 'acorde' AND dados ->> 'como' = 'ouvido';

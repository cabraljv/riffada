-- Dados de treino do Guitar Pratice Tracker.
--
-- Duas naturezas de dado:
--   * registro de treino (eventos, tentativas, notas): só cresce, nunca é reescrito, e é a base da análise;
--   * progresso: o estado atual do app (lições, recordes, músicas), um documento por conta.
--
-- Reenviar o mesmo lote não duplica nada: a chave é (conta_id, id do navegador) em eventos, (conta_id, tid) em
-- tentativas e (conta_id, tid, i) em notas.
--
-- Todo `t` é o relógio do aparelho, já corrigido pela API quando está adiantado. `recebido_em` é o do servidor.

CREATE TABLE contas (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome        text        NOT NULL UNIQUE,
    senha_hash  text        NOT NULL,
    criada_em   timestamptz NOT NULL DEFAULT now(),
    -- Quanto já mandou de eventos, em bytes de JSON: a API recusa a partir da cota
    enviado     bigint      NOT NULL DEFAULT 0,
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

-- Tudo que não é nota: sessões, telas, lições, teoria, trocas, autoavaliação, músicas, ferramentas, e o original
-- de cada "tentativa" e "fim". Os campos próprios de cada tipo ficam em `dados`, no formato indicado por `versao`.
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
    -- Liga "tentativa", "fim" e "autoavaliacao" da mesma vez que alguém tocou, em qualquer ordem de chegada
    tid          text        GENERATED ALWAYS AS (left(dados ->> 'tid', 40)) STORED,
    PRIMARY KEY (conta_id, id)
);
CREATE INDEX eventos_conta_tipo_t ON eventos (conta_id, tipo, t);
CREATE INDEX eventos_conta_tid ON eventos (conta_id, tid) WHERE tid IS NOT NULL;

-- Cada vez que alguém aperta Tocar. Nasce do evento "tentativa" e é completada pelo "fim", que pode chegar antes:
-- por isso a API completa a partir de `eventos`, e não do lote que acabou de receber.
CREATE TABLE tentativas (
    conta_id     uuid        NOT NULL REFERENCES contas ON DELETE CASCADE,
    tid          text        NOT NULL,
    t            timestamptz NOT NULL,
    sessao       text        NOT NULL,
    rota         text        NOT NULL,
    contexto     jsonb       NOT NULL DEFAULT '{}',
    estilo       text        NOT NULL,
    modo         text        NOT NULL,
    -- bpm é o da música; `andamento` é o que a pessoa tocou. Em `notas`, bpm já é o tocado.
    bpm          double precision NOT NULL,
    velocidade   double precision NOT NULL,
    andamento    double precision GENERATED ALWAYS AS (bpm * velocidade) STORED,
    compassos    integer     NOT NULL,
    -- Compassos [de, até) quando é só um pedaço da música
    trecho_de    integer,
    trecho_ate   integer,
    cabo         boolean     NOT NULL DEFAULT false,
    entrada      text        NOT NULL DEFAULT '',
    latencia_ms  integer     NOT NULL DEFAULT 0,
    -- Preenchidos no fim; nulos enquanto não chegou
    completa     boolean,
    -- De 0 a 1, só sobre as notas que passaram: para comparar tentativas, filtre por `completa`.
    -- Nula no modo livre e quando nenhum som chegou.
    nota         double precision,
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
-- Cada `i` de uma tentativa é julgado uma vez só, então (conta_id, tid, i) já é a identidade da nota. Exercício que
-- der voltas dentro da mesma tentativa precisa continuar a contagem de `i`, ou as voltas seguintes são descartadas.
-- Sem chave estrangeira para tentativas de propósito: a tentativa pode chegar depois ou nunca.
CREATE TABLE notas (
    conta_id    uuid        NOT NULL REFERENCES contas ON DELETE CASCADE,
    t           timestamptz NOT NULL,
    recebido_em timestamptz NOT NULL DEFAULT now(),
    i           integer     NOT NULL,
    compasso    integer     NOT NULL,
    tempo       real        NOT NULL,
    bpm         real        NOT NULL,
    desvio_ms   integer,
    versao      smallint    NOT NULL,
    ouvindo     boolean     NOT NULL,
    tid         text        NOT NULL,
    -- O que era para tocar. cordas vai de 1 (Mi agudo) a 6 (Mi grave), na mesma ordem de casas e dedos
    acorde      text,
    anterior    text,
    cordas      smallint[]  NOT NULL,
    casas       smallint[]  NOT NULL,
    dedos       smallint[]  NOT NULL,
    tecnica     text,
    palhetada   text,
    -- O que aconteceu
    veredito    text        NOT NULL CONSTRAINT notas_veredito CHECK (veredito IN ('otimo', 'bom', 'erro')),
    motivo      text,
    soou        text,
    modo        text        NOT NULL,
    PRIMARY KEY (conta_id, tid, i)
);
CREATE INDEX notas_conta_t ON notas (conta_id, t);

-- Cada nota conferida exercita algumas habilidades. Mesma regra do app (src/log/eventos.ts, golpes):
-- batida na tela só prova ritmo, e silêncio desde o começo é cabo solto, não erro.
-- Várias notas podem ter o mesmo `t`: para "as últimas 30", ordene por t, tid, i.
-- Nada de `dados` é convertido com ::, para um evento malformado ficar de fora em vez de derrubar a consulta.
CREATE VIEW golpes AS
SELECT n.conta_id, h.habilidade, n.t, n.tid, n.i, n.veredito <> 'erro' AS ok, n.veredito = 'bom' AS quase, n.motivo, n.soou, n.desvio_ms, n.bpm
FROM notas n
CROSS JOIN LATERAL (
    VALUES
        (CASE n.modo WHEN 'mic' THEN 'ritmo:guitarra' ELSE 'ritmo:toque' END),
        (CASE WHEN n.modo = 'mic' AND n.acorde <> '' THEN 'acorde:' || n.acorde END),
        (CASE WHEN n.modo = 'mic' AND n.acorde <> '' AND n.anterior <> '' AND n.anterior <> n.acorde THEN 'troca:' || n.anterior || '>' || n.acorde END),
        (CASE WHEN n.modo = 'mic' AND coalesce(n.acorde, '') = '' AND cardinality(n.cordas) = 1 THEN 'casa:' || n.cordas[1] || '/' || n.casas[1] END),
        (CASE WHEN n.modo = 'mic' AND n.tecnica <> '' THEN 'tecnica:' || n.tecnica END)
) AS h (habilidade)
WHERE n.ouvindo AND h.habilidade IS NOT NULL
UNION ALL
SELECT conta_id, 'teoria:' || (dados ->> 'habilidade'), t, NULL, NULL, dados -> 'certa' = 'true', false, NULL, NULL, NULL, NULL
FROM eventos WHERE tipo = 'teoria' AND jsonb_typeof(dados -> 'certa') = 'boolean' AND jsonb_typeof(dados -> 'habilidade') = 'string'
UNION ALL
SELECT conta_id, 'acorde:' || (dados ->> 'acorde'), t, NULL, NULL, dados -> 'ok' = 'true', false, NULL, dados ->> 'soou', NULL, NULL
FROM eventos WHERE tipo = 'acorde' AND dados ->> 'como' = 'ouvido' AND jsonb_typeof(dados -> 'ok') = 'boolean' AND jsonb_typeof(dados -> 'acorde') = 'string'
UNION ALL
SELECT conta_id, 'nota:' || (dados ->> 'corda') || '/' || (dados ->> 'nota'), t, NULL, NULL, dados -> 'ok' = 'true', false, NULL, dados ->> 'soou', NULL, NULL
FROM eventos WHERE tipo = 'braco' AND jsonb_typeof(dados -> 'ok') = 'boolean' AND jsonb_typeof(dados -> 'corda') = 'number' AND jsonb_typeof(dados -> 'nota') = 'string';

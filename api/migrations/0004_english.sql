-- The app was first written in Portuguese, and so was this database. This renames every table and column and converts
-- the words stored inside the events, so old and new practice count together. See docs/adr/0013.
--
-- Not touched here: progress.data. The app itself converts that document when it reads it, and writes it back in
-- the current words (src/legacy in the app).

-- 1. Tables and columns

ALTER TABLE contas RENAME TO accounts;
ALTER TABLE accounts RENAME COLUMN nome TO name;
ALTER TABLE accounts RENAME COLUMN senha_hash TO password_hash;
ALTER TABLE accounts RENAME COLUMN criada_em TO created_at;
ALTER TABLE accounts RENAME COLUMN enviado TO bytes_sent;
ALTER TABLE accounts RENAME COLUMN ouve_gravacoes TO hears_recordings;
ALTER TABLE accounts RENAME CONSTRAINT contas_nome_formato TO accounts_name_format;
ALTER TABLE accounts RENAME CONSTRAINT contas_nome_key TO accounts_name_key;
ALTER TABLE accounts RENAME CONSTRAINT contas_pkey TO accounts_pkey;
COMMENT ON COLUMN accounts.bytes_sent IS 'How many bytes of events it has sent, as JSON. The API refuses more past the quota';
COMMENT ON COLUMN accounts.hears_recordings IS 'Who can listen to the recordings kept on the server. Sign-up is open and the audio has owners, so nobody is born with access';

ALTER TABLE logins RENAME COLUMN conta_id TO account_id;
ALTER TABLE logins RENAME CONSTRAINT logins_conta_id_fkey TO logins_account_id_fkey;
ALTER TABLE logins RENAME COLUMN aparelho TO device;
ALTER TABLE logins RENAME COLUMN criado_em TO created_at;
ALTER TABLE logins RENAME COLUMN visto_em TO seen_at;
ALTER TABLE logins RENAME COLUMN expira_em TO expires_at;
ALTER INDEX logins_conta RENAME TO logins_account;
ALTER INDEX logins_expira RENAME TO logins_expires;

ALTER TABLE progresso RENAME TO progress;
ALTER TABLE progress RENAME COLUMN conta_id TO account_id;
ALTER TABLE progress RENAME COLUMN versao TO version;
ALTER TABLE progress RENAME COLUMN dados TO data;
ALTER TABLE progress RENAME COLUMN atualizado_em TO updated_at;
ALTER TABLE progress RENAME CONSTRAINT progresso_pkey TO progress_pkey;
ALTER TABLE progress RENAME CONSTRAINT progresso_conta_id_fkey TO progress_account_id_fkey;

DROP VIEW golpes;

ALTER TABLE eventos RENAME TO events;
ALTER TABLE events RENAME COLUMN conta_id TO account_id;
ALTER TABLE events RENAME COLUMN tipo TO type;
ALTER TABLE events RENAME COLUMN versao TO version;
ALTER TABLE events RENAME COLUMN recebido_em TO received_at;
ALTER TABLE events RENAME COLUMN sessao TO session;
ALTER TABLE events RENAME COLUMN rota TO route;
ALTER TABLE events RENAME COLUMN contexto TO context;
ALTER TABLE events RENAME COLUMN dados TO data;
ALTER TABLE events RENAME CONSTRAINT eventos_pkey TO events_pkey;
ALTER TABLE events RENAME CONSTRAINT eventos_conta_id_fkey TO events_account_id_fkey;
ALTER INDEX eventos_conta_tipo_t RENAME TO events_account_type_t;
ALTER INDEX eventos_conta_tid RENAME TO events_account_tid;

ALTER TABLE tentativas RENAME TO attempts;
ALTER TABLE attempts RENAME COLUMN conta_id TO account_id;
ALTER TABLE attempts RENAME COLUMN sessao TO session;
ALTER TABLE attempts RENAME COLUMN rota TO route;
ALTER TABLE attempts RENAME COLUMN contexto TO context;
ALTER TABLE attempts RENAME COLUMN estilo TO style;
ALTER TABLE attempts RENAME COLUMN modo TO mode;
ALTER TABLE attempts RENAME COLUMN velocidade TO speed;
ALTER TABLE attempts RENAME COLUMN andamento TO tempo;
ALTER TABLE attempts RENAME COLUMN compassos TO bars;
ALTER TABLE attempts RENAME COLUMN trecho_de TO section_from;
ALTER TABLE attempts RENAME COLUMN trecho_ate TO section_to;
ALTER TABLE attempts RENAME COLUMN cabo TO cable;
ALTER TABLE attempts RENAME COLUMN entrada TO input;
ALTER TABLE attempts RENAME COLUMN latencia_ms TO latency_ms;
ALTER TABLE attempts RENAME COLUMN completa TO complete;
ALTER TABLE attempts RENAME COLUMN nota TO score;
ALTER TABLE attempts RENAME COLUMN otimo TO perfect;
ALTER TABLE attempts RENAME COLUMN bom TO good;
ALTER TABLE attempts RENAME COLUMN erro TO miss;
ALTER TABLE attempts RENAME COLUMN sequencia TO streak;
ALTER TABLE attempts RENAME COLUMN duracao_ms TO duration_ms;
ALTER TABLE attempts RENAME CONSTRAINT tentativas_pkey TO attempts_pkey;
ALTER TABLE attempts RENAME CONSTRAINT tentativas_conta_id_fkey TO attempts_account_id_fkey;
ALTER INDEX tentativas_conta_rota_t RENAME TO attempts_account_route_t;
ALTER INDEX tentativas_conta_t RENAME TO attempts_account_t;
COMMENT ON TABLE attempts IS 'Each time someone presses Play. Born from the "attempt" event and completed by "end", which may arrive first';
COMMENT ON COLUMN attempts.tempo IS 'What was really played, bpm times speed; bpm is the one of the song. In notes, bpm is already the one played';
COMMENT ON COLUMN attempts.section_from IS 'Bars [from, to) when it was only a piece of the song';
COMMENT ON COLUMN attempts.score IS 'From 0 to 1, only over the notes that went by: to compare attempts, filter by complete. Null in free mode and when no sound arrived';

ALTER TABLE notas RENAME TO notes;
ALTER TABLE notes RENAME COLUMN conta_id TO account_id;
ALTER TABLE notes RENAME COLUMN recebido_em TO received_at;
ALTER TABLE notes RENAME COLUMN compasso TO bar;
ALTER TABLE notes RENAME COLUMN tempo TO beat;
ALTER TABLE notes RENAME COLUMN desvio_ms TO offset_ms;
ALTER TABLE notes RENAME COLUMN versao TO version;
ALTER TABLE notes RENAME COLUMN ouvindo TO listening;
ALTER TABLE notes RENAME COLUMN acorde TO chord;
ALTER TABLE notes RENAME COLUMN anterior TO previous;
ALTER TABLE notes RENAME COLUMN cordas TO strings;
ALTER TABLE notes RENAME COLUMN casas TO frets;
ALTER TABLE notes RENAME COLUMN dedos TO fingers;
ALTER TABLE notes RENAME COLUMN tecnica TO technique;
ALTER TABLE notes RENAME COLUMN palhetada TO stroke;
ALTER TABLE notes RENAME COLUMN veredito TO verdict;
ALTER TABLE notes RENAME COLUMN motivo TO reason;
ALTER TABLE notes RENAME COLUMN soou TO heard;
ALTER TABLE notes RENAME COLUMN modo TO mode;
ALTER TABLE notes RENAME COLUMN deslize_corda TO slip_string;
ALTER TABLE notes RENAME COLUMN deslize TO slip;
ALTER TABLE notes RENAME CONSTRAINT notas_pkey TO notes_pkey;
ALTER TABLE notes RENAME CONSTRAINT notas_conta_id_fkey TO notes_account_id_fkey;
ALTER INDEX notas_conta_t RENAME TO notes_account_t;
ALTER TABLE notes DROP CONSTRAINT notas_veredito;
COMMENT ON TABLE notes IS 'One row per expected note or chord. Each i of an attempt is judged once, so (account_id, tid, i) is the identity of the note. No foreign key to attempts on purpose: the attempt may arrive later, or never';
COMMENT ON COLUMN notes.strings IS 'From 1 (high E) to 6 (low E), in the same order as frets and fingers';
COMMENT ON COLUMN notes.slip IS 'In a strum that was almost right (reason = partial): how the string in slip_string failed. fret (finger on the wrong fret), muted (did not ring) or extra (rang and does not belong)';

-- 2. Words inside the rows. Everything here is one to one, and nothing is dropped.

CREATE TEMP TABLE words (kind text, old text, new text, PRIMARY KEY (kind, old)) ON COMMIT DROP;
INSERT INTO words VALUES
    ('lesson','conheca','meet-guitar'), ('lesson','afinar','tune'), ('lesson','postura','posture'), ('lesson','mapa','fretboard-map'),
    ('lesson','aranha','spider'), ('lesson','ler-tab','read-tab'), ('lesson','metronomo','metronome'), ('lesson','cordas-mudas','mute-strings'),
    ('lesson','como-treinar','how-to-practice'), ('lesson','show-garagem','show-garage'), ('lesson','mi-maior','e-major'),
    ('lesson','batida-baixo','downstrokes'), ('lesson','la-maior','a-major'), ('lesson','re-maior','d-major'), ('lesson','sem-olhar','eyes-off'),
    ('lesson','ler-cifra','read-chord-sheet'), ('lesson','sol','g'), ('lesson','do','c'), ('lesson','batida-classica','classic-strum'),
    ('lesson','batidas-novas','new-strums'), ('lesson','um-minuto','one-minute'), ('lesson','dedilhado','fingerpicking'),
    ('lesson','setimas','sevenths'), ('lesson','musica-inteira','whole-song'), ('lesson','show-clube','show-club'),
    ('lesson','power-aberto','open-power'), ('lesson','power-movel','movable-power'), ('lesson','riff-acentos','accent-riff'),
    ('lesson','galope','gallop'), ('lesson','ligados','legato'), ('lesson','show-teatro','show-theater'), ('lesson','mini-pestana','mini-barre'),
    ('lesson','pestana','barre'), ('lesson','pestana-movel','movable-barre'), ('lesson','pentatonica','pentatonic'), ('lesson','frases','phrases'),
    ('lesson','improviso','improv'), ('lesson','alternada','alternate'), ('lesson','riff-proprio','own-riff'), ('theory','t-doze','t-twelve'),
    ('theory','t-oitava','t-octave'), ('theory','t-tom','t-steps'), ('theory','t-relogio','t-clock'), ('theory','t-intervalos','t-intervals'),
    ('theory','t-harmonicos','t-harmonics'), ('theory','t-maior','t-major'), ('theory','t-menor','t-minor'), ('theory','t-modos','t-modes'),
    ('theory','t-quintas','t-fifths'), ('theory','t-graus','t-degrees'), ('theory','t-transpor','t-transpose'), ('theory','t-triades','t-triads'),
    ('theory','t-campo','t-diatonic'), ('theory','t-setima','t-seventh'), ('theory','t-inversoes','t-inversions'), ('theory','t-tensao','t-tension'),
    ('theory','t-tres-menores','t-three-minors'), ('theory','t-progressoes','t-progressions'), ('theory','t-emprestados','t-borrowed'),
    ('theory','t-secundarias','t-secondary'), ('theory','t-figuras','t-note-values'), ('theory','t-tercinas','t-triplets'),
    ('theory','t-sincope','t-syncopation'), ('theory','t-impares','t-odd-meters'), ('theory','t-ouvir-saltos','t-hear-leaps'),
    ('theory','t-ouvir-acordes','t-hear-chords'), ('question','t-doze#tecla','t-twelve#key'), ('question','t-doze#enarmonia','t-twelve#enharmonic'),
    ('question','t-doze#sem-preta','t-twelve#no-black-key'), ('question','t-doze#cifra','t-twelve#letter'),
    ('question','t-oitava#oitava-hz','t-octave#octave-hz'), ('question','t-oitava#subir-oitavas','t-octave#up-octaves'),
    ('question','t-oitava#raiz-doze','t-octave#twelfth-root'), ('question','t-oitava#ouvir-aguda','t-octave#hear-higher'),
    ('question','t-oitava#ouvir-oitava','t-octave#hear-octave'), ('question','t-tom#subir-semitons','t-steps#up-semitones'),
    ('question','t-tom#descer-tons','t-steps#down-tones'), ('question','t-tom#naturais','t-steps#naturals'),
    ('question','t-tom#ouvir-tom','t-steps#hear-tone'), ('question','t-relogio#soma','t-clock#sum'), ('question','t-relogio#marcar','t-clock#mark'),
    ('question','t-relogio#orbita','t-clock#orbit'), ('question','t-relogio#distancia','t-clock#distance'),
    ('question','t-intervalos#nome','t-intervals#name'), ('question','t-intervalos#semitons','t-intervals#semitones'),
    ('question','t-intervalos#tocar','t-intervals#play'), ('question','t-intervalos#ouvir','t-intervals#listen'),
    ('question','t-harmonicos#frequencia','t-harmonics#frequency'), ('question','t-harmonicos#nota','t-harmonics#note'),
    ('question','t-harmonicos#multiplo','t-harmonics#multiple'), ('question','t-harmonicos#diferenca','t-harmonics#difference'),
    ('question','t-harmonicos#por-que-quinta','t-harmonics#why-fifth'), ('question','t-maior#tocar','t-major#play'),
    ('question','t-maior#receita','t-major#recipe'), ('question','t-maior#nota-que-falta','t-major#missing-note'),
    ('question','t-maior#grafia','t-major#spelling'), ('question','t-menor#relativo','t-minor#relative'), ('question','t-menor#tocar','t-minor#play'),
    ('question','t-menor#receita','t-minor#recipe'), ('question','t-menor#ouvir','t-minor#listen'),
    ('question','t-penta#maior-relogio','t-penta#major-clock'), ('question','t-penta#menor-tocar','t-penta#minor-play'),
    ('question','t-penta#notas-que-saem','t-penta#dropped-notes'), ('question','t-penta#receita','t-penta#recipe'),
    ('question','t-modos#passos','t-modes#steps'), ('question','t-modos#girar','t-modes#rotate'), ('question','t-modos#ouvir','t-modes#listen'),
    ('question','t-quintas#acidentes','t-fifths#accidentals'), ('question','t-quintas#quinta-acima','t-fifths#fifth-above'),
    ('question','t-quintas#por-que-doze','t-fifths#why-twelve'), ('question','t-quintas#sequencia','t-fifths#sequence'),
    ('question','t-graus#nome-da-nota','t-degrees#note-name'), ('question','t-graus#tocar-quinto','t-degrees#play-fifth'),
    ('question','t-graus#ouvir-cadencia','t-degrees#hear-cadence'), ('question','t-transpor#sequencia','t-transpose#sequence'),
    ('question','t-transpor#capotraste','t-transpose#capo'), ('question','t-transpor#semitons','t-transpose#semitones'),
    ('question','t-triades#montar','t-triads#build'), ('question','t-triades#ouvir','t-triads#listen'),
    ('question','t-triades#relogio','t-triads#clock'), ('question','t-triades#maior-para-menor','t-triads#major-to-minor'),
    ('question','t-campo#grau','t-diatonic#degree'), ('question','t-campo#qual-tom','t-diatonic#which-key'),
    ('question','t-campo#intruso','t-diatonic#intruder'), ('question','t-campo#tipos','t-diatonic#types'),
    ('question','t-setima#montar','t-seventh#build'), ('question','t-setima#pilha','t-seventh#stack'),
    ('question','t-setima#semitons','t-seventh#semitones'), ('question','t-setima#campo','t-seventh#field'),
    ('question','t-setima#ouvir','t-seventh#listen'), ('question','t-inversoes#papel','t-inversions#role'),
    ('question','t-inversoes#cifra','t-inversions#symbol'), ('question','t-inversoes#tocar','t-inversions#play'),
    ('question','t-inversoes#escada','t-inversions#bass-line'), ('question','t-inversoes#ouvir','t-inversions#listen'),
    ('question','t-tensao#dominante','t-tension#dominant'), ('question','t-tensao#resolve','t-tension#resolve'),
    ('question','t-tensao#tritono','t-tension#tritone'), ('question','t-tensao#passo','t-tension#step'),
    ('question','t-tensao#ouvir','t-tension#listen'), ('question','t-tres-menores#sensivel','t-three-minors#leading-tone'),
    ('question','t-tres-menores#grafia','t-three-minors#spelling'), ('question','t-tres-menores#receita','t-three-minors#recipe'),
    ('question','t-tres-menores#dominante','t-three-minors#dominant'), ('question','t-tres-menores#ouvir','t-three-minors#listen'),
    ('question','t-progressoes#montar','t-progressions#build'), ('question','t-progressoes#graus','t-progressions#degrees'),
    ('question','t-progressoes#familia','t-progressions#family'), ('question','t-progressoes#menor','t-progressions#minor'),
    ('question','t-progressoes#ouvir','t-progressions#listen'), ('question','t-blues#compasso','t-blues#which-bar'),
    ('question','t-blues#contar','t-blues#count'), ('question','t-blues#fim','t-blues#ending'), ('question','t-blues#nota-azul','t-blues#blue-note'),
    ('question','t-blues#escala','t-blues#scale'), ('question','t-emprestados#bemol-sete','t-borrowed#flat-seven'),
    ('question','t-emprestados#emprestado','t-borrowed#borrowed'), ('question','t-emprestados#nota-que-cai','t-borrowed#falling-note'),
    ('question','t-emprestados#roda','t-borrowed#loop'), ('question','t-emprestados#ouvir','t-borrowed#listen'),
    ('question','t-secundarias#qual','t-secondary#which'), ('question','t-secundarias#nota-de-fora','t-secondary#outside-note'),
    ('question','t-secundarias#cadeia','t-secondary#chain'), ('question','t-secundarias#ouvir','t-secondary#listen'),
    ('question','t-figuras#completar','t-note-values#complete'), ('question','t-figuras#quantas-cabem','t-note-values#how-many-fit'),
    ('question','t-figuras#pontuada','t-note-values#dotted'), ('question','t-bpm#batida','t-bpm#beat'), ('question','t-bpm#colcheia','t-bpm#eighth'),
    ('question','t-bpm#compassos','t-bpm#bars'), ('question','t-tercinas#quantas','t-triplets#how-many'),
    ('question','t-tercinas#pe-no-chao','t-triplets#foot-on-floor'), ('question','t-tercinas#completar','t-triplets#complete'),
    ('question','t-tercinas#duracao','t-triplets#duration'), ('question','t-tercinas#ouvir','t-triplets#listen'),
    ('question','t-sincope#onde','t-syncopation#where'), ('question','t-sincope#contagem','t-syncopation#counting'),
    ('question','t-sincope#fechar','t-syncopation#close-bar'), ('question','t-sincope#caixa','t-syncopation#snare'),
    ('question','t-sincope#ouvir','t-syncopation#listen'), ('question','t-impares#semicolcheias','t-odd-meters#sixteenths'),
    ('question','t-impares#completar','t-odd-meters#complete'), ('question','t-impares#quebrar','t-odd-meters#split'),
    ('question','t-impares#encontro','t-odd-meters#meeting'), ('question','t-impares#ouvir','t-odd-meters#listen'),
    ('question','t-ouvir-saltos#salto','t-hear-leaps#leap'), ('question','t-ouvir-saltos#imitar','t-hear-leaps#imitate'),
    ('question','t-ouvir-saltos#maior','t-hear-leaps#bigger'), ('question','t-ouvir-saltos#desenho','t-hear-leaps#contour'),
    ('question','t-ouvir-acordes#segundo','t-hear-chords#second-chord'), ('question','t-ouvir-acordes#intruso','t-hear-chords#intruder'),
    ('question','t-ouvir-acordes#baixo','t-hear-chords#bass'), ('question','t-ouvir-acordes#roda','t-hear-chords#loop'), ('exercise','cartas','cards'),
    ('exercise','trocas','changes'), ('exercise','acordes-no-tempo','chords-in-time'), ('exercise','batida-classica','classic-strum'),
    ('exercise','alternada','alternate'), ('exercise','galope','gallop'), ('exercise','acentos','accents'), ('exercise','dedilhado','fingerpicking'),
    ('exercise','aranha','spider'), ('exercise','pentatonica','pentatonic'), ('exercise','ligados','legato'), ('exercise','notas','notes'),
    ('exercise','portao','open-gate'), ('exercise','montanha','mountain-king'), ('exercise','motor-blues','blues-shuffle'),
    ('exercise','batida','strum'), ('variant','desenho','shape'), ('variant','memoria','memory'), ('variant','graves','low'),
    ('variant','todas','all'), ('variant','sustenidos','sharps'), ('song','marcha','funeral-march'), ('song','quinta','fifth-symphony'),
    ('song','novo-mundo','new-world'), ('song','montanha','mountain-king'), ('song','lago-dos-cisnes','swan-lake'),
    ('song','danca-hungara','hungarian-dance'), ('song','marcha-turca','turkish-march'), ('song','parabens','happy-birthday'),
    ('song','noite-feliz','silent-night'), ('song','sol-nascente','rising-sun'), ('tool','afinador','tuner'), ('tool','metronomo','metronome'),
    ('tool','amplificador','amplifier'), ('mode','livre','free'), ('mode','toque','tap'), ('mode','tela','screen'), ('verdict','otimo','perfect'),
    ('verdict','bom','good'), ('verdict','erro','miss'), ('reason','adiantado','early'), ('reason','atrasado','late'), ('reason','nota','note'),
    ('reason','silencio','silence'), ('reason','parcial','partial'), ('slip','casa','fret'), ('slip','muda','muted'), ('slip','sobra','extra'),
    ('event','sessao','session'), ('event','tela','screen'), ('event','tentativa','attempt'), ('event','nota','note'), ('event','fim','end'),
    ('event','autoavaliacao','self-rating'), ('event','acorde','chord'), ('event','braco','fretboard'), ('event','exercicio','exercise'),
    ('event','troca','change'), ('event','licao','lesson'), ('event','teoria','theory'), ('event','musica','song'), ('event','ferramenta','tool'),
    ('skill','acorde','chord'), ('skill','troca','change'), ('skill','casa','fret'), ('skill','nota','note'), ('skill','teoria','theory'),
    ('skill','tecnica','technique'), ('skill','ritmo','rhythm'), ('page','treino','practice'), ('page','musicas','songs'), ('page','teoria','theory'),
    ('page','acordes','chords'), ('page','colete','vest'), ('page','licao','lesson');

CREATE FUNCTION pg_temp.word(k text, w text) RETURNS text LANGUAGE sql STABLE AS
$$ SELECT coalesce((SELECT new FROM pg_temp.words WHERE kind = k AND old = w), w) $$;

-- F7M is Fmaj7, D4 is Dsus4 and so on. Names that are not in this list stay as they came.
CREATE FUNCTION pg_temp.chord(c text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN m IS NULL THEN c ELSE m[1] || CASE m[2]
        WHEN '7M' THEN 'maj7' WHEN '4' THEN 'sus4' WHEN '2' THEN 'sus2' WHEN '9' THEN 'add9' WHEN 'm7M' THEN 'm(maj7)'
        WHEN '°' THEN 'dim7' WHEN 'm7(b5)' THEN 'm7b5' WHEN '+' THEN 'aug' ELSE m[2] END || coalesce(m[3], '') END
    FROM (SELECT regexp_match(c, '^([A-G][#b]?)([^/]*)(/[A-G][#b]?)?$') AS m) x
$$;

-- "acorde:F7M", "troca:C>F7M", "teoria:t-maior#receita"
CREATE FUNCTION pg_temp.skill(s text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT pg_temp.word('skill', kind) || ':' || CASE kind
        WHEN 'acorde' THEN pg_temp.chord(rest)
        WHEN 'troca' THEN (SELECT string_agg(pg_temp.chord(c), '>' ORDER BY n) FROM regexp_split_to_table(rest, '>') WITH ORDINALITY AS p (c, n))
        WHEN 'teoria' THEN pg_temp.word('question', rest)
        WHEN 'ritmo' THEN CASE rest WHEN 'toque' THEN 'tap' ELSE 'guitar' END
        ELSE rest END
    FROM (SELECT split_part(s, ':', 1) AS kind, substr(s, strpos(s, ':') + 1) AS rest) x
$$;

-- An address of the app: "treino/cartas/foco", "licao/conheca". Only the first three parts were ever recorded.
CREATE FUNCTION pg_temp.route(r text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM pg_temp.words WHERE kind = 'page' AND old = p[1]) THEN r
        ELSE concat_ws('/', pg_temp.word('page', p[1]), CASE p[1]
            WHEN 'treino' THEN pg_temp.word('exercise', pg_temp.word('tool', p[2]))
            WHEN 'musicas' THEN CASE p[2] WHEN 'nova' THEN 'new' WHEN 'editar' THEN 'edit' WHEN 'minha' THEN 'mine' ELSE pg_temp.word('song', p[2]) END
            WHEN 'teoria' THEN CASE p[2] WHEN 'laboratorio' THEN 'lab' WHEN 'misto' THEN 'mixed' ELSE pg_temp.word('theory', p[2]) END
            WHEN 'licao' THEN pg_temp.word('lesson', p[2])
            WHEN 'acordes' THEN pg_temp.chord(p[2])
            ELSE p[2] END, CASE
            WHEN p[1] <> 'treino' THEN p[3]
            WHEN p[2] = 'trocas' THEN pg_temp.chord(p[3])
            WHEN p[3] = 'foco' THEN 'focus' WHEN p[3] = 'ferrugem' THEN 'rust'
            ELSE pg_temp.word('variant', p[3]) END) END
    FROM (SELECT string_to_array(r, '/') AS p) x
$$;

-- "ler:O acorde do metal", "acorde:Em", "troca:Em>E". The old title stays: it says which step it was at the time.
CREATE FUNCTION pg_temp.step(k text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT CASE WHEN k ~ '^(acorde|troca):' THEN pg_temp.skill(k)
        ELSE CASE w WHEN 'ler' THEN 'read' WHEN 'tocar' THEN 'play' WHEN 'partes' THEN 'parts' WHEN 'mao' THEN 'hand' WHEN 'afinar' THEN 'tune' WHEN 'ache' THEN 'find' ELSE w END
            || substr(k, length(w) + 1) END
    FROM (SELECT coalesce(substring(k from '^[a-z]+'), '') AS w) x
$$;

-- "6 acordes" and "84 bpm" were sentences; now they are data.
CREATE FUNCTION pg_temp.detail(d text) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN m IS NULL THEN to_jsonb(d) ELSE jsonb_build_object(CASE m[2] WHEN 'bpm' THEN 'bpm' ELSE 'chords' END, m[1]::int) END
    FROM (SELECT regexp_match(d, '^(\d{1,6}) (acordes?|bpm)$') AS m) x
$$;

-- The new value of one field of an event, by its old name. Only text is ever translated: a field with an unexpected
-- type goes through as it is, instead of stopping the migration.
CREATE FUNCTION pg_temp.value(type text, k text, v jsonb) RETURNS jsonb LANGUAGE plpgsql STABLE AS $$
DECLARE
    s text := v #>> '{}';
BEGIN
    IF type = 'sessao' AND k = 'aparelho' AND jsonb_typeof(v) = 'object' THEN
        RETURN pg_temp.renamed(v, '{"largura":"width","altura":"height","toque":"touch","idioma":"language","fuso":"timeZone"}');
    ELSIF type = 'ferramenta' AND k = 'dados' AND jsonb_typeof(v) = 'object' THEN
        RETURN pg_temp.renamed(v, '{"tempos":"beats"}');
    ELSIF type = 'tela' AND k = 'rota' AND jsonb_typeof(v) = 'array' THEN
        RETURN to_jsonb(string_to_array(pg_temp.route((SELECT string_agg(p, '/' ORDER BY n) FROM jsonb_array_elements_text(v) WITH ORDINALITY AS x (p, n))), '/'));
    ELSIF jsonb_typeof(v) <> 'string' THEN
        RETURN v;
    END IF;
    RETURN CASE
        WHEN type = 'exercicio' AND k = 'obs' THEN pg_temp.detail(s)
        ELSE to_jsonb(CASE
            WHEN k = 'modo' OR k = 'juiz' THEN pg_temp.word('mode', s)
            WHEN k = 'estilo' THEN CASE s WHEN 'acordes' THEN 'chords' ELSE s END
            WHEN k = 'como' THEN CASE s WHEN 'ouvido' THEN 'heard' WHEN 'autoavaliado' THEN 'self-rated' WHEN 'tela' THEN 'screen' WHEN 'toque' THEN 'tap' ELSE s END
            WHEN type = 'autoavaliacao' AND k = 'alvo' THEN CASE s WHEN 'tocar' THEN 'play' WHEN 'volta' THEN 'lap' ELSE pg_temp.skill(s) END
            WHEN type = 'acorde' AND k IN ('acorde', 'soou') OR type = 'troca' AND k IN ('de', 'para') THEN pg_temp.chord(s)
            WHEN type = 'exercicio' AND k = 'id' THEN pg_temp.word('exercise', s)
            WHEN type = 'exercicio' AND k = 'variante' THEN pg_temp.word('variant', s)
            WHEN type = 'licao' AND k = 'id' THEN pg_temp.word('lesson', s)
            WHEN type = 'licao' AND k = 'chave' THEN pg_temp.step(s)
            WHEN type = 'licao' AND k = 'etapa' THEN CASE s WHEN 'comecou' THEN 'started' WHEN 'passo' THEN 'step' WHEN 'terminou' THEN 'finished' WHEN 'saiu' THEN 'left' ELSE s END
            WHEN type = 'teoria' AND k = 'licao' THEN pg_temp.word('theory', s)
            WHEN type = 'teoria' AND k = 'habilidade' THEN pg_temp.word('question', s)
            WHEN type = 'teoria' AND k = 'formato' THEN CASE s WHEN 'escolha' THEN 'choice' WHEN 'teclado' THEN 'keyboard' WHEN 'relogio' THEN 'clock' WHEN 'numero' THEN 'number' WHEN 'montar' THEN 'build' WHEN 'compasso' THEN 'bar' ELSE s END
            WHEN type = 'musica' AND k = 'id' THEN pg_temp.word('song', s)
            WHEN type = 'musica' AND k = 'arranjo' THEN CASE s WHEN 'facil' THEN 'easy' ELSE s END
            WHEN type = 'musica' AND k = 'acao' THEN CASE s WHEN 'adicionou' THEN 'added' WHEN 'editou' THEN 'edited' WHEN 'excluiu' THEN 'deleted' WHEN 'arranjo' THEN 'arrangement' ELSE s END
            WHEN type = 'ferramenta' AND k = 'nome' THEN pg_temp.word('tool', s)
            ELSE s END) END;
END $$;

CREATE FUNCTION pg_temp.renamed(d jsonb, names jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS
$$ SELECT coalesce(jsonb_object_agg(coalesce(names ->> k, k), v), '{}') FROM jsonb_each(d) AS e (k, v) $$;

CREATE FUNCTION pg_temp.fields(type text) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE type
        WHEN 'sessao' THEN '{"aparelho":"device"}'
        WHEN 'tela' THEN '{"rota":"route"}'
        WHEN 'tentativa' THEN '{"estilo":"style","modo":"mode","velocidade":"speed","compassos":"bars","eventos":"events","trecho":"section","repetir":"loop","guia":"guide","bateria":"drums","clique":"click","entrada":"input","cabo":"cable","latencia":"latency"}'
        WHEN 'fim' THEN '{"completa":"complete","nota":"score","otimo":"perfect","bom":"good","erro":"miss","sequencia":"streak"}'
        WHEN 'autoavaliacao' THEN '{"alvo":"target","nota":"score"}'
        WHEN 'acorde' THEN '{"acorde":"chord","como":"how","corda":"string","soou":"heard","pulou":"skipped"}'
        WHEN 'braco' THEN '{"corda":"string","nota":"note","casa":"fret","como":"how","soou":"heard","pulou":"skipped"}'
        WHEN 'exercicio' THEN '{"variante":"variant","valor":"value","unidade":"unit","juiz":"judgedBy","certas":"right","obs":"detail"}'
        WHEN 'troca' THEN '{"de":"from","para":"to","como":"how","trocas":"changes","segundos":"seconds","intervalos":"gaps"}'
        WHEN 'licao' THEN '{"etapa":"stage","passo":"step","chave":"key","nota":"score"}'
        WHEN 'teoria' THEN '{"licao":"lesson","habilidade":"skill","formato":"format","pergunta":"question","certa":"right"}'
        WHEN 'musica' THEN '{"acao":"action","titulo":"title","artista":"artist","arranjo":"arrangement","tom":"shift","acordes":"chords"}'
        WHEN 'ferramenta' THEN '{"nome":"name","dados":"data"}'
        ELSE '{}' END::jsonb
$$;

-- Where the event came from, besides the address: the lesson, exercise or arrangement open at the time
CREATE FUNCTION pg_temp.context(c jsonb) RETURNS jsonb LANGUAGE sql STABLE AS $$
    SELECT coalesce(jsonb_object_agg(
        CASE k WHEN 'licao' THEN 'lesson' WHEN 'passo' THEN 'step' WHEN 'chave' THEN 'key' WHEN 'exercicio' THEN 'exercise' WHEN 'variante' THEN 'variant' WHEN 'versao' THEN 'version' WHEN 'tom' THEN 'shift' ELSE k END,
        CASE WHEN jsonb_typeof(v) <> 'string' THEN v ELSE to_jsonb(CASE k
            WHEN 'licao' THEN pg_temp.word('lesson', v #>> '{}') WHEN 'chave' THEN pg_temp.step(v #>> '{}') WHEN 'exercicio' THEN pg_temp.word('exercise', v #>> '{}')
            WHEN 'variante' THEN pg_temp.word('variant', v #>> '{}') WHEN 'versao' THEN CASE v #>> '{}' WHEN 'facil' THEN 'easy' ELSE v #>> '{}' END ELSE v #>> '{}' END) END), '{}')
    FROM jsonb_each(c) AS e (k, v)
$$;

UPDATE events SET
    data = (SELECT coalesce(jsonb_object_agg(coalesce(pg_temp.fields(events.type) ->> k, k), pg_temp.value(events.type, k, v)), '{}') FROM jsonb_each(events.data) AS e (k, v)),
    type = pg_temp.word('event', type),
    route = pg_temp.route(route),
    context = pg_temp.context(context),
    version = 2
WHERE version = 1;

UPDATE attempts SET style = CASE style WHEN 'acordes' THEN 'chords' ELSE style END, mode = pg_temp.word('mode', mode), route = pg_temp.route(route), context = pg_temp.context(context);

UPDATE notes SET
    chord = pg_temp.chord(chord), previous = pg_temp.chord(previous), heard = pg_temp.chord(heard), verdict = pg_temp.word('verdict', verdict), reason = pg_temp.word('reason', reason),
    mode = pg_temp.word('mode', mode), slip = pg_temp.word('slip', slip), version = 2
WHERE version = 1;
ALTER TABLE notes ADD CONSTRAINT notes_verdict CHECK (verdict IN ('perfect', 'good', 'miss'));

-- 3. Each note that was checked exercises some skills. Same rule as the app (strikes, in src/log/events.ts): a tap on the
-- screen only proves rhythm, and silence from the start is a loose cable, not a mistake.
-- Several notes may share the same t: for "the last 30", order by t, tid, i.
-- Nothing in data is cast with ::, so a malformed event is left out instead of breaking the query.
CREATE VIEW strikes AS
SELECT n.account_id, s.skill, n.t, n.tid, n.i, n.verdict <> 'miss' AS ok, n.verdict = 'good' AS almost, n.reason, n.heard, n.offset_ms, n.bpm
FROM notes n
CROSS JOIN LATERAL (
    VALUES
        (CASE n.mode WHEN 'mic' THEN 'rhythm:guitar' ELSE 'rhythm:tap' END),
        (CASE WHEN n.mode = 'mic' AND n.chord <> '' THEN 'chord:' || n.chord END),
        (CASE WHEN n.mode = 'mic' AND n.chord <> '' AND n.previous <> '' AND n.previous <> n.chord THEN 'change:' || n.previous || '>' || n.chord END),
        (CASE WHEN n.mode = 'mic' AND coalesce(n.chord, '') = '' AND cardinality(n.strings) = 1 THEN 'fret:' || n.strings[1] || '/' || n.frets[1] END),
        (CASE WHEN n.mode = 'mic' AND n.technique <> '' THEN 'technique:' || n.technique END)
) AS s (skill)
WHERE n.listening AND s.skill IS NOT NULL
UNION ALL
SELECT account_id, 'theory:' || (data ->> 'skill'), t, NULL, NULL, data -> 'right' = 'true', false, NULL, NULL, NULL, NULL
FROM events WHERE type = 'theory' AND jsonb_typeof(data -> 'right') = 'boolean' AND jsonb_typeof(data -> 'skill') = 'string'
UNION ALL
SELECT account_id, 'chord:' || (data ->> 'chord'), t, NULL, NULL, data -> 'ok' = 'true', false, NULL, data ->> 'heard', NULL, NULL
FROM events WHERE type = 'chord' AND data ->> 'how' = 'heard' AND jsonb_typeof(data -> 'ok') = 'boolean' AND jsonb_typeof(data -> 'chord') = 'string'
UNION ALL
SELECT account_id, 'note:' || (data ->> 'string') || '/' || (data ->> 'note'), t, NULL, NULL, data -> 'ok' = 'true', false, NULL, data ->> 'heard', NULL, NULL
FROM events WHERE type = 'fretboard' AND jsonb_typeof(data -> 'ok') = 'boolean' AND jsonb_typeof(data -> 'string') = 'number' AND jsonb_typeof(data -> 'note') = 'string';

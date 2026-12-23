-- Quem ouve as gravações guardadas no servidor. O cadastro é aberto e os áudios têm dono, então ninguém nasce com acesso:
--   docker exec guitar-db psql -U guitar guitar -c "UPDATE contas SET ouve_gravacoes = true WHERE nome = '...'"
ALTER TABLE contas ADD COLUMN ouve_gravacoes boolean NOT NULL DEFAULT false;

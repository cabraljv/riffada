-- Batida quase certa (motivo = 'parcial'): qual corda falhou, de 1 (Mi agudo) a 6 (Mi grave), e como:
-- 'casa' (dedo na casa errada), 'muda' (não soou) ou 'sobra' (soou e não entra no acorde).
ALTER TABLE notas ADD COLUMN deslize_corda smallint, ADD COLUMN deslize text;

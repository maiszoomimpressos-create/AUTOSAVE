-- Limpeza de duplicados "entre buscas" em places_cache: o mesmo place_id foi
-- salvo varias vezes porque cada busca parcial do autocomplete (ex: "rodoviaria
-- de", "rodoviaria de f", "rodoviaria de fr"...) grava sua propria linha de
-- cache, mesmo resolvendo pro mesmo lugar. Isso NAO e o mesmo caso do
-- places-dedupe-cleanup.sql (que trata duplicata DENTRO da mesma busca).
--
-- Mantem, por place_id, a linha com fetched_at mais recente (dado mais fresco)
-- e apaga as demais. Efeito colateral aceito: buscas parciais antigas que nao
-- forem a mantida virarao cache-miss na proxima vez (re-consulta o provedor).
--
-- JA EXECUTADO em 2026-10-26 (OK do Neomar): 49 -> 22 linhas, 27 removidas,
-- backup em places_cache_dedupe_backup_20261026. Deixado em ROLLBACK de novo
-- pra nao repetir sem querer; hoje nao ha duplicata entao rodar de novo e no-op.
BEGIN;

CREATE TABLE IF NOT EXISTS public.places_cache_dedupe_backup_20261026 AS
  SELECT * FROM public.places_cache WITH NO DATA;
ALTER TABLE public.places_cache_dedupe_backup_20261026 ENABLE ROW LEVEL SECURITY;

WITH ranked AS (
  SELECT id, place_id,
         row_number() OVER (PARTITION BY workspace_id, place_id ORDER BY fetched_at DESC, id DESC) AS rn
    FROM public.places_cache
), dup AS (
  SELECT id FROM ranked WHERE rn > 1
)
INSERT INTO public.places_cache_dedupe_backup_20261026
  SELECT p.* FROM public.places_cache p JOIN dup USING (id);

DELETE FROM public.places_cache p USING public.places_cache_dedupe_backup_20261026 b WHERE p.id = b.id;

SELECT count(*) AS removidas FROM public.places_cache_dedupe_backup_20261026;
-- Conferir e trocar por COMMIT. Para desfazer:
--   INSERT INTO public.places_cache SELECT * FROM public.places_cache_dedupe_backup_20261026 ON CONFLICT DO NOTHING;
ROLLBACK;

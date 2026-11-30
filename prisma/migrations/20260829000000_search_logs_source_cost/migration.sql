-- Histórico de buscas: de onde o dado saiu (nosso banco, cache já pago, ou
-- API Brasil de fato cobrando) e quanto essa consulta específica custou.
-- 100% aditivo — colunas novas, nada existente é alterado.
--
-- source:
--   'database' — achou direto em `vehicles`/`customers` (grátis)
--   'cache'    — achou em `plate_lookup_cache`, já tinha sido pago antes (grátis agora)
--   'api'      — foi de fato pra APIBrasil e cobrou (cost > 0)
--   null       — busca sem resultado (nada foi consultado com sucesso)
--
-- cost: valor gasto NESSA consulta. 0 pra tudo que não bateu na APIBrasil.
ALTER TABLE search_logs
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS cost numeric(10,2) NOT NULL DEFAULT 0;

-- Enriquecimento pós-cadastro: depois que um veículo já está salvo (via
-- busca de placa), um cron (ver src/app/api/cron/enrich-vehicles) passa nas
-- APIs externas de dados veiculares (vPIC, Vehicles.dev, e futuramente
-- outras) e guarda o que cada uma devolver. Uso interno (gestão de frota) —
-- não entra na resposta da API de parceiros (Tipo7 etc.), que continua só
-- com placa/modelo/cor. 100% aditivo: tabela nova, nada existente é alterado.
--
-- Uma linha por (vehicle_id, provider): a UNIQUE abaixo também serve como
-- "já tentei essa combinação" — inclusive quando success = false, pra não
-- ficar retentando pra sempre um veículo sem match naquele provedor.
--
-- `raw` guarda a resposta bruta completa (igual o padrão já usado em
-- plate_lookup_cache.raw) — mesmo campo que hoje não mapeamos pra nada fica
-- disponível pra uso futuro. As colunas abaixo são só os campos que já
-- sabemos que vamos usar (specs técnicas básicas + valor de mercado).

CREATE TABLE IF NOT EXISTS vehicle_enrichment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  provider text NOT NULL, -- 'vpic' | 'vehicles_dev' (ver src/lib/enrichment/types.ts)
  success boolean NOT NULL,
  error_reason text,
  raw jsonb,
  -- Campos mapeados de uso conhecido — nem todo provider preenche todos.
  engine_model text,
  transmission text,
  body_class text,
  doors smallint,
  market_value numeric,
  market_value_currency text,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (vehicle_id, provider)
);

-- Usado pra contar quantas chamadas bem-sucedidas cada provider já gastou
-- no mês corrente (trava de cota) — mesma ideia do DAILY_CAP em
-- plate-lookup.ts, só que por provider e por mês em vez de um total só.
CREATE INDEX IF NOT EXISTS vehicle_enrichment_provider_fetched_idx
  ON vehicle_enrichment (provider, fetched_at DESC);

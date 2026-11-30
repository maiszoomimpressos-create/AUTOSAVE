-- Log de buscas feitas via API (v1/vehicles e v1/customers) — registra
-- data/hora e por qual meio (nome da chave de API: Tipo7, Mai Drive, ou
-- qualquer outra integração conectada) cada consulta foi feita. 100%
-- aditivo: tabela nova, nada existente é alterado.

CREATE TABLE IF NOT EXISTS search_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  api_key_id uuid REFERENCES api_keys(id) ON DELETE SET NULL,
  -- Nome da chave no momento da busca, congelado aqui — continua legível
  -- mesmo se a chave for renomeada ou revogada depois.
  channel text NOT NULL,
  resource text NOT NULL,
  query text NOT NULL,
  found boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS search_logs_workspace_created_idx
  ON search_logs (workspace_id, created_at DESC);

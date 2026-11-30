-- Log de gravações feitas via API (POST v1/vehicles e v1/customers) — igual
-- ao search_logs (que cobre GET/busca), mas pro lado de escrita. Registra
-- sucesso ou falha de cada gravação, tagueado pelo nome da chave de API que
-- fez a chamada (Tipo7, Mai Drive, ou qualquer outra integração conectada) —
-- funciona pra qualquer parceiro automaticamente, sem precisar mexer no
-- código de quem chama. 100% aditivo.

CREATE TABLE IF NOT EXISTS sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  api_key_id uuid REFERENCES api_keys(id) ON DELETE SET NULL,
  -- Nome da chave no momento da gravação, congelado aqui — continua legível
  -- mesmo se a chave for renomeada ou revogada depois.
  channel text NOT NULL,
  resource text NOT NULL,
  -- Identificador usado na gravação (placa, ou external_id/cpf/cnpj/email
  -- do cliente — o que veio preenchido).
  identifier text NOT NULL,
  operation text NOT NULL, -- 'created' | 'updated' | 'error'
  success boolean NOT NULL,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sync_logs_workspace_created_idx
  ON sync_logs (workspace_id, created_at DESC);

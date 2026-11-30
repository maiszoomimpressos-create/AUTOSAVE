-- Documentos > Usuários > CNH. 100% additivo: só colunas novas e nullable
-- em `customers`, nada existente é alterado. Espelha o padrão já usado nas
-- colunas de CRLV em `vehicles` (licensing_year/security_code/license_expiry).

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS cnh_number text,
  ADD COLUMN IF NOT EXISTS cnh_category text,
  ADD COLUMN IF NOT EXISTS cnh_state text,
  ADD COLUMN IF NOT EXISTS cnh_expiry_date date;

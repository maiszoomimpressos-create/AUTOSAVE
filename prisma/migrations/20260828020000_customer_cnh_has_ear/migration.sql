-- Complementa Documentos > Usuários > CNH com o campo "Possui EAR"
-- (Exerce Atividade Remunerada — anotação da CNH exigida de quem dirige por
-- aplicativo). O Mai Drive já envia esse dado na sincronização de
-- motoristas; até agora ele não tinha coluna própria em `customers` e virava
-- campo personalizado (custom_fields) por engano — ver CUSTOMER_FIELDS em
-- src/lib/customers-api.ts. 100% aditivo.

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS cnh_has_ear boolean;

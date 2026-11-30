export function normalizeCpf(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function normalizeCnpj(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export const CUSTOMER_FIELDS = [
  "external_id",
  "customer_type",
  "full_name",
  "trade_name",
  "email",
  "cpf",
  "cnpj",
  "phone",
  "rg",
  "birth_date",
  "zip_code",
  "street",
  "street_number",
  "neighborhood",
  "city",
  "state",
  "complement",
  "address_type",
  // CNH — usado pela sincronização de motoristas do Mai Drive
  // (mobility-app/src/lib/autosave.ts). Precisam estar aqui, senão o POST
  // trata como campo desconhecido e joga o valor dentro de custom_fields em
  // vez da coluna de verdade (achado real 28/08/2026, CNH do motorista
  // "perdida" — na real presa em custom_fields, não em cnh_number/cnh_category).
  "cnh_number",
  "cnh_category",
  "cnh_has_ear",
] as const;

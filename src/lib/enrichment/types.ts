// Contrato comum que todo provider de enriquecimento (vPIC, Vehicles.dev,
// e o que vier depois) implementa — permite o orquestrador (run.ts) tratar
// todos do mesmo jeito, sem saber os detalhes de autenticação/endpoint de
// cada um. Ver a análise completa de provedores na memória do projeto
// (project-vehicle-apis-research.md).

export type EnrichmentProviderName = "vpic" | "vehicles_dev";

export type EnrichmentInput = {
  vehicleId: string;
  // vPIC e Vehicles.dev decodificam por VIN — usamos o chassi que a
  // APIBrasil já devolve na busca de placa (mesmo formato de 17 posições
  // do padrão internacional). Pode não bater com nada pra veículo que não
  // segue esse padrão — cada provider decide isso sozinho.
  chassisNumber: string | null;
};

export type EnrichmentMappedFields = {
  engineModel?: string | null;
  transmission?: string | null;
  bodyClass?: string | null;
  doors?: number | null;
  marketValue?: number | null;
  marketValueCurrency?: string | null;
};

export type EnrichmentResult =
  | { ok: true; raw: Record<string, unknown>; mapped: EnrichmentMappedFields }
  | { ok: false; reason: string };

export type EnrichmentProvider = {
  name: EnrichmentProviderName;
  // null = sem teto conhecido/imposto por nós (ex.: vPIC, que não documenta
  // um limite público). Número = cota mensal de chamadas BEM-SUCEDIDAS
  // (não conta tentativa sem match) — configurável via env em cada provider.
  monthlyCap: number | null;
  // Alguns providers precisam de API key configurada — se não tiver, o
  // orquestrador pula o provider inteiro (não é erro, é "não ligado ainda").
  isConfigured: () => boolean;
  run: (input: EnrichmentInput) => Promise<EnrichmentResult>;
};

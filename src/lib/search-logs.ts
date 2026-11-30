import { createAdminClient } from "@/lib/supabase/admin";

export type SearchLogResource = "vehicles" | "customers";

// De onde o resultado saiu: "database" (nossa tabela, grátis), "cache"
// (consulta paga antes, achou no cache — grátis agora) ou "api" (foi de
// fato pra APIBrasil e cobrou). null quando a busca não achou nada — nesse
// caso não tem fonte pra reportar.
export type SearchLogSource = "database" | "cache" | "api" | null;

export type SearchLogEntry = {
  id: string;
  channel: string;
  resource: SearchLogResource;
  query: string;
  found: boolean;
  source: SearchLogSource;
  cost: number;
  created_at: string;
};

// Registra uma busca feita via API (v1/vehicles ou v1/customers) — "channel"
// é o nome da chave de API que fez a busca (ex.: "Tipo7", "Mai Drive"),
// congelado no momento da consulta pra continuar legível mesmo que a chave
// seja renomeada ou revogada depois.
//
// Best-effort: nunca deve derrubar a resposta da busca em si — se o log
// falhar, só registra no console e segue o jogo.
export async function logSearch(params: {
  workspaceId: string;
  apiKeyId: string;
  channel: string;
  resource: SearchLogResource;
  query: string;
  found: boolean;
  source?: SearchLogSource;
  cost?: number;
}): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("search_logs").insert({
    workspace_id: params.workspaceId,
    api_key_id: params.apiKeyId,
    channel: params.channel,
    resource: params.resource,
    query: params.query,
    found: params.found,
    source: params.source ?? null,
    cost: params.cost ?? 0,
  });

  if (error) {
    console.error("[search-logs] falha ao registrar busca:", error.message);
  }
}

export async function listRecentSearchLogs(
  workspaceId: string,
  limit = 50,
): Promise<SearchLogEntry[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("search_logs")
    .select("id, channel, resource, query, found, source, cost, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[search-logs] falha ao listar buscas:", error.message);
    return [];
  }

  return (data ?? []) as SearchLogEntry[];
}

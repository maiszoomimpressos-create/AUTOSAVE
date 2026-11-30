import { createAdminClient } from "@/lib/supabase/admin";

export type SyncLogResource = "vehicles" | "customers";
export type SyncLogOperation = "created" | "updated" | "error";

export type SyncLogEntry = {
  id: string;
  channel: string;
  resource: SyncLogResource;
  identifier: string;
  operation: SyncLogOperation;
  success: boolean;
  error_message: string | null;
  created_at: string;
};

// Registra uma gravação feita via API (POST v1/vehicles ou v1/customers) —
// mesma ideia do logSearch em search-logs.ts, só que pro lado de escrita.
// "channel" é o nome da chave de API que fez a chamada (Tipo7, Mai Drive,
// etc.), congelado no momento da gravação.
//
// Best-effort: nunca deve derrubar a resposta em si — se o log falhar, só
// registra no console e segue o jogo.
export async function logSync(params: {
  workspaceId: string;
  apiKeyId: string;
  channel: string;
  resource: SyncLogResource;
  identifier: string;
  operation: SyncLogOperation;
  success: boolean;
  errorMessage?: string | null;
}): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("sync_logs").insert({
    workspace_id: params.workspaceId,
    api_key_id: params.apiKeyId,
    channel: params.channel,
    resource: params.resource,
    identifier: params.identifier || "-",
    operation: params.operation,
    success: params.success,
    error_message: params.errorMessage ?? null,
  });

  if (error) {
    console.error("[sync-logs] falha ao registrar gravação:", error.message);
  }
}

export async function listRecentSyncLogs(
  workspaceId: string,
  limit = 50,
): Promise<SyncLogEntry[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("sync_logs")
    .select("id, channel, resource, identifier, operation, success, error_message, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[sync-logs] falha ao listar gravações:", error.message);
    return [];
  }

  return (data ?? []) as SyncLogEntry[];
}

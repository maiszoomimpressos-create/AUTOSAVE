// Enriquecimento pós-cadastro, SOB DEMANDA — sem cron, sem varredura em
// lote, sem depender de nenhum agendador de terceiros. Disparado direto
// pelos 3 pontos onde um veículo nasce em `vehicles` de verdade:
//   1. src/app/api/v1/vehicles/route.ts → ensureVehicleFromLookup (criação
//      automática quando um parceiro busca uma placa nova)
//   2. src/app/api/v1/vehicles/route.ts → POST (criação explícita via API)
//   3. src/app/(app)/veiculos/actions.ts → createVehicle (cadastro manual)
// Sempre dentro de um after() (next/server) no chamador, pra não segurar a
// resposta esperando NHTSA/Vehicles.dev responderem — mesmo padrão já usado
// pro lookup FIPE em plate-lookup.ts.
//
// Ver a explicação completa (providers, cota, decisão sob-demanda vs cron)
// na memória do projeto project-vehicle-apis-research.md.
import { createAdminClient } from "@/lib/supabase/admin";
import { vpicProvider } from "./providers/vpic";
import { vehiclesDevProvider } from "./providers/vehicles-dev";
import type { EnrichmentProvider, EnrichmentResult } from "./types";

// Ordem = prioridade: grátis e sem cota primeiro (vPIC), depois os com cota
// mensal limitada (Vehicles.dev). Novo provider entra no fim da lista.
const PROVIDERS: EnrichmentProvider[] = [vpicProvider, vehiclesDevProvider];

function startOfMonthIso(): string {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

// Cota mensal: conta só chamadas BEM-SUCEDIDAS já registradas nesse mês —
// mesma lógica que a Vehicles.dev usa pra cobrar (só resposta com sucesso
// conta contra o limite).
async function quotaExceeded(
  admin: ReturnType<typeof createAdminClient>,
  provider: EnrichmentProvider,
): Promise<boolean> {
  if (provider.monthlyCap == null) return false;
  const { count } = await admin
    .from("vehicle_enrichment")
    .select("id", { count: "exact", head: true })
    .eq("provider", provider.name)
    .eq("success", true)
    .gte("fetched_at", startOfMonthIso());
  return (count ?? 0) >= provider.monthlyCap;
}

async function alreadyAttempted(
  admin: ReturnType<typeof createAdminClient>,
  provider: EnrichmentProvider,
  vehicleId: string,
): Promise<boolean> {
  const { data } = await admin
    .from("vehicle_enrichment")
    .select("id")
    .eq("vehicle_id", vehicleId)
    .eq("provider", provider.name)
    .maybeSingle();
  return data != null;
}

async function saveResult(
  admin: ReturnType<typeof createAdminClient>,
  provider: EnrichmentProvider,
  vehicleId: string,
  result: EnrichmentResult,
): Promise<void> {
  // Shape único (mesmas chaves nos dois casos) — null explícito em vez de
  // omitir a chave, pra não confundir o tipo inferido pelo Supabase client.
  const row = {
    vehicle_id: vehicleId,
    provider: provider.name,
    success: result.ok,
    error_reason: result.ok ? null : result.reason,
    raw: result.ok ? result.raw : null,
    engine_model: result.ok ? (result.mapped.engineModel ?? null) : null,
    transmission: result.ok ? (result.mapped.transmission ?? null) : null,
    body_class: result.ok ? (result.mapped.bodyClass ?? null) : null,
    doors: result.ok ? (result.mapped.doors ?? null) : null,
    market_value: result.ok ? (result.mapped.marketValue ?? null) : null,
    market_value_currency: result.ok ? (result.mapped.marketValueCurrency ?? null) : null,
  };

  const { error } = await admin.from("vehicle_enrichment").upsert(row, { onConflict: "vehicle_id,provider" });
  if (error) {
    console.error(`[enrichment] falha ao salvar resultado (${provider.name}, veículo ${vehicleId}):`, error.message);
  }
}

// Chamar sempre dentro de um after() — best-effort, nunca deve derrubar a
// resposta de quem chamou (o veículo já foi salvo antes disso rodar).
export async function enrichVehicleNow(vehicleId: string, chassisNumber: string | null): Promise<void> {
  const admin = createAdminClient();

  for (const provider of PROVIDERS) {
    try {
      if (!provider.isConfigured()) continue;
      if (await alreadyAttempted(admin, provider, vehicleId)) continue;
      if (await quotaExceeded(admin, provider)) {
        console.warn(`[enrichment] cota mensal de ${provider.name} esgotada — pulando veículo ${vehicleId}`);
        continue;
      }

      const result = await provider.run({ vehicleId, chassisNumber });
      await saveResult(admin, provider, vehicleId, result);
    } catch (err) {
      // Um provider falhando não pode impedir os outros de rodar.
      console.error(`[enrichment] falha inesperada no provider ${provider.name} pro veículo ${vehicleId}:`, err);
    }
  }
}

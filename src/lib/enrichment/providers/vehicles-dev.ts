// Vehicles.dev — VIN decode. Doc: https://vehicles.dev
//
// ATENÇÃO: ainda não testamos contra a API de verdade (não temos key). O
// header de auth abaixo (Authorization: Bearer) e os nomes de campo no
// mapeamento são a melhor leitura que deu pra tirar da doc pública — quando
// a gente pegar a key de verdade, o primeiro ideal é logar `raw` de uma
// resposta real e conferir/ajustar os nomes de campo antes de confiar nesse
// mapeamento em produção. O `raw` sempre é salvo inteiro, então nada se
// perde mesmo se o mapeamento abaixo estiver errado.
//
// Endpoint de valor de mercado (market-value) NÃO está ligado aqui de
// propósito — provavelmente cobre só o mercado americano (é um VHR estilo
// Carfax), o que não deve servir pra carro nacional. Validar isso com um
// chassi real antes de contar com esse provider pra "preço do carro".
import type { EnrichmentInput, EnrichmentProvider, EnrichmentResult } from "../types";

const VEHICLES_DEV_BASE = "https://api.vehicles.dev/v1/vehicles/vin";
const REQUEST_TIMEOUT_MS = 15_000;
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/i;

function getApiKey(): string | null {
  return process.env.VEHICLES_DEV_API_KEY || null;
}

// Free tier confirmado pela doc: 1.000 chamadas/mês. Configurável via env
// caso troquem de plano.
function monthlyCap(): number {
  return Number(process.env.VEHICLES_DEV_MONTHLY_CAP) || 1000;
}

function pick(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return null;
}

async function run(input: EnrichmentInput): Promise<EnrichmentResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ok: false, reason: "not_configured" };
  }

  const vin = input.chassisNumber?.trim().toUpperCase() ?? "";
  if (!VIN_PATTERN.test(vin)) {
    return { ok: false, reason: "no_valid_vin" };
  }

  let res: Response;
  try {
    res = await fetch(`${VEHICLES_DEV_BASE}/${encodeURIComponent(vin)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err instanceof Error && err.name === "TimeoutError" ? "timeout" : "network_error";
    console.error(`[enrichment/vehicles-dev] falhou pro veículo ${input.vehicleId} (${reason}):`, err);
    return { ok: false, reason };
  }

  if (res.status === 404) {
    return { ok: false, reason: "not_found" };
  }
  if (res.status === 429) {
    return { ok: false, reason: "rate_limited" };
  }
  if (!res.ok) {
    console.error(`[enrichment/vehicles-dev] HTTP ${res.status} pro veículo ${input.vehicleId}`);
    return { ok: false, reason: `http_${res.status}` };
  }

  const payload = (await res.json()) as Record<string, unknown>;
  if (!payload || Object.keys(payload).length === 0) {
    return { ok: false, reason: "unexpected_response" };
  }

  return {
    ok: true,
    raw: payload,
    mapped: {
      engineModel: pick(payload, ["engine", "engineModel", "engine_model"]),
      transmission: pick(payload, ["transmission", "transmissionStyle"]),
      bodyClass: pick(payload, ["body", "bodyType", "body_type", "bodyClass"]),
      doors: null, // confirmar nome do campo (se existir) com resposta real
    },
  };
}

export const vehiclesDevProvider: EnrichmentProvider = {
  name: "vehicles_dev",
  monthlyCap: monthlyCap(),
  isConfigured: () => getApiKey() != null,
  run,
};

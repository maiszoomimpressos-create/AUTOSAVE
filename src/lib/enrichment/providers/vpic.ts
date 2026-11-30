// NHTSA vPIC — decodifica VIN, de graça, sem key, sem cadastro.
// Doc: https://vpic.nhtsa.dot.gov/api/
//
// Usamos o chassi que a APIBrasil já devolve na busca de placa como VIN —
// funciona quando o veículo segue o padrão internacional de 17 posições
// (a maioria dos carros fabricados no Brasil segue). Fora isso, a vPIC
// simplesmente não acha nada — não é erro, é "sem match mesmo".
import type { EnrichmentInput, EnrichmentProvider, EnrichmentResult } from "../types";

const VPIC_BASE = "https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended";
const REQUEST_TIMEOUT_MS = 15_000;

// VIN de 17 posições é o padrão desde 1981 — abaixo disso não vale a pena
// nem chamar (a vPIC devolveria decode vazio de qualquer jeito).
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/i;

// vPIC não documenta um teto público de requisições — só menciona um
// "automated traffic rate control mechanism" sem número. Deixamos sem cota
// por padrão (null), mas dá pra configurar um teto conservador via env se a
// gente notar throttling na prática.
function monthlyCap(): number | null {
  const raw = Number(process.env.VPIC_MONTHLY_CAP);
  return Number.isFinite(raw) && raw > 0 ? raw : null;
}

// Resposta da vPIC vem como um objeto achatado só de strings (campo vazio
// quando não aplicável) — pick() filtra os "" pra não sujar o mapeamento.
function pick(obj: Record<string, unknown>, key: string): string | null {
  const value = obj[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

async function run(input: EnrichmentInput): Promise<EnrichmentResult> {
  const vin = input.chassisNumber?.trim().toUpperCase() ?? "";
  if (!VIN_PATTERN.test(vin)) {
    return { ok: false, reason: "no_valid_vin" };
  }

  let res: Response;
  try {
    res = await fetch(`${VPIC_BASE}/${encodeURIComponent(vin)}?format=json`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err instanceof Error && err.name === "TimeoutError" ? "timeout" : "network_error";
    console.error(`[enrichment/vpic] falhou pro veículo ${input.vehicleId} (${reason}):`, err);
    return { ok: false, reason };
  }

  if (!res.ok) {
    console.error(`[enrichment/vpic] HTTP ${res.status} pro veículo ${input.vehicleId}`);
    return { ok: false, reason: `http_${res.status}` };
  }

  const payload = (await res.json()) as { Results?: Record<string, unknown>[] };
  const result = payload.Results?.[0];
  if (!result) {
    return { ok: false, reason: "unexpected_response" };
  }

  const make = pick(result, "Make");
  const model = pick(result, "Model");
  if (!make && !model) {
    // VIN válido no formato, mas a vPIC não decodificou nada útil (comum
    // pra fabricante fora da base deles) — não é erro, é "sem match".
    return { ok: false, reason: "not_found" };
  }

  const doorsRaw = pick(result, "Doors");
  const doors = doorsRaw ? Number(doorsRaw) : null;

  return {
    ok: true,
    raw: result,
    mapped: {
      engineModel: pick(result, "EngineModel"),
      transmission: pick(result, "TransmissionStyle"),
      bodyClass: pick(result, "BodyClass"),
      doors: doors != null && !Number.isNaN(doors) ? doors : null,
    },
  };
}

export const vpicProvider: EnrichmentProvider = {
  name: "vpic",
  monthlyCap: monthlyCap(),
  isConfigured: () => true,
  run,
};

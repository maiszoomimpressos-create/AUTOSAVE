"use client";

import { useActionState, useRef, useState } from "react";
import { createVehicle, type VehicleFormState } from "@/app/(app)/veiculos/actions";

const inputClass =
  "rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent";

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "car", label: "Carro" },
  { value: "motorcycle", label: "Moto" },
  { value: "truck", label: "Caminhão" },
  { value: "bus", label: "Ônibus" },
  { value: "van", label: "Van" },
  { value: "tractor", label: "Trator" },
  { value: "harvester", label: "Colheitadeira" },
  { value: "forklift", label: "Empilhadeira" },
  { value: "generator", label: "Gerador" },
  { value: "trailer", label: "Reboque / Carreta" },
  { value: "equipment", label: "Equipamento" },
  { value: "other", label: "Outro" },
];

// A FIPE só tem tabela pra esses três — os demais tipos continuam texto livre.
const FIPE_ELIGIBLE = new Set(["car", "motorcycle", "truck"]);

type FipeOption = { codigo: string | number; nome: string };

type PlateLookupResult = {
  found: boolean;
  source?: "database" | "cache" | "api";
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  color?: string | null;
  type?: string | null;
  fipeCode?: string | null;
  fipeValue?: number | null;
  fipeReferenceMonth?: string | null;
  chassisNumber?: string | null;
  fuelType?: string | null;
  engineNumber?: string | null;
  powerCv?: number | null;
  displacement?: number | null;
  city?: string | null;
  state?: string | null;
  categoria?: {
    categoria_nome: string;
    classificacao_metodo: string;
    classificacao_confianca: number;
  } | null;
  apiBalance?: number | null;
};

function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Rótulos pra cada campo extra que a consulta pode trazer — só entra na
// lista se o valor vier preenchido (nem toda placa retorna tudo).
const EXTRA_FIELD_LABELS: { key: keyof PlateLookupResult; label: string; format?: (v: unknown) => string }[] = [
  { key: "chassisNumber", label: "Chassi" },
  { key: "engineNumber", label: "Nº do motor" },
  { key: "fuelType", label: "Combustível" },
  { key: "powerCv", label: "Potência", format: (v) => `${v} cv` },
  { key: "displacement", label: "Cilindradas", format: (v) => `${v} cm³` },
  { key: "city", label: "Cidade" },
  { key: "state", label: "UF" },
  { key: "fipeCode", label: "Código FIPE" },
  {
    key: "fipeValue",
    label: "Valor FIPE",
    format: (v) =>
      Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  },
  { key: "fipeReferenceMonth", label: "Referência FIPE" },
];

export default function VehicleQuickAddForm() {
  const [type, setType] = useState("");
  const [manualMode, setManualMode] = useState(false);

  const [marcas, setMarcas] = useState<FipeOption[]>([]);
  const [marcasLoading, setMarcasLoading] = useState(false);
  const [marcasError, setMarcasError] = useState(false);
  const [selectedMarca, setSelectedMarca] = useState("");

  const [modelos, setModelos] = useState<FipeOption[]>([]);
  const [modelosLoading, setModelosLoading] = useState(false);
  const [modelosError, setModelosError] = useState(false);
  const [selectedModelo, setSelectedModelo] = useState("");

  // Preenchidos manualmente OU por uma consulta de placa bem-sucedida.
  const [manualBrand, setManualBrand] = useState("");
  const [manualModel, setManualModel] = useState("");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");

  const [plateLookupLoading, setPlateLookupLoading] = useState(false);
  const [plateLookupMsg, setPlateLookupMsg] = useState<string | null>(null);
  const [plateLookupDetails, setPlateLookupDetails] = useState<PlateLookupResult | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const plateInputRef = useRef<HTMLInputElement>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Token de cada busca FIPE: resposta que chegar depois de outra troca de
  // tipo/marca é descartada, senão dá corrida e aparecem modelos da marca
  // anterior no select.
  const marcasRequestRef = useRef(0);
  const modelosRequestRef = useRef(0);

  // Chamado pelo wrapper da action acima depois de um submit bem-sucedido:
  // limpa tudo pra já poder cadastrar o próximo veículo, sem recarregar a
  // página nem apagar campo por campo.
  function resetFormAfterSuccess() {
    formRef.current?.reset();
    marcasRequestRef.current++;
    modelosRequestRef.current++;

    setType("");
    setManualMode(false);
    setMarcas([]);
    setMarcasLoading(false);
    setMarcasError(false);
    setSelectedMarca("");
    setModelos([]);
    setModelosLoading(false);
    setModelosError(false);
    setSelectedModelo("");
    setManualBrand("");
    setManualModel("");
    setYear("");
    setColor("");
    setPlateLookupMsg(null);
    setPlateLookupDetails(null);
    setSuccessMsg("✓ Veículo adicionado com sucesso.");
    plateInputRef.current?.focus();

    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => setSuccessMsg(null), 5000);
  }

  const [state, formAction, pending] = useActionState<VehicleFormState, FormData>(
    async (prevState, formData) => {
      const result = await createVehicle(prevState, formData);
      // Reseta só quando o servidor confirmou o salvamento — em erro o
      // formulário fica como está pra pessoa corrigir. Fica no wrapper da
      // action (e não num useEffect) porque é reação a um evento, não a um
      // render: assim o efeito de cascata some e o lint fica limpo.
      if (result?.ok) resetFormAfterSuccess();
      return result;
    },
    null,
  );

  const fipeEligible = FIPE_ELIGIBLE.has(type) && !manualMode;

  function resetFipeSelection() {
    setSelectedMarca("");
    setSelectedModelo("");
    setModelos([]);
    setModelosLoading(false);
    setModelosError(false);
  }

  async function loadMarcas(vehicleType: string) {
    const token = ++marcasRequestRef.current;
    setMarcasLoading(true);
    setMarcasError(false);

    try {
      const res = await fetch(`/api/fipe/marcas?type=${vehicleType}`);
      if (!res.ok) throw new Error("fipe marcas");
      const data = await res.json();
      if (token === marcasRequestRef.current) setMarcas(data.marcas ?? []);
    } catch {
      if (token === marcasRequestRef.current) setMarcasError(true);
    } finally {
      if (token === marcasRequestRef.current) setMarcasLoading(false);
    }
  }

  async function loadModelos(vehicleType: string, marcaNome: string) {
    const marca = marcas.find((m) => m.nome === marcaNome);
    if (!marca) return;

    const token = ++modelosRequestRef.current;
    setModelosLoading(true);
    setModelosError(false);

    try {
      const res = await fetch(
        `/api/fipe/modelos?type=${vehicleType}&marca=${marca.codigo}`,
      );
      if (!res.ok) throw new Error("fipe modelos");
      const data = await res.json();
      if (token === modelosRequestRef.current) setModelos(data.modelos ?? []);
    } catch {
      if (token === modelosRequestRef.current) setModelosError(true);
    } finally {
      if (token === modelosRequestRef.current) setModelosLoading(false);
    }
  }

  // Tipo mudou: zera a seleção FIPE e recarrega as marcas do novo tipo.
  function handleTypeChange(value: string) {
    setType(value);
    resetFipeSelection();

    if (FIPE_ELIGIBLE.has(value) && !manualMode) {
      void loadMarcas(value);
    } else {
      marcasRequestRef.current++;
      setMarcas([]);
      setMarcasLoading(false);
      setMarcasError(false);
    }
  }

  // Alternou entre selects FIPE e texto livre.
  function handleManualModeToggle() {
    const nextManual = !manualMode;
    setManualMode(nextManual);
    resetFipeSelection();

    if (!nextManual && FIPE_ELIGIBLE.has(type)) {
      void loadMarcas(type);
    } else {
      marcasRequestRef.current++;
      setMarcas([]);
      setMarcasLoading(false);
      setMarcasError(false);
    }
  }

  // Marca mudou: zera o modelo e busca os modelos dela.
  function handleMarcaChange(value: string) {
    setSelectedMarca(value);
    setSelectedModelo("");
    setModelos([]);

    if (!value || !fipeEligible) {
      modelosRequestRef.current++;
      setModelosLoading(false);
      setModelosError(false);
      return;
    }

    void loadModelos(type, value);
  }

  const showFipeSelects = fipeEligible && !marcasError;

  // Placa perdeu o foco: busca primeiro no nosso banco, depois na API
  // externa (APIBrasil) — nessa ordem, pra só gastar consulta paga quando
  // realmente precisa.
  async function handlePlateBlur(value: string) {
    const plate = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    setPlateLookupMsg(null);
    setPlateLookupDetails(null);
    if (plate.length !== 7) return;

    setPlateLookupLoading(true);
    try {
      const res = await fetch(`/api/plate-lookup?plate=${plate}`);
      const data = (await res.json()) as PlateLookupResult;

      if (!data.found) {
        setPlateLookupMsg("Placa não encontrada. Preencha os dados manualmente.");
        return;
      }

      if (data.source === "database") {
        setPlateLookupMsg("⚠ Essa placa já está cadastrada no sistema.");
        return;
      }

      // Achou na API externa (ou no cache de uma busca paga anterior) —
      // preenche o formulário automaticamente. Troca pro modo manual porque
      // já temos a marca/modelo exatos, sem precisar dos selects em cascata
      // da tabela FIPE.
      setManualMode(true);
      if (data.brand) setManualBrand(data.brand);
      if (data.model) setManualModel(data.model);
      if (data.year) setYear(String(data.year));
      if (data.color) setColor(data.color);
      if (data.type && TYPE_OPTIONS.some((opt) => opt.value === data.type)) {
        setType(data.type);
      }
      setPlateLookupMsg(
        data.type && TYPE_OPTIONS.some((opt) => opt.value === data.type)
          ? "✓ Dados encontrados e preenchidos automaticamente."
          : "✓ Dados encontrados e preenchidos automaticamente. O tipo do veículo não veio na consulta — selecione manualmente.",
      );
      setPlateLookupDetails(data);
    } catch {
      setPlateLookupMsg("Não foi possível consultar a placa agora. Preencha os dados manualmente.");
    } finally {
      setPlateLookupLoading(false);
    }
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-elevated p-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
    >
      <div className="relative">
        <input
          ref={plateInputRef}
          name="plate"
          placeholder="Placa"
          required
          onBlur={(e) => handlePlateBlur(e.target.value)}
          className={`${inputClass} w-full ${plateLookupLoading ? "pr-9" : ""}`}
        />
        {plateLookupLoading && (
          <span
            aria-hidden
            className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-accent border-t-transparent"
          />
        )}
      </div>

      {plateLookupLoading && (
        <p className="col-span-full flex items-center gap-2 text-xs text-ink-muted">
          <span
            aria-hidden
            className="h-3 w-3 flex-shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent"
          />
          Consultando a placa... isso pode levar até 1 minuto na primeira busca.
        </p>
      )}

      <select
        name="type"
        value={type}
        onChange={(e) => handleTypeChange(e.target.value)}
        className={inputClass}
      >
        <option value="">Tipo (opcional)</option>
        {TYPE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {showFipeSelects ? (
        <>
          <select
            name="brand"
            value={selectedMarca}
            onChange={(e) => handleMarcaChange(e.target.value)}
            disabled={marcasLoading}
            className={inputClass}
          >
            <option value="">{marcasLoading ? "Carregando marcas..." : "Marca"}</option>
            {marcas.map((m) => (
              <option key={m.codigo} value={m.nome}>
                {m.nome}
              </option>
            ))}
          </select>

          <select
            name="model"
            value={selectedModelo}
            onChange={(e) => setSelectedModelo(e.target.value)}
            disabled={!selectedMarca || modelosLoading}
            className={inputClass}
          >
            <option value="">
              {!selectedMarca
                ? "Modelo"
                : modelosLoading
                  ? "Carregando modelos..."
                  : modelosError
                    ? "Falha ao carregar"
                    : "Modelo"}
            </option>
            {modelos.map((m) => (
              <option key={m.codigo} value={m.nome}>
                {m.nome}
              </option>
            ))}
          </select>
        </>
      ) : (
        <>
          <input
            name="brand"
            placeholder="Marca"
            value={manualBrand}
            onChange={(e) => setManualBrand(e.target.value)}
            className={inputClass}
          />
          <input
            name="model"
            placeholder="Modelo"
            value={manualModel}
            onChange={(e) => setManualModel(e.target.value)}
            className={inputClass}
          />
        </>
      )}

      <input
        name="year"
        type="number"
        placeholder="Ano"
        value={year}
        onChange={(e) => setYear(e.target.value)}
        className={inputClass}
      />
      <input
        name="color"
        placeholder="Cor"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className={inputClass}
      />
      <input name="driver_phone" placeholder="Telefone do motorista" className={inputClass} />

      {FIPE_ELIGIBLE.has(type) && (
        <button
          type="button"
          onClick={handleManualModeToggle}
          className="col-span-full self-start text-left text-xs text-ink-muted underline hover:text-ink"
        >
          {manualMode ? "Usar tabela FIPE (marca/modelo)" : "Prefiro digitar marca/modelo manualmente"}
        </button>
      )}

      {marcasError && (
        <p className="col-span-full text-xs text-amber-600">
          Não deu pra carregar a tabela FIPE agora — preenchendo marca/modelo como texto livre.
        </p>
      )}

      {plateLookupMsg && (
        <p
          className={`col-span-full text-xs ${
            plateLookupMsg.startsWith("⚠") ? "text-amber-600" : "text-green-700"
          }`}
        >
          {plateLookupMsg}
        </p>
      )}

      {plateLookupDetails?.categoria && (
        <p className="col-span-full text-xs text-ink-muted">
          Categoria detectada: <span className="font-medium text-ink">{plateLookupDetails.categoria.categoria_nome}</span>{" "}
          ({plateLookupDetails.categoria.classificacao_confianca}% de confiança)
        </p>
      )}

      {plateLookupDetails?.apiBalance != null && (
        <p className="col-span-full text-xs text-ink-muted">
          Saldo restante na APIBrasil: <span className="font-medium text-ink">{formatBRL(plateLookupDetails.apiBalance)}</span>
        </p>
      )}

      {plateLookupDetails && (() => {
        const rows = EXTRA_FIELD_LABELS.filter(({ key }) => {
          const v = plateLookupDetails[key];
          return v != null && v !== "";
        });
        if (rows.length === 0) return null;
        return (
          <div className="col-span-full rounded-md border border-line bg-paper p-3">
            <p className="mb-2 text-xs font-medium text-ink-muted">
              Outros dados encontrados nessa consulta:
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 md:grid-cols-4">
              {rows.map(({ key, label, format }) => {
                const value = plateLookupDetails[key];
                return (
                  <div key={key}>
                    <dt className="text-[11px] uppercase tracking-wide text-ink-muted">{label}</dt>
                    <dd className="text-sm text-ink">{format ? format(value) : String(value)}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        );
      })()}

      {successMsg && (
        <p className="col-span-full text-sm text-green-700">{successMsg}</p>
      )}

      {state?.error && (
        <p className="col-span-full text-sm text-red-600">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="col-span-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-strong disabled:opacity-50 sm:col-span-1"
      >
        {pending ? "Salvando..." : "Adicionar"}
      </button>
    </form>
  );
}

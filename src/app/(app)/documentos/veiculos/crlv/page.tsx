import { createAdminClient } from "@/lib/supabase/admin";
import CrlvTable from "@/components/CrlvTable";

const COLUMNS: { key: string; label: string }[] = [
  { key: "plate", label: "Placa" },
  { key: "brand", label: "Marca" },
  { key: "model", label: "Modelo" },
  { key: "renavam", label: "Renavam" },
  { key: "security_code", label: "Código de segurança (CLA)" },
  { key: "license_expiry", label: "Validade do licenciamento" },
  { key: "licensing_year", label: "Exercício" },
  { key: "restrictions", label: "Restrições" },
];

export default async function CrlvPage() {
  const workspaceId = process.env.DEFAULT_WORKSPACE_ID!;
  const supabase = createAdminClient();

  const { data: vehicles, error } = await supabase
    .from("vehicles")
    .select(["id", ...COLUMNS.map((c) => c.key)].join(","))
    .eq("workspace_id", workspaceId)
    .order("plate", { ascending: true });

  if (error) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-700">
        Erro ao carregar os CRLVs: {error.message}
      </div>
    );
  }

  const rows = (vehicles ?? []) as unknown as Array<
    Record<string, unknown> & { id: string }
  >;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-line bg-elevated p-6">
        <h1 className="text-xl font-semibold text-ink">Documentos — CRLV</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Dados do documento de cada veículo cadastrado em Veículos. Clique no
          lápis pra preencher ou atualizar os dados.
        </p>
      </div>

      <CrlvTable
        columns={COLUMNS}
        rows={rows}
        defaultVisible={["plate", "renavam", "security_code", "license_expiry"]}
        emptyMessage="Nenhum veículo cadastrado ainda."
      />
    </div>
  );
}

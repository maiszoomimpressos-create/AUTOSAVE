import { createAdminClient } from "@/lib/supabase/admin";
import CnhTable from "@/components/CnhTable";

const COLUMNS: { key: string; label: string }[] = [
  { key: "full_name", label: "Nome / Razão social" },
  { key: "cpf", label: "CPF" },
  { key: "cnh_number", label: "Número da CNH" },
  { key: "cnh_category", label: "Categoria" },
  { key: "cnh_state", label: "UF emissora" },
  { key: "cnh_expiry_date", label: "Validade" },
];

export default async function CnhPage() {
  const workspaceId = process.env.DEFAULT_WORKSPACE_ID!;
  const supabase = createAdminClient();

  const { data: customers, error } = await supabase
    .from("customers")
    .select(["id", ...COLUMNS.map((c) => c.key)].join(","))
    .eq("workspace_id", workspaceId)
    .order("full_name", { ascending: true });

  if (error) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-700">
        Erro ao carregar as CNHs: {error.message}
      </div>
    );
  }

  const rows = (customers ?? []) as unknown as Array<
    Record<string, unknown> & { id: string }
  >;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-line bg-elevated p-6">
        <h1 className="text-xl font-semibold text-ink">Documentos — CNH</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Carteira de motorista de cada usuário cadastrado em Usuários. Clique
          no lápis pra preencher ou atualizar os dados.
        </p>
      </div>

      <CnhTable
        columns={COLUMNS}
        rows={rows}
        defaultVisible={["full_name", "cpf", "cnh_number", "cnh_category", "cnh_expiry_date"]}
        emptyMessage="Nenhum usuário cadastrado ainda."
      />
    </div>
  );
}
